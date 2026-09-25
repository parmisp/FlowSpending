// Annual planning estimate, not a paycheque withholding engine or tax return.
// 2026 constants: CRA T4127 (January; Ontario unchanged in July), T4032ON.
export const TAX_YEAR = 2026
export const TAX_SOURCE = 'https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html'
const positive = n => Math.max(0, n)
const cents = n => Math.round(n * 100) / 100
export function bracketTax(income, brackets) {
  let previous = 0
  return brackets.reduce((tax, [limit, rate]) => {
    const portion = positive(Math.min(income, limit) - previous)
    previous = limit
    return tax + portion * rate
  }, 0)
}
export function ontarioHealthPremium(income) {
  if (income <= 20000) return 0
  if (income <= 36000) return Math.min(300, (income - 20000) * 0.06)
  if (income <= 48000) return Math.min(450, 300 + (income - 36000) * 0.06)
  if (income <= 72000) return Math.min(600, 450 + (income - 48000) * 0.25)
  if (income <= 200000) return Math.min(750, 600 + (income - 72000) * 0.25)
  return Math.min(900, 750 + (income - 200000) * 0.25)
}
export function estimateTakeHome(annualGross, province, year = TAX_YEAR) {
  if (province !== 'ON' || year !== TAX_YEAR || !Number.isFinite(annualGross) || annualGross < 0) return null
  const gross = annualGross
  const pensionable = positive(Math.min(gross, 74600) - 3500)
  const cppBase = cents(pensionable * 0.0495)
  const cppAdditional = cents(pensionable * 0.01)
  const cpp2 = cents(positive(Math.min(gross, 85000) - 74600) * 0.04)
  const cpp = cents(cppBase + cppAdditional + cpp2)
  const ei = cents(Math.min(gross, 68900) * 0.0163)
  const taxable = positive(gross - cppAdditional - cpp2)
  const basicPersonal = cents(16452 - Math.min(1623, positive(taxable - 181440) * 1623 / 77042))
  const federal = cents(positive(bracketTax(taxable, [[58523, .14], [117045, .205], [181440, .26], [258482, .29], [Infinity, .33]]) - .14 * (basicPersonal + cppBase + ei + Math.min(gross, 1501))))
  const provincialBase = positive(bracketTax(taxable, [[53891, .0505], [107785, .0915], [150000, .1116], [220000, .1216], [Infinity, .1316]]) - .0505 * (12989 + cppBase + ei))
  const surtax = .2 * positive(provincialBase - 5818) + .36 * positive(provincialBase - 7446)
  const reduction = Math.min(provincialBase + surtax, positive(600 - provincialBase - surtax))
  const healthPremium = cents(ontarioHealthPremium(taxable))
  const provincial = cents(positive(provincialBase + surtax - reduction) + healthPremium)
  const deductions = cents(federal + provincial + cpp + ei)
  return { year, gross, taxable, federal, provincial, healthPremium, cpp, cpp2, ei, deductions, net: cents(positive(gross - deductions)) }
}
