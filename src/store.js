// NUVORA data layer: one versioned object in localStorage (persists in the Android WebView).
// Kept as plain JSON so a cloud sync layer can be added later without changing the shape.
export const KEY = 'nuvora_v1'
export const DE = ['Food', 'Shopping', 'Transportation', 'Bills', 'Entertainment', 'Healthcare', 'Education', 'Travel', 'Groceries', 'Other']
export const DI = ['Salary', 'Business', 'Freelance', 'Other']

const blank = () => ({
  v: 2,
  profile: { name: '', photo: '' },
  tx: [],
  cats: { expense: [], income: [] },
  budget: { month: 0, week: 0, cat: {} },
  emi: [], credit: [], debts: [], bills: [], rec: [],
  settings: { theme: 'dark', notif: { emi: true, bill: true, budget: true, credit: true, debt: true, backup: true }, pin: '', lastBackup: '', seen: '' }
})

// Accepts data from older NUVORA builds (v1) and fills any missing fields.
export function migrate(d) {
  const b = blank()
  if (!d || typeof d !== 'object') return b
  const o = { ...b, ...d }
  o.profile = { ...b.profile, ...(d.profile || {}) }
  if (d.name && !o.profile.name) o.profile.name = d.name
  if (d.photo && !o.profile.photo) o.profile.photo = d.photo
  o.tx = Array.isArray(d.tx) ? d.tx.filter(t => t && t.id && Number(t.amount) > 0) : []
  o.cats = { expense: [], income: [], ...(d.cats || {}) }
  if (typeof d.budget === 'number') o.budget = { month: d.budget, week: 0, cat: d.cb || {} }
  else o.budget = { ...b.budget, ...(d.budget || {}), cat: { ...((d.budget && d.budget.cat) || d.cb || {}) } }
  o.emi = (Array.isArray(d.emi) ? d.emi : []).map(e => ({ total: 0, rate: 0, start: '', end: '', hist: [], ...e }))
  for (const k of ['credit', 'debts', 'bills', 'rec']) o[k] = Array.isArray(d[k]) ? d[k] : []
  o.settings = { ...b.settings, ...(d.settings || {}), notif: { ...b.settings.notif, ...((d.settings && d.settings.notif) || {}) } }
  delete o.name; delete o.photo; delete o.cb
  o.v = 2
  return o
}

export function load() {
  try { return migrate(JSON.parse(localStorage.getItem(KEY))) } catch (e) { return blank() }
}
export function persist(S) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true } catch (e) { return false }
}
export const fresh = blank

/* ---------- helpers ---------- */
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const r2 = n => Math.round(Number(n) * 100) / 100
export const fmt = n => { const v = Number(n) || 0; return (v < 0 ? '-₹' : '₹') + Math.abs(Math.round(v)).toLocaleString('en-IN') }
export const pad = n => String(n).padStart(2, '0')
export const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
export const today = () => ymd(new Date())
export const nowL = () => { const d = new Date(); return ymd(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) }
export const pdate = s => new Date(s.length <= 10 ? s + 'T00:00' : s)
export const days = s => Math.round((pdate(s) - new Date(new Date().setHours(0, 0, 0, 0))) / 864e5)
// Add months without overflowing (31 Jan + 1 month = 28/29 Feb, not 3 Mar).
export function addMonths(s, n) {
  const d = pdate(s), day = d.getDate()
  d.setDate(1); d.setMonth(d.getMonth() + n)
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return ymd(d)
}
export const dshort = s => pdate(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
export const dlong = s => pdate(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
export const dtime = s => pdate(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const dueText = s => { const d = days(s); return d < 0 ? Math.abs(d) + (d === -1 ? ' day' : ' days') + ' overdue' : d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : 'Due in ' + d + ' days' }

export const sum = (a, t) => a.reduce((s, x) => s + (!t || x.type === t ? x.amount : 0), 0)
export const monthKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1)
export function inMonth(t, off = 0) { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth() + off, 1); return t.date.slice(0, 7) === monthKey(m) }
export function weekStart(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)) }
export function inPeriod(t, p) {
  if (p === 'all') return true
  const d = pdate(t.date), n = new Date()
  if (p === 'day') return d.toDateString() === n.toDateString()
  if (p === 'week') return d >= weekStart(n)
  if (p === 'year') return d.getFullYear() === n.getFullYear()
  return inMonth(t)
}
export function byCat(a, type = 'expense') {
  const m = {}
  a.forEach(t => { if (t.type === type) m[t.cat] = (m[t.cat] || 0) + t.amount })
  return Object.entries(m).sort((x, y) => y[1] - x[1])
}

/* ---------- natural language entry (typed or voice) ---------- */
const KW = [
  ['Food', /food|lunch|dinner|breakfast|restaurant|cafe|coffee|tea|snack|swiggy|zomato|pizza|burger|khana|खाना|नाश्ता|चाय/i],
  ['Groceries', /grocer|vegetable|sabzi|sabji|milk|ration|kirana|fruit|blinkit|zepto|bigbasket|सब्जी|दूध|राशन|किराना/i],
  ['Transportation', /petrol|diesel|fuel|cng|uber|ola|rapido|cab|taxi|auto|bus|metro|train|parking|toll|पेट्रोल|डीजल|ऑटो/i],
  ['Bills', /bill|electric|bijli|recharge|mobile|internet|wifi|broadband|water|gas|\brent\b|\bemi\b|insurance|dth|बिजली|रिचार्ज|बिल|किराया|पानी/i],
  ['Shopping', /shop|amazon|flipkart|myntra|meesho|cloth|shoe|dress|kapde|कपड़े|शॉपिंग/i],
  ['Entertainment', /movie|cinema|netflix|prime|hotstar|spotify|game|party|मूवी|फिल्म/i],
  ['Healthcare', /medicine|medical|doctor|hospital|pharmacy|clinic|\btest\b|dawa|दवा|डॉक्टर|अस्पताल/i],
  ['Education', /school|college|fee|book|course|tuition|exam|class|स्कूल|फीस|किताब/i],
  ['Travel', /flight|hotel|trip|travel|tour|holiday|ticket|यात्रा|होटल/i]
]
export function parseEntry(text) {
  const s = String(text || '').replace(/,/g, '')
  const m = s.match(/(\d+(?:\.\d+)?)\s*(k|thousand|हज़ार|हजार)?/i)
  if (!m) return null
  let amount = parseFloat(m[1]); if (m[2]) amount *= 1000
  const income = /receiv|got |credited|salary|income|earned|bonus|refund|freelanc|client paid|मिले|मिला|सैलरी|तनख्वाह|आय|कमाई/i.test(s)
  let cat = 'Other'
  if (income) cat = /salary|सैलरी|तनख्वाह/i.test(s) ? 'Salary' : /business|shop sale|बिज़नेस|दुकान/i.test(s) ? 'Business' : /freelanc|client|project/i.test(s) ? 'Freelance' : 'Other'
  else for (const [c, re] of KW) if (re.test(s)) { cat = c; break }
  return { type: income ? 'income' : 'expense', amount: r2(amount), cat, note: String(text).trim().slice(0, 120) }
}

/* ---------- CSV ---------- */
export const csvCell = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
export function parseCSV(text) {
  const rows = [], re = /("([^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/g
  let row = [], m
  while ((m = re.exec(text)) && m[0] !== '') {
    let v = m[1]; if (v[0] === '"') v = v.slice(1, -1).replace(/""/g, '"')
    row.push(v.trim())
    if (m[3] !== ',') { rows.push(row); row = [] }
    if (re.lastIndex >= text.length) break
  }
  if (row.length) rows.push(row)
  return rows.filter(r => r.some(c => c))
}
