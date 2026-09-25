import test from 'node:test'
import assert from 'node:assert/strict'
import { calculatePlan, monthlyAmount, debtPlan } from './calculations.js'
const now = new Date(2026, 8, 25)
const base = { income: 3000, frequency: 'monthly', expenses: [], goalAmount: 1200, goalMonths: 12 }
test('pay frequencies use monthly averages', () => {
  assert.equal(monthlyAmount(1200, 'yearly'), 100)
  assert.equal(monthlyAmount(1200, 'weekly'), 5200)
  assert.equal(monthlyAmount(1200, 'biweekly'), 2600)
})
test('debt payoff counts monthly deposits across year boundaries', () => {
  const debt = debtPlan({ balance: 1200, payoffMonth: '2027-09', minimum: 50 }, now)
  assert.equal(debt.months, 12); assert.equal(debt.payment, 100)
  assert.equal(debtPlan({ balance: 1200, payoffMonth: '2027-09', minimum: 150 }, now).payment, 150)
})
test('missing or past debt date uses minimum and flags invalid timeline', () => {
  for (const payoffMonth of ['', '2026-09', '2025-12', '2027-99']) {
    const debt = debtPlan({ balance: 1200, payoffMonth, minimum: 50 }, now)
    assert.equal(debt.valid, false); assert.equal(debt.payment, 50)
  }
})
test('annual expenses and debt included once; savings and fun conserve income', () => {
  const plan = calculatePlan({ ...base, expenses: [{ type: 'annual', amount: 1200 }, { type: 'fixed', amount: 1000 }], debts: [{ balance: 1200, payoffMonth: '2027-09' }] }, now)
  assert.equal(plan.expenses, 1200); assert.equal(plan.goalDeposit, 100); assert.equal(plan.funMoney, 1700)
  assert.equal(plan.expenses + plan.goalDeposit + plan.funMoney, plan.income)
})
test('shortfall never produces savings or fun money', () => {
  const plan = calculatePlan({ ...base, expenses: [{ type: 'fixed', amount: 3100 }] }, now)
  assert.equal(plan.beforeGoal, -100); assert.equal(plan.goalDeposit, 0); assert.equal(plan.funMoney, 0)
})
test('savings is not capped at benchmark; zero income ratio is undefined', () => {
  assert.equal(calculatePlan({ ...base, goalAmount: 12000 }).goalDeposit, 1000)
  assert.equal(calculatePlan({ ...base, income: 0 }).savingsPercent, null)
})
test('negative and nonfinite values cannot create spending room', () => {
  const plan = calculatePlan({ ...base, income: Infinity, goalAmount: -100, expenses: [{ type: 'fixed', amount: -100 }] })
  assert.equal(plan.income, 0); assert.equal(plan.funMoney, 0); assert.equal(plan.goalDeposit, 0)
})

test('recorded savings reduce goal, not monthly cash flow', () => {
  const plan = calculatePlan({ ...base, openingSavings: 200, savingsEntries: [{ kind: 'deposit', amount: 500 }, { kind: 'withdrawal', amount: 100 }] })
  assert.equal(plan.savedAmount, 600); assert.equal(plan.remainingGoal, 600)
  assert.equal(plan.goalProgress, 50); assert.equal(plan.targetDeposit, 50)
  assert.equal(plan.expenses, 0); assert.equal(plan.beforeGoal, 3000)
})
test('funded goals stop suggesting deposits and progress caps at 100%', () => {
  const plan = calculatePlan({ ...base, openingSavings: 1500 })
  assert.equal(plan.goalProgress, 100); assert.equal(plan.goalDeposit, 0)
})
test('savings buffer is respected without inventing money', () => {
  const plan = calculatePlan({ ...base, expenses: [{ type: 'fixed', amount: 2900 }], savingsBuffer: 80 })
  assert.equal(plan.goalDeposit, 20); assert.equal(plan.funMoney, 80)
  const tight = calculatePlan({ ...base, expenses: [{ type: 'fixed', amount: 2900 }], savingsBuffer: 200 })
  assert.equal(tight.goalDeposit, 0); assert.equal(tight.funMoney, 100); assert.equal(tight.bufferShortfall, 100)
})
test('net pay bypasses tax and unsupported gross income remains incomplete', () => {
  assert.equal(calculatePlan({ ...base, incomeType: 'net', province: 'ON' }).income, 3000)
  const unsupported = calculatePlan({ ...base, incomeType: 'gross', province: 'other' })
  assert.equal(unsupported.incomeReady, false); assert.equal(unsupported.taxEstimate, null)
})
