import React, { useEffect, useRef, useState } from 'react'
import SavingsTracker from './SavingsTracker.jsx'
import { activityCategories, localDate, monthlyActivity, validateActivity } from './activity.js'
const money = value => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 }).format(value)

function ProgressChart({ summary, metric, budget }) {
  const [selected, setSelected] = useState(null)
  const values = summary.points.map(point => point[metric])
  const low = Math.min(0, ...values)
  const high = Math.max(1, ...values, metric === 'spent' ? budget : 0)
  const x = day => 65 + day / summary.days * 590
  const y = value => 205 - (value - low) / (high - low) * 175
  const point = summary.points.find(item => item.day === selected) || summary.points.at(-1)
  const path = summary.points.map((item, index) => `${index ? 'L' : 'M'}${x(item.day)},${y(item[metric])}`).join(' ')
  return <><svg className="activity-chart" viewBox="0 0 700 245" role="img" aria-label={`${metric === 'spent' ? 'Cumulative spending' : 'Recorded savings balance'} through day ${summary.through}. ${money(point[metric])} at selected day ${point.day}.`}>
    {[0,.5,1].map(fraction => { const value = low + (high-low)*fraction; return <g key={fraction}><line x1="65" x2="655" y1={y(value)} y2={y(value)} stroke="#e3eae4" /><text x="55" y={y(value)+4} textAnchor="end">{Math.round(value).toLocaleString('en-CA')}</text></g> })}
    {metric === 'spent' && budget > 0 && <line x1="65" x2="655" y1={y(budget)} y2={y(budget)} stroke="#b4843b" strokeDasharray="6 5" />}
    <path d={`${path} L${x(summary.through)},${y(low)} L${x(0)},${y(low)} Z`} fill="#def0e1" opacity=".6" />
    <path d={path} fill="none" stroke="#287852" strokeWidth="3" strokeLinejoin="round" />
    <circle cx={x(point.day)} cy={y(point[metric])} r="5" fill="#173630" />
    <text x="65" y="232">Start</text><text x="655" y="232" textAnchor="end">Day {summary.days}</text>
  </svg><div className="chart-inspect"><label htmlFor="chart-day">{point.day === 0 ? 'Start of month' : `Day ${point.day}`}: <strong>{money(point[metric])}</strong></label><input id="chart-day" aria-label="Explore chart by day" type="range" min="0" max={summary.through} value={point.day} onChange={e => setSelected(Number(e.target.value))} /></div>
    <p className="small-note">{metric === 'spent' ? 'Green line: spending you recorded. Dashed line: current monthly expense plan plus fun/buffer allowance. Savings transfers are excluded.' : 'Recorded savings balance includes your starting savings and earlier entries. Withdrawals reduce the line. This is a self-reported balance, not a bank connection.'} Move the slider to inspect a day.</p></>
}

export default function Activity({ data, update, result, onPlan }) {
  const today = localDate()
  const [month, setMonth] = useState(today.slice(0,7))
  const [metric, setMetric] = useState('spent')
  const blank = () => ({ type: 'expense', category: 'variable', amount: '', date: today, note: '' })
  const [draft, setDraft] = useState(blank)
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [tab, setTab] = useState('cash')
  const descriptionRef = useRef(null)
  const savingsRef = useRef(null)
  useEffect(() => { if (editing && tab === 'cash') descriptionRef.current?.focus() }, [editing, tab])
  useEffect(() => { if (tab === 'savings') savingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [tab])
  const summary = monthlyActivity(data, month, today)
  const activities = data.activities || []
  const budget = result.expenses + result.funMoney
  const save = event => {
    event.preventDefault()
    const issue = validateActivity(draft, today)
    if (issue) { setError(issue); return }
    const entry = { ...draft, id: editing || crypto.randomUUID(), amount: Math.round(Number(draft.amount)*100)/100, note: draft.note.trim() }
    update('activities', editing ? activities.map(item => item.id === editing ? entry : item) : [...activities, entry])
    setMonth(entry.date.slice(0,7)); setNotice(editing ? 'Activity updated.' : 'Activity recorded. Your progress is updated.'); setError(''); setDraft(blank()); setEditing(null)
  }
  const remove = entry => {
    if (!window.confirm(`Remove “${entry.note}” (${money(entry.amount)})?`)) return
    update('activities', activities.filter(item => item.id !== entry.id))
    if (editing === entry.id) { setDraft(blank()); setEditing(null) }
    setNotice('Activity removed.')
  }
  const history = summary ? [...summary.selected.map(entry => ({...entry, source:'cash'})), ...summary.selectedSavings.map(entry => ({...entry, source:'savings', note: entry.kind === 'withdrawal' ? 'Savings withdrawal' : 'Goal savings deposit', type:'savings'}))].sort((a,b) => b.date.localeCompare(a.date)) : []
  return <div className="activity-page"><div className="heading-row"><div><p className="eyebrow muted">SMALL STEPS, REAL PROGRESS</p><h1>Your activity</h1><p className="subtle">Your plan is the intention. This is what actually happened.</p></div><label className="field">Viewing month<input type="month" value={month} max={today.slice(0,7)} onChange={e => { if (e.target.value && e.target.value <= today.slice(0,7)) setMonth(e.target.value) }} /></label></div>
    <p className="activity-context">Log take-home income, purchases and debt payments once. Savings entries are shared with your goal tracker. Activity records don’t change your planned expenses or automatically reduce debt balances.</p>
    {summary && <><div className="activity-stats">{[['Income received',summary.income],['Spent / paid',summary.spent],['Net added to savings',summary.netSaved],['Cash change from logs',summary.cashChange]].map(([label,value]) => <div className="card" key={label}><span>{label}</span><strong>{money(value)}</strong></div>)}</div><p className="small-note">Cash change = recorded income − spending − savings deposits + savings withdrawals. It is not your bank balance; missing entries affect these totals.</p>
    <div className="activity-layout"><div className="activity-main"><section className="card"><div className="heading-row"><div><p className="eyebrow muted">SEE YOUR MOMENTUM</p><h3>{metric === 'spent' ? 'Spending through the month' : 'Savings over time'}</h3></div><div className="chart-tabs"><button aria-pressed={metric === 'spent'} onClick={() => setMetric('spent')}>Spending</button><button aria-pressed={metric === 'saved'} onClick={() => setMetric('saved')}>Savings</button></div></div><ProgressChart key={`${month}-${metric}`} summary={summary} metric={metric} budget={result.incomeReady ? budget : 0} /></section>
    <section className="card"><h3>A check-in with your plan</h3>{!history.length ? <p className="activity-copy">Start with your latest purchase or paycheque. Feedback becomes more useful as you fill in the month.</p> : !result.incomeReady ? <p>Finish your income details to compare activity with your plan.</p> : <><p className="activity-copy">{summary.spent > budget ? `Recorded spending is ${money(summary.spent-budget)} above your current monthly spending allowance. Review the categories below and adjust upcoming spending or your plan.` : `You have used ${money(summary.spent)} of your ${money(budget)} current monthly spending allowance. ${money(Math.max(0,budget-summary.spent))} remains in that allowance—not necessarily in your bank account.`}</p>{summary.cashChange < 0 && <p className="activity-callout">Your logs show more cash going out than coming in. Check for missing income, then consider whether the difference came from an existing balance.</p>}{summary.netSaved > 0 && <p className="activity-callout positive">You added {money(summary.netSaved)} net to your goal this month. That progress is already included in your savings tracker.</p>}{summary.withdrawals > summary.deposits && <p className="activity-copy">You withdrew more from savings than you added this month. Review whether your goal timeline still fits.</p>}</>}
    {summary.points.some(point => point.saved < 0) && <p className="status-error">Your savings history drops below zero on an earlier date. Check the starting balance and dates of deposits and withdrawals.</p>}<p className="small-note">Comparison uses your current plan, including for earlier months. Bills and paydays are uneven, so we don’t assume a daily spending pace or predict your final result from partial logs.</p><button className="text-link" onClick={onPlan}>Review my plan →</button></section>
    {result.incomeReady && <section className="card"><h3>Where your money went</h3><div className="budget-head"><span>Category</span><span>Logged / monthly plan</span></div>{Object.entries(activityCategories).map(([key,label]) => { const planned = key === 'fun' ? result.funMoney : result.totals[key]; const actual = summary.categories[key]; return <div className="budget-row" key={key}><div><strong>{label}</strong><span>{money(actual)} / {money(planned)}</span></div><div className="budget-track"><span style={{width:`${planned > 0 ? Math.min(100,actual/planned*100) : actual > 0 ? 100 : 0}%`}} className={actual>planned ? 'over' : ''} /></div>{actual>planned && <small>{money(actual-planned)} above the monthly plan</small>}</div> })}<p className="small-note">Annual costs compare actual bills with monthly set-asides, so a payment month may exceed its allowance. Log the bill when paid, not the transfer to an annual-cost savings pot.</p></section>}
    <section className="card"><h3>Your month, entry by entry</h3>{!history.length ? <div className="activity-empty">No activity recorded for this month yet.</div> : <ul className="activity-history">{history.map(entry => <li key={`${entry.source}-${entry.id}`}><div className={`activity-icon ${entry.type}`}>{entry.type === 'income' ? '↓' : entry.type === 'savings' ? '↗' : '↑'}</div><div className="activity-description"><strong>{entry.note}</strong><span>{entry.date} · {entry.type === 'expense' ? activityCategories[entry.category] : entry.type === 'income' ? 'Take-home income' : 'Savings transfer'}</span></div><strong>{money(entry.amount)}</strong>{entry.source === 'cash' ? <div className="entry-actions"><button className="text-link" aria-label={`Edit ${entry.note}`} onClick={() => { setDraft(entry); setEditing(entry.id); setTab('cash'); setNotice('Edit the entry in the activity form.'); setError('') }}>Edit</button><button className="text-link" aria-label={`Remove ${entry.note}`} onClick={() => remove(entry)}>Remove</button></div> : <button className="text-link" onClick={() => setTab('savings')}>Manage savings</button>}</li>)}</ul>}</section></div>
    <aside className="activity-side"><section className="card"><p className="eyebrow muted">MAKE IT A HABIT</p><h3>{editing ? 'Edit activity' : 'What happened today?'}</h3><div className="auth-tabs"><button aria-pressed={tab === 'cash'} onClick={() => setTab('cash')}>Income / spending</button><button aria-pressed={tab === 'savings'} onClick={() => setTab('savings')}>Savings</button></div>{tab === 'cash' && <form className="activity-form" onSubmit={save}><label className="field">Activity<select value={draft.type} onChange={e => setDraft({...draft,type:e.target.value})}><option value="expense">I spent or paid money</option><option value="income">I received take-home income</option></select></label><label className="field">Description<input ref={descriptionRef} maxLength="120" required placeholder="Groceries, payday, loan payment…" value={draft.note} onChange={e => setDraft({...draft,note:e.target.value})} /></label><div className="field-grid"><label className="field">Amount ($)<input type="number" min="0.01" step="0.01" required value={draft.amount} onChange={e => setDraft({...draft,amount:e.target.value})} /></label><label className="field">Date<input type="date" max={today} required value={draft.date} onChange={e => setDraft({...draft,date:e.target.value})} /></label></div>{draft.type === 'expense' && <label className="field">Category<select value={draft.category} onChange={e => setDraft({...draft,category:e.target.value})}>{Object.entries(activityCategories).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>}<button type="submit" className="auth-submit">{editing ? 'Save changes' : 'Log activity'}</button>{editing && <button className="cancel" type="button" onClick={() => {setDraft(blank());setEditing(null);setError('')}}>Cancel edit</button>}<p className="small-note">Use income after deductions. Borrowing and transfers between your own accounts are not income. Log savings through the Savings tab.</p></form>}{error && <p className="status-error" role="alert">{error}</p>}{notice && <p className="small-note" role="status">{notice}</p>}</section>{tab === 'savings' && <div ref={savingsRef}><SavingsTracker data={data} update={update} result={result} /></div>}</aside></div></>}
  </div>
}
