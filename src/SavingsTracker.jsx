import React, { useState } from 'react'
const money = value => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(value)
const today = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}` }

export default function SavingsTracker({ data, update, result }) {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today)
  const [kind, setKind] = useState('deposit')
  const [error, setError] = useState('')
  const entries = data.savingsEntries || []
  const record = event => {
    event.preventDefault()
    const value = Math.round(Number(amount) * 100) / 100
    if (!Number.isFinite(value) || value <= 0) { setError('Enter an amount greater than zero.'); return }
    if (!date || date > today()) { setError('Choose today or an earlier date for money already saved.'); return }
    if (kind === 'withdrawal' && value > result.savedAmount) { setError('That withdrawal is larger than your recorded savings.'); return }
    update('savingsEntries', [...entries, { id: crypto.randomUUID(), amount: value, date, kind }])
    setAmount(''); setError('')
  }
  const remove = entry => {
    if (entry.kind !== 'withdrawal' && result.savedAmount < entry.amount) { setError('Correct the related withdrawals before removing this deposit.'); return }
    update('savingsEntries', entries.filter(item => item.id !== entry.id)); setError('')
  }
  return <section className="card savings-tracker"><div className="card-head"><span className="step">05</span><div><h3>Watch your savings grow</h3><p>Track money you have actually set aside for {data.goalName || 'your goal'}.</p></div></div>
    <div className="savings-total"><strong>{money(result.savedAmount)}</strong><span>saved toward {money(Number(data.goalAmount) || 0)}</span></div>
    <progress max="100" value={result.goalProgress} aria-label="Savings goal progress" />
    <p className="small-note">{result.remainingGoal === 0 && Number(data.goalAmount) > 0 ? 'You’ve reached your goal!' : `${money(result.remainingGoal)} left to save.`}</p>
    <label className="field full">Savings you had before starting this tracker ($)<input type="number" min="0" step="0.01" value={data.openingSavings || ''} onChange={e => {
      const value = Number(e.target.value) || 0
      const net = entries.reduce((sum, entry) => sum + Number(entry.amount) * (entry.kind === 'withdrawal' ? -1 : 1), 0)
      if (value + net < -0.005) { setError('This starting amount would put recorded savings below zero. Correct withdrawals first.'); return }
      update('openingSavings', e.target.value); setError('')
    }} placeholder="0.00" /></label>
    <form onSubmit={record} className="savings-form"><div className="field-grid"><label className="field">Record a<select value={kind} onChange={e => setKind(e.target.value)}><option value="deposit">Deposit</option><option value="withdrawal">Withdrawal</option></select></label><label className="field">Amount ($)<input type="number" min="0.01" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} /></label><label className="field">Date<input type="date" required max={today()} value={date} onChange={e => setDate(e.target.value)} /></label></div><button className="small-primary" type="submit">Record {kind}</button></form>
    {error && <p className="status-error" role="alert">{error}</p>}
    {entries.length > 0 && <ul className="savings-history">{[...entries].sort((a, b) => b.date.localeCompare(a.date)).map(entry => <li key={entry.id}><div><strong>{entry.kind === 'withdrawal' ? '−' : '+'}{money(entry.amount)}</strong><span>{entry.date} · {entry.kind}</span></div><button type="button" className="text-link" onClick={() => remove(entry)} aria-label={`Remove ${entry.kind} of ${money(entry.amount)} on ${entry.date}`}>Remove</button></li>)}</ul>}
    <p className="small-note">FlowSpending records your progress; it does not hold or move money. Log each deposit once. Recorded savings reduce what remains to reach your goal, but do not get subtracted again from planned monthly expenses. This history belongs to this one goal.</p>
  </section>
}

export function SavingsGuide({ data, update, result }) {
  return <section className="card benchmark-card"><p className="eyebrow muted">YOUR SAVINGS GUIDE</p><h3>A pace that fits your life</h3><label className="field">Monthly fun money / buffer to keep ($)<input type="number" min="0" step="0.01" value={data.savingsBuffer ?? ''} onChange={e => update('savingsBuffer', e.target.value)} placeholder="0.00" /></label>
    <p>Your goal needs <strong>{money(result.targetDeposit)}/month</strong>. After entered expenses and the buffer you want to keep, your suggested savings is <strong>{money(result.goalDeposit)}/month</strong> (about {money(result.goalDeposit * 12 / 52)}/week).</p>
    {result.remainingGoal > 0 && <p>{result.goalDeposit > 0 ? `At this pace, the remaining goal would take about ${Math.ceil(result.remainingGoal / result.goalDeposit)} months.` : 'There is no room for a goal deposit yet. Review your costs, buffer or goal timeline.'}</p>}
    {result.bufferShortfall > 0 && <p className="status-error">Your available money is {money(result.bufferShortfall)} below the buffer you requested. The buffer is a preference, not money added to your plan.</p>}
    <p className="small-note">Estimate assumes no interest or investment returns. The timeline uses your remaining goal amount and future deposits; money already saved stays separate.</p>
  </section>
}
