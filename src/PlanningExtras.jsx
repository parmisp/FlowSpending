import React from 'react'
const money = value => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 }).format(value)

export function Debts({ data, update, result }) {
  const debts = data.debts || []
  const change = (id, key, value) => update('debts', debts.map(debt => debt.id === id ? { ...debt, [key]: value } : debt))
  const next = new Date(); next.setMonth(next.getMonth() + 1)
  const minMonth = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`
  return <section className="card"><div className="card-head"><span className="step">03</span><div><h3>A plan to pay off debt</h3><p>Turn a balance and a target date into a monthly payment.</p></div></div>
    <p className="small-note">Payments below are included in your expenses automatically. If the same debt is already in “What goes out”, remove that expense first to avoid counting it twice.</p>
    {debts.map((debt, index) => <fieldset className="debt-item" key={debt.id}><legend>Debt {index + 1}</legend><label className="field full">Debt name<input value={debt.name} onChange={e => change(debt.id, 'name', e.target.value)} placeholder="Credit card or student loan" /></label><div className="field-grid"><label className="field">Balance still owed ($)<input type="number" min="0" step="0.01" value={debt.balance} onChange={e => change(debt.id, 'balance', e.target.value)} /></label><label className="field">Pay off by<input type="month" min={minMonth} value={debt.payoffMonth} onChange={e => change(debt.id, 'payoffMonth', e.target.value)} /></label><label className="field">Minimum monthly payment ($)<input type="number" min="0" step="0.01" value={debt.minimum} onChange={e => change(debt.id, 'minimum', e.target.value)} /></label></div>
      <p className="field-note">Included in monthly expenses: <strong>{money(result.debts[index].payment)}</strong></p>
      {!result.debts[index].valid && <p className="status-error">Choose a future month for a payoff estimate. Until then, only the minimum payment is included.</p>}
      <button className="text-link" onClick={() => update('debts', debts.filter(item => item.id !== debt.id))}>Remove debt</button>
    </fieldset>)}
    <button className="add-button" onClick={() => update('debts', [...debts, { id: crypto.randomUUID(), name: '', balance: '', minimum: '', payoffMonth: '' }])}>＋ Add a debt</button>
    <p className="small-note">Principal-only estimate: balance ÷ months remaining, or your minimum payment if higher. Payments start next month. Interest, fees and new borrowing are excluded, so interest-bearing debts will need more money or more time.</p>
  </section>
}

export function SpendingRoom({ result }) {
  return <><section className="card fun-card"><p className="eyebrow muted">ROOM TO ENJOY LIFE</p><h3>{money(result.funMoney)} <small>/ month</small></h3><p>Available for fun or an extra buffer after your entered expenses, debt payments and goal savings.</p><details><summary>Why this amount?</summary><p>Monthly income − planned expenses (including debt) − suggested goal deposit. This is additional room beyond any entertainment already entered in your expenses. It assumes you have entered all your costs.</p></details>{result.beforeGoal < 0 && <p className="status-error">There is a shortfall to resolve before adding fun spending.</p>}</section>
    <section className="card benchmark-card"><p className="eyebrow muted">A GUIDE, AT YOUR PACE</p><h3>What would 20% look like?</h3><p>20% of your monthly take-home pay is <strong>{money(result.savingsBenchmark)}</strong>. Your current goal deposit is <strong>{result.savingsPercent === null ? '—' : `${result.savingsPercent.toFixed(1)}%`}</strong>.</p><p>20% is a reference point, not a maximum or a requirement. Saving less can fit a tight month; saving more can fit a bigger goal. Your suggestion follows your goal and available money.</p><details><summary>Understand the guideline</summary><p>One common 50/30/20 guideline assigns 50% to needs, 30% to wants and 20% to savings and debt payments. These are flexible starting points, not extra allocations added to your plan. The comparison above shows goal savings only, using take-home income.</p><a href="https://files.consumerfinance.gov/f/201603_cfpb_rules-to-live-by_my-spending-rule-to-live-by.pdf" target="_blank" rel="noreferrer">Read the CFPB guideline ↗</a></details></section></>
}
