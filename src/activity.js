export const activityCategories = { fixed: 'Fixed bills', variable: 'Everyday spending', debt: 'Debt payments', annual: 'Annual costs', fun: 'Fun / extras' }
export function localDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}
const cents = value => Math.round(Number(value) * 100)
export function validateActivity(entry, today = localDate()) {
  if (!validDate(entry.date) || entry.date > today) return 'Choose today or an earlier valid date.'
  if (!Number.isFinite(Number(entry.amount)) || cents(entry.amount) <= 0) return 'Enter an amount greater than zero.'
  if (!entry.note?.trim()) return 'Add a short description so you can recognize this entry.'
  if (!['income', 'expense'].includes(entry.type)) return 'Choose income or spending.'
  if (entry.type === 'expense' && !Object.hasOwn(activityCategories, entry.category)) return 'Choose a spending category.'
  return ''
}
export function monthlyActivity(data, month, today = localDate()) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null
  const entries = (data.activities || []).filter(entry => !validateActivity(entry, today))
  const savings = (data.savingsEntries || []).filter(entry => validDate(entry.date) && entry.date <= today && Number.isFinite(Number(entry.amount)) && Number(entry.amount) > 0)
  const selected = entries.filter(entry => entry.date.startsWith(month))
  const selectedSavings = savings.filter(entry => entry.date.startsWith(month))
  const total = (list, predicate) => list.filter(predicate).reduce((sum, entry) => sum + cents(entry.amount), 0) / 100
  const income = total(selected, entry => entry.type === 'income')
  const spent = total(selected, entry => entry.type === 'expense')
  const deposits = total(selectedSavings, entry => entry.kind !== 'withdrawal')
  const withdrawals = total(selectedSavings, entry => entry.kind === 'withdrawal')
  const categories = Object.fromEntries(Object.keys(activityCategories).map(category => [category, total(selected, entry => entry.type === 'expense' && entry.category === category)]))
  const [year, monthNumber] = month.split('-').map(Number)
  const days = new Date(year, monthNumber, 0).getDate()
  const through = month === today.slice(0,7) ? Number(today.slice(8)) : month < today.slice(0,7) ? days : 0
  let cumulativeSpent = 0
  let saved = Math.round(Math.max(0, Number(data.openingSavings) || 0) * 100) + savings.filter(entry => entry.date.slice(0,7) < month).reduce((sum, entry) => sum + cents(entry.amount) * (entry.kind === 'withdrawal' ? -1 : 1), 0)
  const points = [{ day: 0, spent: 0, saved: saved / 100 }]
  for (let day = 1; day <= through; day++) {
    const date = `${month}-${String(day).padStart(2,'0')}`
    cumulativeSpent += selected.filter(entry => entry.date === date && entry.type === 'expense').reduce((sum, entry) => sum + cents(entry.amount), 0)
    saved += selectedSavings.filter(entry => entry.date === date).reduce((sum, entry) => sum + cents(entry.amount) * (entry.kind === 'withdrawal' ? -1 : 1), 0)
    points.push({ day, spent: cumulativeSpent / 100, saved: saved / 100 })
  }
  return { selected, selectedSavings, income, spent, deposits, withdrawals, netSaved: Math.round((deposits - withdrawals)*100)/100, cashChange: Math.round((income - spent - deposits + withdrawals)*100)/100, categories, points, days, through }
}
