import test from 'node:test'
import assert from 'node:assert/strict'
import { monthlyActivity, validateActivity, validDate } from './activity.js'
const today = '2026-09-26'
const entry = (type, amount, date, extra={}) => ({id:crypto.randomUUID(),type,amount,date,note:'Example',category:'variable',...extra})
test('real dates, positive cents, supported categories and no future activity', () => {
  assert.equal(validDate('2026-02-30'),false)
  assert.equal(validDate('2024-02-29'),true)
  assert.equal(validateActivity(entry('expense',10,today),today),'')
  for (const item of [entry('expense',0,today),entry('expense',Infinity,today),entry('expense',1,'2026-09-27'),entry('expense',1,today,{category:'unknown'}),entry('income',1,today,{note:' '})]) assert.ok(validateActivity(item,today))
})
test('month totals isolate dates and separate savings transfers from spending', () => {
  const data = {activities:[entry('income',2000,'2026-09-01'),entry('expense',100,'2026-09-02'),entry('expense',50,'2026-08-02')],openingSavings:100,savingsEntries:[{date:'2026-08-01',amount:50,kind:'deposit'},{date:'2026-09-02',amount:200,kind:'deposit'},{date:'2026-09-03',amount:30,kind:'withdrawal'}]}
  const result = monthlyActivity(data,'2026-09',today)
  assert.equal(result.income,2000); assert.equal(result.spent,100)
  assert.equal(result.netSaved,170); assert.equal(result.cashChange,1730)
  assert.equal(result.points[0].saved,150); assert.equal(result.points.at(-1).saved,320)
  assert.equal(result.points.at(-1).spent,100)
  assert.equal(result.points.length,27)
})
test('daily aggregation is order independent and uses cents', () => {
  const result = monthlyActivity({activities:[entry('expense',.2,today),entry('expense',.1,today)]},'2026-09',today)
  assert.equal(result.spent,.3); assert.equal(result.points.at(-1).spent,.3)
  assert.equal(result.points[25].spent,0)
})
test('empty and historical months render full date ranges without fabricated entries', () => {
  const result = monthlyActivity({},'2024-02',today)
  assert.equal(result.days,29); assert.equal(result.points.length,30); assert.equal(result.spent,0)
  assert.equal(monthlyActivity({},'2026-99',today),null)
})
test('invalid or future imported entries are excluded', () => {
  const result = monthlyActivity({activities:[entry('expense',20,'2026-09-30'),entry('expense',-10,today)],savingsEntries:[{date:'2026-09-30',amount:50,kind:'deposit'}]},'2026-09',today)
  assert.equal(result.spent,0); assert.equal(result.deposits,0)
})
