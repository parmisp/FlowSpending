import React, { useEffect, useState } from 'react'
import { calculatePlan } from './calculations.js'
import Activity from './Activity.jsx'
import IncomeFields from './IncomeFields.jsx'
import SavingsTracker, { SavingsGuide } from './SavingsTracker.jsx'
import { Debts, SpendingRoom } from './PlanningExtras.jsx'

const sample = {
  income: '850', frequency: 'biweekly', goalName: 'Emergency fund', goalAmount: '2400', goalMonths: '12',
  expenses: [
    { id: 1, name: 'Rent', amount: '950', type: 'fixed' },
    { id: 2, name: 'Phone & internet', amount: '85', type: 'fixed' },
    { id: 3, name: 'Groceries', amount: '300', type: 'variable' },
    { id: 4, name: 'Transportation', amount: '180', type: 'variable' },
    { id: 5, name: 'Student loan payment', amount: '100', type: 'debt' },
    { id: 6, name: 'Annual subscriptions', amount: '120', type: 'annual' }
  ]
}
const demoPlan = () => {
  const today = new Date()
  return { ...sample, income: '1800', openingSavings: '300', savingsBuffer: '200',
    activities: [
      { id: 'demo-pay', type: 'income', amount: 1800, category: 'variable', note: 'Payday', date: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01` },
      { id: 'demo-rent', type: 'expense', amount: 950, category: 'fixed', note: 'Rent', date: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01` },
      { id: 'demo-food', type: 'expense', amount: 64.25, category: 'variable', note: 'Weekly groceries', date: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(Math.min(5,today.getDate())).padStart(2,'0')}` }
    ],
    savingsEntries: [{ id: 'demo-savings', kind: 'deposit', amount: 150, date: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01` }],
    expenses: sample.expenses.filter(item => item.type !== 'debt').map(item => ({ ...item })),
    debts: [{ id: 'demo-debt', name: 'Student loan', balance: '3600', minimum: '100', payoffMonth: `${today.getFullYear() + 1}-${String(today.getMonth() + 1).padStart(2, '0')}` }]
  }
}
const empty = { income: '', frequency: 'biweekly', goalName: '', goalAmount: '', goalMonths: '', expenses: [] }
const labels = { fixed: 'Fixed bills', variable: 'Everyday spending', debt: 'Debt payments', annual: 'Annual costs' }
const money = value => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value)
const readSaved = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('flowspending-demo'))
    return saved?.expenses && Array.isArray(saved.expenses) ? saved : sample
  } catch { return sample }
}

export default function App({ account, initialData, onSave, onSignOut, onAccount, demo = false }) {
  const [data, setData] = useState(() => demo ? demoPlan() : account ? { ...empty, ...initialData } : readSaved())
  const [saveStatus, setSaveStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedData, setSavedData] = useState(() => account ? JSON.stringify({ ...empty, ...initialData }) : '')
  const dirty = account && JSON.stringify(data) !== savedData
  const save = async () => {
    setSaving(true); setSaveStatus('')
    try { await onSave(data); setSavedData(JSON.stringify(data)); setSaveStatus('Plan saved to your account.') }
    catch { setSaveStatus('Could not save. Your changes are still here; please retry.') }
    finally { setSaving(false) }
  }
  const signOut = async () => {
    if (dirty && !window.confirm('You have unsaved changes. Sign out without saving?')) return
    try { await onSignOut() } catch { setSaveStatus('Could not sign out. Please try again.') }
  }
  const [page, setPage] = useState('plan')
  const [editOpen, setEditOpen] = useState(false)
  const [newExpense, setNewExpense] = useState({ name: '', amount: '', type: 'fixed' })
  const result = calculatePlan(data)
  useEffect(() => {
    if (account || demo) return
    try { localStorage.setItem('flowspending-demo', JSON.stringify(data)) }
    catch { setSaveStatus('Browser saving is unavailable. Keep this tab open to retain your changes.') }
  }, [data, account, demo])
  useEffect(() => {
    if (!dirty) return
    const warn = event => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const update = (key, value) => setData(previous => ({ ...previous, [key]: value }))
  const updateExpense = (id, key, value) => setData(previous => ({ ...previous, expenses: previous.expenses.map(item => item.id === id ? { ...item, [key]: value } : item) }))
  const removeExpense = id => setData(previous => ({ ...previous, expenses: previous.expenses.filter(item => item.id !== id) }))
  const addExpense = event => {
    event.preventDefault()
    if (!newExpense.name.trim() || !newExpense.amount || Number(newExpense.amount) < 0) return
    setData(previous => ({ ...previous, expenses: [...previous.expenses, { ...newExpense, name: newExpense.name.trim(), id: crypto.randomUUID() }] }))
    setNewExpense({ name: '', amount: '', type: 'fixed' })
    setEditOpen(false)
  }
  const reset = () => { if (window.confirm('Clear all entries in this plan?')) { setData(empty); setPage('plan') } }
  const hasIncome = result.income > 0
  const slices = [
    { label: 'Fixed bills', value: result.totals.fixed, color: '#6d89dc' },
    { label: 'Everyday spending', value: result.totals.variable, color: '#f5b773' },
    { label: 'Debt payments', value: result.totals.debt, color: '#a696e5' },
    { label: 'Annual costs', value: result.totals.annual, color: '#7acbbd' },
    { label: 'Goal deposit', value: result.goalDeposit, color: '#c4ef86' },
    { label: 'Fun / buffer', value: Math.max(0, result.leftOver), color: '#dfe9e4' }
  ]
  const positive = slices.filter(slice => slice.value > 0)
  const chartTotal = positive.reduce((sum, slice) => sum + slice.value, 0)
  let current = 0
  const gradient = positive.map(slice => { const start = current; current += slice.value / (chartTotal || 1) * 100; return `${slice.color} ${start}% ${current}%` }).join(', ')

  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">↝</span><span>Flow<span className="brand-accent">Spending</span></span></div>
      <p className="side-caption">YOUR MONEY, WITH PURPOSE</p>
      <nav aria-label="Main navigation">
        <button className={page === 'plan' ? 'nav-link active' : 'nav-link'} onClick={() => setPage('plan')}><span>◫</span> My plan</button>
        <button aria-label="Activity" className={page === 'activity' ? 'nav-link active' : 'nav-link'} onClick={() => setPage('activity')}><span>↗</span> Activity</button>
        <button className={page === 'learn' ? 'nav-link active' : 'nav-link'} onClick={() => setPage('learn')}><span>✳</span> Learn</button>
      </nav>
      <div className="side-bottom"><div className="tip-icon">✦</div><strong>Make room for what matters.</strong><p>A flexible plan for the life you actually live.</p></div>
    </aside>

    <main className="main">
      <header className="topbar"><span>PERSONAL FINANCE, SIMPLIFIED</span><div className="account-actions">{demo && <span className="demo-pill">DEMO MODE</span>}{account ? <><span className="account-email">{account.email}</span><button className="small-primary" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save plan'}</button><button className="ghost" disabled={saving} onClick={signOut}>Sign out</button></> : <button className="ghost" onClick={onAccount}>{demo ? 'Exit demo' : 'Sign in / Create account'}</button>}</div></header>
      {demo && <p className="save-status">You’re exploring sample numbers. Changes are temporary and reset when you leave or refresh.</p>}
      {(saveStatus || dirty) && <p className="save-status" role="status">{dirty ? 'Unsaved changes. ' : ''}{saveStatus}</p>}
      {page === 'activity' ? <Activity data={data} update={update} result={result} onPlan={() => setPage('plan')} /> : page === 'plan' ? <>
        <section className="hero"><div><p className="eyebrow">YOUR SPENDING PLAN</p><h1>Money feels better<br />when it <em>flows.</em></h1><p className="hero-sub">See what comes in, plan for what goes out, and save for what matters to you.</p><button className="text-link light" onClick={() => setPage('learn')}>Learn how this works <span>↗</span></button></div><div className="hero-art" aria-hidden="true"><span className="orb orb-one"></span><span className="orb orb-two"></span><span className="hero-arrow">↗</span></div></section>

        <div className="content"><div className="heading-row"><div><p className="eyebrow muted">LET'S GET INTO IT</p><h2>Build your plan</h2><p className="subtle">Changes update your plan instantly. Include all your regular costs.</p></div><div className="plan-actions">{demo && <button className="ghost" onClick={() => { setData(demoPlan()); setEditOpen(false) }}>Reset demo</button>}<button className="ghost" onClick={reset}>Clear plan</button></div></div>
          <div className="columns"><div className="form-column">
            <IncomeFields data={data} update={update} result={result} />

            <section className="card"><div className="card-head"><span className="step">02</span><div><h3>What goes out</h3><p>Add monthly costs. Enter yearly amounts under annual costs.</p></div></div><div className="expense-list">{data.expenses.map(item => <div className="expense" key={item.id}><input aria-label="Expense name" value={item.name} onChange={event => updateExpense(item.id, 'name', event.target.value)} /><select aria-label={`Category for ${item.name}`} value={item.type} onChange={event => updateExpense(item.id, 'type', event.target.value)}>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><div className="amount-wrap"><span>$</span><input aria-label={`Amount for ${item.name}`} type="number" min="0" step="0.01" value={item.amount} onChange={event => updateExpense(item.id, 'amount', event.target.value)} /></div><button className="remove" aria-label={`Remove ${item.name}`} onClick={() => removeExpense(item.id)}>×</button></div>)}</div>
              {editOpen ? <form className="add-form" onSubmit={addExpense}><input autoFocus required placeholder="What is the expense?" aria-label="New expense name" value={newExpense.name} onChange={event => setNewExpense({ ...newExpense, name: event.target.value })} /><select aria-label="New expense category" value={newExpense.type} onChange={event => setNewExpense({ ...newExpense, type: event.target.value })}>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input required placeholder="Amount" aria-label="New expense amount" type="number" min="0" step="0.01" value={newExpense.amount} onChange={event => setNewExpense({ ...newExpense, amount: event.target.value })} /><div className="form-actions"><button type="submit" className="small-primary">Add expense</button><button type="button" className="cancel" onClick={() => setEditOpen(false)}>Cancel</button></div></form> : <button className="add-button" onClick={() => setEditOpen(true)}>＋ Add an expense</button>}
              <p className="small-note">Annual costs are divided by 12 so you can set money aside each month.</p></section>

            <Debts data={data} update={update} result={result} />
            <section className="card"><div className="card-head"><span className="step">04</span><div><h3>A goal worth saving for</h3><p>Give your savings a purpose. You can adjust this anytime.</p></div></div><label className="field full">I'm saving for<input value={data.goalName} onChange={event => update('goalName', event.target.value)} placeholder="E.g. emergency fund" /></label><div className="field-grid"><label className="field">I want to save<input type="number" min="0" step="0.01" value={data.goalAmount} onChange={event => update('goalAmount', event.target.value)} placeholder="0.00" /></label><label className="field">Months remaining<input type="number" min="1" step="1" value={data.goalMonths} onChange={event => update('goalMonths', event.target.value)} placeholder="12" /></label></div></section>
            <SavingsTracker data={data} update={update} result={result} />
          </div>

          <div className="results-column">{!result.incomeReady ? <section className="card"><h3>Finish your income details</h3><p>Choose a supported province or use take-home pay to see a spending and savings plan.</p></section> : <><section className="result-card"><div className="result-top"><span>YOUR MONTHLY PICTURE</span><span className="sparkle">✳</span></div><div className="big-number">{money(result.income)}<span> / month</span></div><p className="result-description">{data.incomeType === 'gross' ? 'Estimated take-home income · 2026' : 'Average take-home income'}</p><div className="breakdown"><div className="donut" style={{ background: chartTotal ? `conic-gradient(${gradient})` : '#e2eae4' }}><div><span>PLANNED</span><strong>{hasIncome ? `${Math.round((result.expenses + result.goalDeposit) / result.income * 100)}%` : '0%'}</strong><small>of income</small></div></div><div className="legend">{slices.map(slice => <div key={slice.label}><i style={{ background: slice.color }}></i><span>{slice.label}</span><strong>{money(slice.value)}</strong></div>)}</div></div><div className="result-divider"></div><div className="result-line"><span>Income − expenses</span><strong className={result.beforeGoal < 0 ? 'negative' : ''}>{money(result.beforeGoal)}</strong></div><p className="formula-caption">Your cash surplus or shortfall before saving for your goal.</p></section>

            <section className="goal-card"><div className="goal-icon">↗</div><p className="eyebrow">YOUR SUGGESTED NEXT STEP</p>{result.beforeGoal < 0 ? <><h3>Your plan needs an adjustment.</h3><p>Your expenses exceed your average income by <strong>{money(-result.beforeGoal)}</strong> a month. Try changing an expense or income amount to see what works.</p></> : result.remainingGoal === 0 && Number(data.goalAmount) > 0 ? <><h3>Your goal is funded!</h3><p>You’ve recorded enough savings for this goal. Your next deposit suggestion is zero.</p></> : result.targetDeposit > 0 ? <><h3>Set aside {money(result.goalDeposit)}<span> / month</span></h3><p>For your <strong>{data.goalName || 'savings goal'}</strong>. Your target calls for {money(result.targetDeposit)} a month.</p>{result.goalDeposit < result.targetDeposit && <p className="warning">At this pace, your target date may need to change. The suggestion respects your expenses and the fun/buffer amount you chose.</p>}</> : <><h3>Choose a goal to get started.</h3><p>Enter an amount and a timeline to see a monthly savings suggestion.</p></>}<button className="text-link" onClick={() => setPage('learn')}>Why this amount? <span>↗</span></button></section>
            <SavingsGuide data={data} update={update} result={result} />
            <SpendingRoom result={result} />
            <div className="privacy-note">{demo ? 'Demo changes are temporary. Exit demo to sign in or create an account.' : account ? 'Use Save plan to store your latest changes in your account.' : 'Guest data stays in this browser. Sign in to save a plan across devices.'}</div></>}
          </div></div>
          <div className="activity-invite"><div><strong>Put your plan into practice.</strong><p>Log what happens and watch your progress over time.</p></div><button className="small-primary" onClick={() => setPage('activity')}>Track my activity →</button></div>
          <footer>FlowSpending · Plan with purpose, spend with confidence.</footer>
        </div>
      </> : <div className="learn-page"><button className="back-link" onClick={() => setPage('plan')}>← Back to my plan</button><p className="eyebrow muted">LEARN AT YOUR OWN PACE</p><h1>Understand your money,<br /><em>on your terms.</em></h1><p className="learn-intro">Understand the choices behind your plan. You can use the plan without reading any of them.</p><div className="learn-grid"><article className="learn-card"><span>01 / THE BASICS</span><h2>Where does my monthly number come from?</h2><p>We turn each pay period into an average monthly amount: weekly × 52 ÷ 12; every two weeks × 26 ÷ 12; monthly stays the same; yearly ÷ 12. Some months have an extra paycheque, so this is an average, not a payment calendar.</p></article><article className="learn-card"><span>02 / CASH FLOW</span><h2>What is a cash surplus?</h2><p>Cash flow is money received minus money spent. A positive number means there is money left to assign; a negative number means the plan needs adjusting. Annual expenses are divided by 12 before we subtract them.</p></article><article className="learn-card"><span>03 / GOALS</span><h2>Why this savings amount?</h2><p>Your goal amount minus recorded savings, divided by months remaining, gives a target monthly deposit. We compare that with what remains after expenses and your chosen fun/buffer amount, then suggest no more than that available amount. You decide whether the goal or timeline fits your life.</p></article><article className="learn-card"><span>04 / YOUR VALUES</span><h2>A spending plan should fit you.</h2><p>Start financial planning with your values and goals. Review your plan as circumstances change. A spending plan is a guide you can edit, not a score or a rule about what you are allowed to enjoy.</p></article></div><div className="future-note"><strong>Coming later:</strong> net worth, liquidity, debt-payment and savings ratios, and simple versus compound interest. We'll check each class formula before adding it to the app.</div></div>}
    </main>
  </div>
}
