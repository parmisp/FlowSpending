import test from 'node:test'
import assert from 'node:assert/strict'
import { estimateTakeHome, ontarioHealthPremium, bracketTax } from './taxes.js'
test('Ontario 2026 $60,000 annual salary reference calculation', () => {
  // Independently calculated with CRA brackets and standard credits;
  // taxable income 59,435 after $565 enhanced CPP deduction.
  const result = estimateTakeHome(60000, 'ON')
  assert.equal(result.taxable, 59435)
  assert.equal(result.federal, 5338.30)
  assert.equal(result.provincial, 2982.20)
  assert.equal(result.cpp, 3361.75)
  assert.equal(result.ei, 978)
  assert.equal(result.net, 47339.75)
})
test('CPP and EI annual maximums and CPP2 thresholds', () => {
  assert.equal(estimateTakeHome(3500, 'ON').cpp, 0)
  assert.equal(estimateTakeHome(74600, 'ON').cpp, 4230.45)
  assert.equal(estimateTakeHome(74600, 'ON').cpp2, 0)
  assert.equal(estimateTakeHome(85000, 'ON').cpp2, 416)
  const high = estimateTakeHome(300000, 'ON')
  assert.equal(high.cpp, 4646.45); assert.equal(high.ei, 1123.07)
})
test('health premium thresholds and caps', () => {
  for (const [income, expected] of [[0,0],[20000,0],[22000,120],[25000,300],[36000,300],[38500,450],[48000,450],[48600,600],[72000,600],[72600,750],[200000,750],[200600,900]]) assert.equal(ontarioHealthPremium(income), expected)
})
test('zero income, invalid values, provinces and years', () => {
  assert.equal(estimateTakeHome(0, 'ON').net, 0)
  for (const income of [-1, Infinity, NaN]) assert.equal(estimateTakeHome(income, 'ON'), null)
  assert.equal(estimateTakeHome(60000, 'QC'), null)
  assert.equal(estimateTakeHome(60000, 'ON', 2027), null)
})
test('marginal brackets apply only to the portion in each band', () => {
  assert.equal(bracketTax(150, [[100,.1],[Infinity,.2]]), 20)
})
test('income and deductions reconcile across low and high incomes', () => {
  for (const gross of [1000,15000,25000,100000,200000,500000]) {
    const r = estimateTakeHome(gross, 'ON')
    assert.ok(Math.abs(r.net + r.federal + r.provincial + r.cpp + r.ei - gross) < .02)
    assert.ok(r.net >= 0 && r.net <= gross)
  }
})
