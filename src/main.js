import '@fontsource/dm-sans/400.css'; import '@fontsource/dm-sans/500.css'; import '@fontsource/dm-sans/700.css'; import '@fontsource/dm-sans/800.css'
import '@fontsource/manrope/700.css'; import '@fontsource/manrope/800.css'
import './style.css'
import { Capacitor } from '@capacitor/core'
import { DE, DI, load, persist, fresh, migrate, uid, esc, r2, fmt, ymd, today, nowL, pdate, days, addMonths, dshort, dlong, dtime, dueText, sum, inMonth, inPeriod, weekStart, byCat, parseEntry, csvCell, parseCSV, monthKey } from './store.js'
import { Native, icon, catIcon, PALETTE, bars, donut, line, saveFile, makePDF, sha256, encrypt, decrypt } from './ui.js'

const VER = '2.3.0', REPO = 'tarunElevation/nuvora-releases'
let BUILD = Number(import.meta.env.VITE_BUILD || 0)
const $ = s => document.querySelector(s)
let S = load(), V = 'home'
const T = { p: 'month', f: 'all', c: 'all', q: '' }          // Activity filters
let PAY = 'emi', DEBT = 'lent', DQ = '', SHOWDONE = false, AN = 'month'
let chat = [], BIO = false

const save = () => { if (!persist(S)) toast('Could not save data on this device'); clearTimeout(save.t); save.t = setTimeout(scheduleReminders, 1500) }
const cats = t => [...(t === 'income' ? DI : DE), ...(S.cats[t] || [])]
const greet = () => { const h = new Date().getHours(), n = esc(((S.profile && S.profile.name) || '').trim().split(/\s+/)[0].slice(0, 14)), g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; return g + (n ? ', ' + n : '') + '.' }
const monthTx = (off = 0) => S.tx.filter(t => inMonth(t, off))
const mname = off => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth() + off, 1).toLocaleDateString('en-IN', { month: 'short' }) }
function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'show'; clearTimeout(toast.h); toast.h = setTimeout(() => t.className = '', 2200) }
const NAVSTK = []   // back-button history: previous screens
const pushNav = () => { NAVSTK.push({ v: V, pay: PAY }); if (NAVSTK.length > 30) NAVSTK.shift() }
const go = v => { if (v !== V) pushNav(); V = v; render(); window.scrollTo(0, 0) }
const closeM = () => { $('#modal').innerHTML = '' }
const SR = window.SpeechRecognition || window.webkitSpeechRecognition

/* =========================================================
   Alerts / notification centre
   ========================================================= */
function alerts() {
  const a = [], N = S.settings.notif, m = monthTx(), exp = sum(m, 'expense')
  const pctMsg = (name, spent, lim) => { const p = Math.round(spent / lim * 100); if (p >= 100) a.push({ k: 'budget', t: `${name} exceeded by ${fmt(spent - lim)}.`, go: 'bud', bad: 1 }); else if (p >= 80) a.push({ k: 'budget', t: `${name}: ${p}% used.`, go: 'bud' }) }
  if (N.budget) {
    if (S.budget.month) pctMsg('Monthly budget', exp, S.budget.month)
    if (S.budget.week) pctMsg('Weekly budget', sum(S.tx.filter(t => inPeriod(t, 'week')), 'expense'), S.budget.week)
    const cs = Object.fromEntries(byCat(m))
    Object.entries(S.budget.cat).forEach(([c, b]) => { if (b > 0 && cs[c]) pctMsg(c + ' budget', cs[c], b) })
  }
  const due = (on, k, list, label, gotab) => { if (!on) return; list.forEach(x => { const d = days(x.d); if (d <= 3) a.push({ k, t: `${label(x)} — ${dueText(x.d).toLowerCase()}.`, go: 'pay', tab: gotab, bad: d < 0 }) }) }
  due(N.emi, 'emi', S.emi.map(e => ({ d: e.next, e })), x => `${x.e.name} EMI ${fmt(x.e.amt)}`, 'emi')
  due(N.bill, 'bill', S.bills.filter(b => !b.done).map(b => ({ d: b.due, b })), x => `${x.b.name} bill ${fmt(x.b.amt)}`, 'bills')
  due(N.credit, 'credit', S.credit.filter(c => c.out > 0 && c.due).map(c => ({ d: c.due, c })), x => `${x.c.name} payment ${fmt(x.c.out)}`, 'credit')
  due(N.debt, 'debt', S.debts.filter(d => !d.closed && d.due).map(d => ({ d: d.due, x: d })), x => (x.x.kind === 'lent' ? `Collect ${fmt(pending(x.x))} from ` : `Repay ${fmt(pending(x.x))} to `) + x.x.person, 'udhar')
  if (N.backup && S.tx.length >= 3) { const lb = S.settings.lastBackup; if (!lb || days(lb) < -7) a.push({ k: 'backup', t: lb ? `Last backup was ${-days(lb)} days ago. Back up your data.` : 'You have never backed up your data.', go: 'set' }) }
  const n = new Date()
  if (n.getDate() <= 5) { const lm = monthTx(-1); if (lm.length) { const i = sum(lm, 'income'), e = sum(lm, 'expense'); a.push({ k: 'summary', t: `${mname(-1)} summary: income ${fmt(i)}, spent ${fmt(e)}, saved ${fmt(i - e)}.`, go: 'an' }) } }
  return a
}
const alertSig = a => a.map(x => x.t).join('|')

/* =========================================================
   Layout
   ========================================================= */
const NAV = [['home', 'Home', 'home'], ['tx', 'Activity', 'activity'], ['bud', 'Budget', 'chart'], ['pay', 'Payments', 'wallet'], ['ai', 'AI Assist', 'spark']]
function top() {
  const a = alerts(), dot = a.length && alertSig(a) !== S.settings.seen
  return `<div class="brand" data-act="nav" data-v="home"><div class="brand-mark im"><img src="/logo-mark.png" alt=""></div><div><div class="brand-name">NUVORA</div><div class="brand-caption">MONEY MANAGEMENT</div></div></div>
  <button class="icon-button" data-act="bell" aria-label="Notifications">${icon('bell')}${dot ? '<i></i>' : ''}</button>`
}
function render() {
  document.documentElement.dataset.theme = S.settings.theme
  $('#top').innerHTML = top()
  $('#view').innerHTML = (VIEWS[V] || VIEWS.home)()
  $('#nav').innerHTML = NAV.map(([k, l, i]) => `<button class="${V === k ? 'active' : ''}" data-act="nav" data-v="${k}">${icon(i)}<span>${l.toUpperCase()}</span></button>`).join('')
  if (V === 'tx') list()
  if (V === 'ai') { const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight }
}
const head = (eb, title, right = '') => `<div class="section-heading"><div><span class="eyebrow">${eb}</span><h3>${title}</h3></div>${right}</div>`
const pageHead = (eb, title, back) => `<div class="page-head">${back ? `<button class="back" data-act="nav" data-v="${back}">${icon('back')}</button>` : ''}<div><span class="eyebrow">${eb}</span><h1>${title}</h1></div></div>`
const empty = (t, btn = '') => `<div class="empty">${t}${btn}</div>`
const prog = (v, max) => { const p = max ? Math.round(v / max * 100) : 0; return `<div class="prog"><i class="${p >= 100 ? 'over' : p >= 80 ? 'warn' : ''}" style="width:${Math.min(100, p)}%"></i></div>` }
const change = (a, b, good) => { if (!(b > 0)) return `<small class="mut">This month</small>`; const c = Math.round((a - b) / b * 1000) / 10; return `<small class="${(c >= 0) === good ? '' : 'bad'}">${c >= 0 ? '↑' : '↓'} ${Math.abs(c)}% vs ${mname(-1)}</small>` }
function txRow(t) {
  return `<div class="transaction" data-act="tx-edit" data-id="${t.id}"><div class="transaction-icon ${t.type}">${icon(catIcon(t.cat))}</div>
  <div class="transaction-info"><strong>${esc(t.note || t.cat)}</strong><span>${esc(t.cat)}${t.mode ? ' · ' + esc(t.mode) : ''} · ${dtime(t.date)}</span></div>
  <strong class="amount ${t.type === 'income' ? 'positive' : ''}">${t.type === 'income' ? '+' : '−'}${fmt(t.amount)}</strong></div>`
}

/* =========================================================
   HOME
   ========================================================= */
function upcoming(limit = 99, within = 30) {
  const u = []
  S.emi.forEach(e => u.push({ n: e.name + ' EMI', s: e.bank || 'Loan EMI', d: e.next, a: e.amt, ic: 'calendar', cls: 'purple', tab: 'emi' }))
  S.bills.filter(b => !b.done).forEach(b => u.push({ n: b.name, s: b.cat + ' bill', d: b.due, a: b.amt, ic: 'bolt', cls: '', tab: 'bills' }))
  S.credit.filter(c => c.out > 0 && c.due).forEach(c => u.push({ n: c.name, s: 'Credit / Pay Later', d: c.due, a: c.out, ic: 'card', cls: '', tab: 'credit' }))
  S.debts.filter(d => !d.closed && d.kind === 'borrowed' && d.due).forEach(d => u.push({ n: 'Repay ' + d.person, s: 'Udhar', d: d.due, a: pending(d), ic: 'users', cls: 'red', tab: 'udhar' }))
  return u.filter(x => days(x.d) <= within).sort((a, b) => a.d.localeCompare(b.d)).slice(0, limit)
}
const payCard = x => `<div class="payment-card" data-act="pay-tab" data-tab="${x.tab}"><div class="payment-icon ${x.cls}">${icon(x.ic)}</div><div class="payment-info"><strong>${esc(x.n)}</strong><span class="${days(x.d) < 0 ? 'bad' : ''}">${esc(x.s)} · ${dshort(x.d)} · ${dueText(x.d)}</span></div><strong>${fmt(x.a)}</strong></div>`

function home() {
  const m = monthTx(), lm = monthTx(-1), inc = sum(m, 'income'), exp = sum(m, 'expense')
  const bal = sum(S.tx, 'income') - sum(S.tx, 'expense'), [ri, rd] = Math.abs(bal).toFixed(2).split('.')
  const B = S.budget.month, av = B ? B - exp : inc - exp
  const up = upcoming(3), ins = insights()[0]
  const recent = [...S.tx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const sr = inc > 0 ? Math.round((inc - exp) / inc * 100) : 0
  return `<section class="welcome"><div><span class="eyebrow">YOUR FINANCIAL OVERVIEW</span><h1>${greet()}</h1><p>Here's what's happening with your money.</p></div>
    <button class="avatar" data-act="nav" data-v="set" aria-label="Profile and settings">${S.profile.photo ? `<img src="${S.profile.photo}" alt="">` : esc((S.profile.name || 'N')[0].toUpperCase())}</button></section>
  <section class="balance-card"><div class="balance-top"><span>TOTAL BALANCE</span><span class="live-dot">● OVERVIEW</span></div>
    <h2>${bal < 0 ? '−' : ''}₹ ${Number(ri).toLocaleString('en-IN')}<span>.${rd}</span></h2>
    <div class="balance-bottom"><div><span>MONTHLY INCOME</span><strong>${fmt(inc)}</strong></div><div><span>MONTHLY EXPENSES</span><strong>${fmt(exp)}</strong></div>
    <button class="balance-arrow" data-act="nav" data-v="an" aria-label="Open analytics">${icon('arrow')}</button></div><div class="card-decoration"></div></section>
  <section class="quick-stats">
    <article class="stat-card"><div class="stat-icon green">${icon('arrow')}</div><span>INCOME</span><strong>${fmt(inc)}</strong>${change(inc, sum(lm, 'income'), true)}</article>
    <article class="stat-card"><div class="stat-icon red">${icon('activity')}</div><span>EXPENSES</span><strong>${fmt(exp)}</strong>${change(exp, sum(lm, 'expense'), false).replace('<small class="">', '<small>')}</article>
    <article class="stat-card"><div class="stat-icon purple">${icon('wallet')}</div><span>AVAILABLE</span><strong class="${av < 0 ? 'bad' : ''}">${fmt(av)}</strong><small class="${av < 0 ? 'bad' : ''}">${B ? 'Remaining budget' : 'Left this month'}</small></article>
  </section>
  <section class="section">${head('YOUR MONEY', 'Quick Actions')}
    <div class="quick-actions">
      <button data-act="tx-new" data-type="expense"><span>${icon('plus')}</span><strong>Add Expense</strong></button>
      <button data-act="tx-new" data-type="income"><span>${icon('wallet')}</span><strong>Add Income</strong></button>
      <button data-act="pay-tab" data-tab="emi"><span>${icon('calendar')}</span><strong>Manage EMI</strong></button>
      <button data-act="nav" data-v="bud"><span>${icon('chart')}</span><strong>My Budget</strong></button>
    </div></section>
  <section class="section">${head('THIS MONTH', 'Budget & Savings', `<button class="text-button" data-act="nav" data-v="bud">MANAGE ${icon('arrow')}</button>`)}
    <div class="panel two">
      <div>${B ? `<span class="k">MONTHLY BUDGET</span><b>${Math.round(exp / B * 100)}%</b>${prog(exp, B)}<small>${fmt(exp)} of ${fmt(B)}</small>` : `<span class="k">MONTHLY BUDGET</span><b>Not set</b><button class="link" data-act="budget-edit">Set a budget</button>`}</div>
      <div><span class="k">SAVINGS RATE</span><b class="${sr < 0 ? 'bad' : 'pos'}">${inc ? sr + '%' : '—'}</b>${prog(Math.max(0, sr), 100).replace('class="over"', 'class=""').replace('class="warn"', 'class=""')}<small>${inc ? fmt(inc - exp) + ' saved' : 'Add income to track'}</small></div>
    </div></section>
  <section class="section">${head('YOUR ACTIVITY', 'Recent Transactions', `<button class="text-button" data-act="nav" data-v="tx">VIEW ALL ${icon('arrow')}</button>`)}
    ${recent.length ? `<div class="transaction-list">${recent.map(txRow).join('')}</div>` : empty('No transactions yet.', `<button class="link" data-act="tx-new" data-type="expense">Add your first expense</button>`)}</section>
  <section class="section">${head('NEVER MISS A PAYMENT', 'Upcoming Payments', `<button class="text-button" data-act="nav" data-v="pay">VIEW ALL ${icon('arrow')}</button>`)}
    ${up.length ? up.map(payCard).join('') : empty('No payments due in the next 30 days.', `<button class="link" data-act="pay-tab" data-tab="bills">Add a bill reminder</button>`)}</section>
  <section class="ai-card"><div class="ai-symbol">${icon('spark')}</div><div><span>NUVORA INTELLIGENCE</span><h3>${ins ? 'Insight for you' : 'Your money, made smarter.'}</h3><p>${esc(ins || 'Add a few transactions and NUVORA will analyse your spending and suggest smarter ways to save.')}</p><button data-act="nav" data-v="ai">ASK AI ASSISTANT ${icon('arrow')}</button></div></section>
  <footer>NUVORA <span>·</span> CREATED BY TARUN <span>·</span> V${VER}</footer>`
}

/* =========================================================
   ACTIVITY (transaction history)
   ========================================================= */
function activity() {
  const seg = (arr, cur, key) => `<div class="seg">${arr.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-act="tf" data-k="${key}" data-val="${v}">${l}</button>`).join('')}</div>`
  return `${pageHead('YOUR ACTIVITY', 'Transactions')}
  ${quickBar()}
  <div class="search">${icon('search')}<input id="q" placeholder="Search notes or categories" value="${esc(T.q)}" autocomplete="off"></div>
  ${seg([['day', 'Today'], ['week', 'Week'], ['month', 'Month'], ['all', 'All']], T.p, 'p')}
  ${seg([['all', 'All'], ['expense', 'Expenses'], ['income', 'Income']], T.f, 'f')}
  <select id="tc" class="in sm"><option value="all">All categories</option>${[...new Set([...cats('expense'), ...cats('income')])].map(c => `<option ${T.c === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
  <div id="list"></div>
  <div class="row-btns"><button class="ghost" data-act="tx-csv">${icon('download')} Export CSV</button><button class="ghost" data-act="tx-new" data-type="expense">${icon('plus')} Add</button></div>`
}
function quickBar() {
  return `<div class="quick-bar"><input id="qe" placeholder='Try "spent 250 on food" or "received 10000 salary"' autocomplete="off">${SR ? `<button class="qb-mic" data-act="voice" data-target="qe" aria-label="Speak">${icon('mic')}</button>` : ''}<button class="qb-go" data-act="quick" aria-label="Add">${icon('arrow')}</button></div>`
}
function filtered() {
  const q = T.q.toLowerCase()
  return S.tx.filter(t => inPeriod(t, T.p) && (T.f === 'all' || t.type === T.f) && (T.c === 'all' || t.cat === T.c) && (!q || (t.cat + ' ' + (t.note || '')).toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date))
}
function list() {
  const a = filtered(), el = $('#list'); if (!el) return
  if (!a.length) { el.innerHTML = empty(S.tx.length ? 'No transactions match these filters.' : 'No transactions yet. Use the box above or tap Add.'); return }
  const groups = {}; a.forEach(t => (groups[t.date.slice(0, 10)] = groups[t.date.slice(0, 10)] || []).push(t))
  const label = d => { const n = days(d); return n === 0 ? 'Today' : n === -1 ? 'Yesterday' : dlong(d) }
  el.innerHTML = `<div class="mini-stats"><div><span>INCOME</span><b class="pos">${fmt(sum(a, 'income'))}</b></div><div><span>EXPENSES</span><b>${fmt(sum(a, 'expense'))}</b></div><div><span>NET</span><b class="${sum(a, 'income') - sum(a, 'expense') < 0 ? 'bad' : 'pos'}">${fmt(sum(a, 'income') - sum(a, 'expense'))}</b></div></div>` +
    Object.entries(groups).map(([d, ts]) => `<div class="group-h"><span>${label(d)}</span><span>${fmt(sum(ts, 'income') - sum(ts, 'expense'))}</span></div><div class="transaction-list">${ts.map(txRow).join('')}</div>`).join('')
}

/* =========================================================
   BUDGET
   ========================================================= */
function budget() {
  const m = monthTx(), exp = sum(m, 'expense'), cs = Object.fromEntries(byCat(m)), B = S.budget
  const wk = sum(S.tx.filter(t => inPeriod(t, 'week')), 'expense')
  const hist = [-3, -2, -1, 0].map(o => ({ l: mname(o), a: sum(monthTx(o), 'expense'), b: o === 0 ? (B.month || 0) : (B.month || 0) }))
  const n = new Date(), dim = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(), left = dim - n.getDate() + 1
  const names = cats('expense')
  return `${pageHead('SMART BUDGET', 'Budget')}
  <div class="balance-card slim"><div class="balance-top"><span>MONTHLY BUDGET</span><button class="chip" data-act="budget-edit">${B.month ? 'EDIT' : 'SET BUDGET'}</button></div>
    <h2>${B.month ? fmt(Math.max(0, B.month - exp)) : '₹ —'}<span class="sub">${B.month ? ' left' : ''}</span></h2>
    ${B.month ? `${prog(exp, B.month)}<div class="balance-bottom"><div><span>SPENT</span><strong>${fmt(exp)}</strong></div><div><span>BUDGET</span><strong>${fmt(B.month)}</strong></div><div><span>PER DAY LEFT</span><strong>${fmt(Math.max(0, B.month - exp) / left)}</strong></div></div>` : '<p class="muted">Set a monthly limit to get alerts at 80% and 100%.</p>'}
    <div class="card-decoration"></div></div>
  <div class="panel two"><div><span class="k">WEEKLY BUDGET</span><b>${B.week ? fmt(Math.max(0, B.week - wk)) + ' left' : 'Not set'}</b>${B.week ? prog(wk, B.week) + `<small>${fmt(wk)} of ${fmt(B.week)} this week</small>` : '<button class="link" data-act="budget-edit">Set weekly budget</button>'}</div>
    <div><span class="k">VS LAST MONTH</span>${(() => { const l = sum(monthTx(-1), 'expense'); if (!l) return '<b>—</b><small>No data for ' + mname(-1) + '</small>'; const c = Math.round((exp - l) / l * 100); return `<b class="${c > 0 ? 'bad' : 'pos'}">${c > 0 ? '↑' : '↓'} ${Math.abs(c)}%</b><small>${fmt(l)} spent in ${mname(-1)}</small>` })()}</div></div>
  <section class="section">${head('MONTH BY MONTH', 'Spending vs Budget')}<div class="panel">${bars(hist, { legend: ['Spent', 'Budget'] })}</div></section>
  <section class="section">${head('BY CATEGORY', 'Category Budgets')}
  <div class="transaction-list">${names.map(c => { const b = B.cat[c] || 0, s = cs[c] || 0; return `<div class="transaction col" data-act="catbud" data-c="${esc(c)}"><div class="tr-top"><div class="transaction-icon">${icon(catIcon(c))}</div><div class="transaction-info"><strong>${esc(c)}</strong><span>${b ? `${fmt(s)} of ${fmt(b)} · ${Math.round(s / b * 100)}%` : s ? fmt(s) + ' spent · tap to set limit' : 'Tap to set a limit'}</span></div><strong class="amount ${b && s > b ? 'bad' : ''}">${b ? fmt(Math.max(0, b - s)) : ''}</strong></div>${b ? prog(s, b) : ''}</div>` }).join('')}</div></section>`
}

/* =========================================================
   PAYMENTS: EMI · Bills · Credit · Udhar
   ========================================================= */
const pending = d => r2(d.amount - (d.paid || []).reduce((s, p) => s + p.amt, 0))
function payments() {
  const tabs = [['emi', 'EMI'], ['bills', 'Bills'], ['credit', 'Credit'], ['udhar', 'Udhar']]
  return `${pageHead('NEVER MISS A PAYMENT', 'Payments')}<div class="seg">${tabs.map(([k, l]) => `<button class="${PAY === k ? 'on' : ''}" data-act="pay-tab" data-tab="${k}">${l}</button>`).join('')}</div>${{ emi: emiView, bills: billView, credit: creditView, udhar: debtView }[PAY]()}`
}
function emiView() {
  const l = [...S.emi].sort((a, b) => a.next.localeCompare(b.next)), tot = l.reduce((s, e) => s + e.amt, 0), rem = l.reduce((s, e) => s + e.amt * e.left, 0)
  const inc = sum(monthTx(), 'income')
  return `<div class="mini-stats"><div><span>MONTHLY EMI</span><b>${fmt(tot)}</b></div><div><span>REMAINING</span><b>${fmt(rem)}</b></div><div><span>OF INCOME</span><b class="${inc && tot / inc > .4 ? 'bad' : ''}">${inc ? Math.round(tot / inc * 100) + '%' : '—'}</b></div></div>
  <button class="add-btn" data-act="emi-form">${icon('plus')} Add EMI</button>
  ${l.length ? l.map(e => { const paid = (e.hist || []).length, all = paid + e.left, d = days(e.next); return `<div class="item-card">
    <div class="tr-top"><div class="payment-icon purple">${icon('calendar')}</div><div class="transaction-info"><strong>${esc(e.name)}</strong><span>${esc(e.bank || 'Loan')}${e.rate ? ' · ' + e.rate + '% p.a.' : ''}</span></div><strong>${fmt(e.amt)}<small class="per">/mo</small></strong></div>
    ${prog(paid, all).replace(/class="(over|warn)"/, 'class=""')}
    <div class="kv"><span>${paid} of ${all} paid</span><span>${e.left} left · ${fmt(e.amt * e.left)}</span></div>
    <div class="kv"><span class="${d < 0 ? 'bad' : d <= 3 ? 'warn-t' : ''}">Next: ${dlong(e.next)} · ${dueText(e.next)}</span>${e.total ? `<span>Loan ${fmt(e.total)}</span>` : ''}</div>
    <div class="acts"><button data-act="emi-hist" data-id="${e.id}">History</button><button data-act="emi-form" data-id="${e.id}">Edit</button><button class="pri" data-act="emi-paid" data-id="${e.id}">Mark paid</button></div></div>` }).join('') : empty('No EMIs yet. Add a loan to track installments and get reminders.')}`
}
function billView() {
  const open = S.bills.filter(b => !b.done).sort((a, b) => a.due.localeCompare(b.due)), od = open.filter(b => days(b.due) < 0), up = open.filter(b => days(b.due) >= 0), done = S.bills.filter(b => b.done)
  const card = b => `<div class="item-card"><div class="tr-top"><div class="payment-icon">${icon(catIcon(b.cat === 'Electricity' ? 'Bills' : 'Bills'))}</div><div class="transaction-info"><strong>${esc(b.name)}</strong><span class="${days(b.due) < 0 ? 'bad' : ''}">${esc(b.cat)} · ${b.freq === 'once' ? 'One-time' : b.freq[0].toUpperCase() + b.freq.slice(1)} · ${b.done ? 'Paid' : dlong(b.due) + ' · ' + dueText(b.due)}</span></div><strong>${fmt(b.amt)}</strong></div>
    <div class="acts"><button data-act="bill-form" data-id="${b.id}">Edit</button>${b.done ? '' : `<button class="pri" data-act="bill-paid" data-id="${b.id}">Mark paid</button>`}</div></div>`
  return `<div class="mini-stats"><div><span>OVERDUE</span><b class="${od.length ? 'bad' : ''}">${od.length}</b></div><div><span>DUE IN 7 DAYS</span><b>${up.filter(b => days(b.due) <= 7).length}</b></div><div><span>THIS MONTH</span><b>${fmt(open.filter(b => b.due.slice(0, 7) === monthKey(new Date())).reduce((s, b) => s + b.amt, 0))}</b></div></div>
  <button class="add-btn" data-act="bill-form">${icon('plus')} Add Bill</button>
  ${od.length ? `<div class="group-h"><span class="bad">Overdue</span></div>${od.map(card).join('')}` : ''}
  ${up.length ? `<div class="group-h"><span>Upcoming</span></div>${up.map(card).join('')}` : ''}
  ${!open.length ? empty('No bills yet. Add electricity, recharge, rent or any recurring bill.') : ''}
  ${done.length ? `<div class="group-h"><span>Paid one-time bills</span></div>${done.slice(-5).map(card).join('')}` : ''}`
}
function creditView() {
  const out = S.credit.reduce((s, c) => s + c.out, 0), lim = S.credit.reduce((s, c) => s + (c.limit || 0), 0)
  return `<div class="mini-stats"><div><span>OUTSTANDING</span><b class="${out ? 'bad' : ''}">${fmt(out)}</b></div><div><span>TOTAL LIMIT</span><b>${fmt(lim)}</b></div><div><span>AVAILABLE</span><b class="pos">${fmt(Math.max(0, lim - out))}</b></div></div>
  <button class="add-btn" data-act="credit-form">${icon('plus')} Add Credit / Pay Later</button>
  ${S.credit.length ? S.credit.map(c => `<div class="item-card"><div class="tr-top"><div class="payment-icon">${icon('card')}</div><div class="transaction-info"><strong>${esc(c.name)}</strong><span class="${c.out && c.due && days(c.due) < 0 ? 'bad' : ''}">${c.out && c.due ? 'Due ' + dlong(c.due) + ' · ' + dueText(c.due) : c.out ? 'No due date set' : 'Nothing due'}</span></div><strong class="${c.out ? '' : 'pos'}">${fmt(c.out)}</strong></div>
    ${c.limit ? prog(c.out, c.limit) + `<div class="kv"><span>Used ${Math.round(c.out / c.limit * 100)}%</span><span>Available ${fmt(Math.max(0, c.limit - c.out))} of ${fmt(c.limit)}</span></div>` : ''}
    <div class="acts"><button data-act="credit-spend" data-id="${c.id}">Add spend</button><button data-act="credit-hist" data-id="${c.id}">History</button><button data-act="credit-form" data-id="${c.id}">Edit</button>${c.out ? `<button class="pri" data-act="credit-pay" data-id="${c.id}">Pay</button>` : ''}</div></div>`).join('') : empty('Track Flipkart Pay Later, Amazon Pay Later, Simpl, LazyPay or credit cards. Entries are manual — NUVORA does not connect to these services.')}`
}
function debtView() {
  const open = S.debts.filter(d => !d.closed), get = open.filter(d => d.kind === 'lent').reduce((s, d) => s + pending(d), 0), owe = open.filter(d => d.kind === 'borrowed').reduce((s, d) => s + pending(d), 0)
  const q = DQ.toLowerCase(), l = S.debts.filter(d => d.kind === DEBT && (SHOWDONE || !d.closed) && (!q || (d.person + ' ' + (d.phone || '') + ' ' + (d.note || '')).toLowerCase().includes(q))).sort((a, b) => (a.closed - b.closed) || (a.due || '9').localeCompare(b.due || '9'))
  return `<div class="mini-stats"><div><span>YOU'LL GET</span><b class="pos">${fmt(get)}</b></div><div><span>YOU OWE</span><b class="${owe ? 'bad' : ''}">${fmt(owe)}</b></div><div><span>NET</span><b>${fmt(get - owe)}</b></div></div>
  <div class="seg"><button class="${DEBT === 'lent' ? 'on' : ''}" data-act="debt-kind" data-k="lent">Money Lent</button><button class="${DEBT === 'borrowed' ? 'on' : ''}" data-act="debt-kind" data-k="borrowed">Money Borrowed</button></div>
  <div class="search">${icon('search')}<input id="dq" placeholder="Search name or number" value="${esc(DQ)}" autocomplete="off"></div>
  <button class="add-btn" data-act="debt-form">${icon('plus')} Add ${DEBT === 'lent' ? 'money lent' : 'money borrowed'}</button>
  <div id="dlist">${debtList(l)}</div>
  <label class="check"><input type="checkbox" data-act="debt-done" ${SHOWDONE ? 'checked' : ''}> Show settled records</label>`
}
function debtList(l) {
  return l.length ? l.map(d => { const p = pending(d); return `<div class="item-card ${d.closed ? 'done' : ''}"><div class="tr-top"><div class="payment-icon ${d.kind === 'lent' ? '' : 'red'}">${icon('users')}</div><div class="transaction-info"><strong>${esc(d.person)}</strong><span class="${!d.closed && d.due && days(d.due) < 0 ? 'bad' : ''}">${d.closed ? 'Settled' : d.due ? 'Expected ' + dlong(d.due) + ' · ' + dueText(d.due) : 'Given ' + dlong(d.date)}${d.note ? ' · ' + esc(d.note) : ''}</span></div><strong class="${d.kind === 'lent' ? 'pos' : ''}">${fmt(p)}</strong></div>
    ${(d.paid || []).length ? prog(d.amount - p, d.amount).replace(/class="(over|warn)"/, 'class=""') + `<div class="kv"><span>${fmt(d.amount - p)} of ${fmt(d.amount)} ${d.kind === 'lent' ? 'received' : 'repaid'}</span><span>${d.paid.length} payment(s)</span></div>` : ''}
    <div class="acts">${d.phone ? `<a class="btn" href="tel:${esc(d.phone)}">${icon('phone')}</a>` : ''}<button data-act="debt-form" data-id="${d.id}">Edit</button>${d.closed ? '' : `<button data-act="debt-part" data-id="${d.id}">Partial</button><button class="pri" data-act="debt-settle" data-id="${d.id}">Settle</button>`}</div></div>` }).join('') : empty(DQ ? 'No records match your search.' : DEBT === 'lent' ? 'No money lent yet.' : 'No money borrowed yet.')
}

/* =========================================================
   AI ASSIST (on-device analysis)
   ========================================================= */
function insights() {
  const m = monthTx(), lm = monthTx(-1), inc = sum(m, 'income'), exp = sum(m, 'expense'), cs = byCat(m), out = []
  if (!S.tx.length) return out
  const n = new Date(), dim = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(), proj = Math.round(exp / n.getDate() * dim)
  if (cs[0] && exp) out.push(`${cs[0][0]} is your biggest expense this month at ${fmt(cs[0][1])} (${Math.round(cs[0][1] / exp * 100)}% of spending).`)
  if (exp) out.push(`At your current pace you will spend about ${fmt(proj)} this month${S.budget.month ? (proj > S.budget.month ? `, ${fmt(proj - S.budget.month)} over budget.` : `, within your ${fmt(S.budget.month)} budget.`) : '.'}`)
  if (inc > 0) out.push(inc >= exp ? `You have saved ${Math.round((inc - exp) / inc * 100)}% of this month's income (${fmt(inc - exp)}).` : `You have spent ${fmt(exp - inc)} more than you earned this month.`)
  const lcs = Object.fromEntries(byCat(lm))
  cs.forEach(([c, v]) => { const l = lcs[c]; if (l > 0 && v > l * 1.3 && v - l > 500) out.push(`${c} spending is up ${Math.round((v - l) / l * 100)}% compared with ${mname(-1)} (${fmt(l)} → ${fmt(v)}).`) })
  // unusual: single expense > 3x the category's typical amount
  const byC = {}; S.tx.filter(t => t.type === 'expense').forEach(t => (byC[t.cat] = byC[t.cat] || []).push(t.amount))
  m.filter(t => t.type === 'expense').forEach(t => { const a = byC[t.cat]; if (a.length >= 4) { const avg = (a.reduce((s, x) => s + x, 0) - t.amount) / (a.length - 1); if (t.amount > avg * 3 && t.amount > 1000) out.push(`Unusual: ${fmt(t.amount)} on ${t.cat} on ${dshort(t.date)} is over 3× your usual ${t.cat} spend.`) } })
  const small = m.filter(t => t.type === 'expense' && t.amount <= 300 && ['Food', 'Shopping', 'Entertainment', 'Other'].includes(t.cat))
  if (small.length >= 8) out.push(`${small.length} small purchases (under ₹300) added up to ${fmt(sum(small))} this month. Cutting half would save about ${fmt(sum(small) / 2)}.`)
  if (inc > 0) out.push(`A realistic savings goal: ${fmt(Math.round(inc * 0.2 / 100) * 100)} per month (20% of income).`)
  const emi = S.emi.reduce((s, e) => s + e.amt, 0); if (emi && inc) out.push(`EMIs take ${Math.round(emi / inc * 100)}% of your income${emi / inc > 0.4 ? ' — above the 40% comfort level.' : '.'}`)
  return out
}
function answer(qs) {
  const q = qs.toLowerCase(), m = monthTx(), lm = monthTx(-1), inc = sum(m, 'income'), exp = sum(m, 'expense'), cs = byCat(m)
  if (!S.tx.length && !/emi|loan|bill|debt|udhar|credit/.test(q)) return 'I don\'t have any transactions yet. Add a few expenses and income, then ask me again.'
  const amt = (qs.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k)?/i) || [])
  if (/save|bach|बचा/.test(q) && amt[1]) {
    const goal = parseFloat(amt[1]) * (amt[2] ? 1000 : 1), cur = inc - exp, need = goal - cur
    if (need <= 0) return `You already save about ${fmt(cur)} a month, which covers ${fmt(goal)}. Move it to savings at the start of each month so it doesn't get spent.`
    let left = need; const plan = []
    for (const [c, v] of cs) { if (left <= 0) break; if (['Bills', 'Healthcare', 'Education'].includes(c)) continue; const cut = Math.min(v * 0.3, left); if (cut >= 100) { plan.push(`${c}: cut ${fmt(cut)} (30% of ${fmt(v)})`); left -= cut } }
    return `To save ${fmt(goal)} a month you need ${fmt(need)} more than now (current savings ${fmt(cur)}).\n${plan.length ? 'Suggested cuts:\n• ' + plan.join('\n• ') : ''}${left > 0 ? `\nEven with these cuts you'd be ${fmt(left)} short — consider adding income.` : ''}`
  }
  if (/most|highest|biggest|top|सबसे/.test(q)) return cs.length ? `Your highest spending category this month is ${cs[0][0]} at ${fmt(cs[0][1])}.\n` + cs.slice(0, 5).map(([c, v], i) => `${i + 1}. ${c} — ${fmt(v)} (${Math.round(v / exp * 100)}%)`).join('\n') : 'No expenses recorded this month yet.'
  if (/emi|loan/.test(q)) { if (!S.emi.length) return 'You have no EMIs added. Add them in Payments → EMI.'; const tot = S.emi.reduce((s, e) => s + e.amt * e.left, 0); return `You have ${S.emi.length} EMI(s): ${fmt(S.emi.reduce((s, e) => s + e.amt, 0))} per month, ${fmt(tot)} remaining in total.\n` + S.emi.map(e => `• ${e.name}: ${e.left} × ${fmt(e.amt)}, next ${dshort(e.next)}`).join('\n') }
  if (/bill/.test(q)) { const b = S.bills.filter(x => !x.done).sort((a, c) => a.due.localeCompare(c.due)); return b.length ? 'Upcoming bills:\n' + b.slice(0, 6).map(x => `• ${x.name} ${fmt(x.amt)} — ${dueText(x.due)}`).join('\n') : 'No pending bills.' }
  if (/udhar|debt|owe|lent|borrow|उधार/.test(q)) { const o = S.debts.filter(d => !d.closed); return o.length ? `People owe you ${fmt(o.filter(d => d.kind === 'lent').reduce((s, d) => s + pending(d), 0))}; you owe ${fmt(o.filter(d => d.kind === 'borrowed').reduce((s, d) => s + pending(d), 0))}.` : 'No pending udhar records.' }
  if (/credit|pay later|simpl|lazypay/.test(q)) return S.credit.length ? `Total credit outstanding: ${fmt(S.credit.reduce((s, c) => s + c.out, 0))}.\n` + S.credit.map(c => `• ${c.name}: ${fmt(c.out)}${c.due && c.out ? ', due ' + dshort(c.due) : ''}`).join('\n') : 'No credit accounts added.'
  if (/income|earn|salary|कमा/.test(q)) return `Income this month: ${fmt(inc)}${sum(lm, 'income') ? ` (${mname(-1)}: ${fmt(sum(lm, 'income'))})` : ''}.\n` + byCat(m, 'income').map(([c, v]) => `• ${c}: ${fmt(v)}`).join('\n')
  if (/budget/.test(q)) return S.budget.month ? `You have used ${Math.round(exp / S.budget.month * 100)}% of your ${fmt(S.budget.month)} budget. ${fmt(Math.max(0, S.budget.month - exp))} left.` : `No budget set. Based on your income, a budget of about ${fmt(Math.round(inc * 0.7 / 500) * 500 || 15000)} would leave room to save 30%.`
  if (/summary|report|overview|month/.test(q) && !/spend|spent|kharch/.test(q)) return monthlySummary()
  if (/week/.test(q)) { const w = S.tx.filter(t => inPeriod(t, 'week')); return `This week you spent ${fmt(sum(w, 'expense'))} and earned ${fmt(sum(w, 'income'))}.` }
  if (/today|aaj|आज/.test(q)) { const d = S.tx.filter(t => inPeriod(t, 'day')); return `Today you spent ${fmt(sum(d, 'expense'))}.` }
  if (/unusual|strange|weird|unnecessary|waste/.test(q)) { const i = insights().filter(x => /Unusual|small purchases|up \d+%/.test(x)); return i.length ? i.join('\n') : 'Nothing unusual stands out in your spending this month.' }
  for (const c of cats('expense')) if (q.includes(c.toLowerCase())) { const v = cs.find(x => x[0] === c); return `You spent ${fmt(v ? v[1] : 0)} on ${c} this month${byCat(lm).find(x => x[0] === c) ? ` (${mname(-1)}: ${fmt(byCat(lm).find(x => x[0] === c)[1])})` : ''}.` }
  if (/spend|spent|kharch|खर्च|expense/.test(q)) return `You spent ${fmt(exp)} this month${sum(lm, 'expense') ? `, compared with ${fmt(sum(lm, 'expense'))} in ${mname(-1)}` : ''}.${cs[0] ? ` Most of it went to ${cs[0][0]}.` : ''}`
  return 'I can answer questions like:\n• How much did I spend this month?\n• Where am I spending the most?\n• How can I save ₹5,000 monthly?\n• How much EMI do I have remaining?\n• Give me a monthly summary.'
}
function monthlySummary() {
  const m = monthTx(), inc = sum(m, 'income'), exp = sum(m, 'expense'), cs = byCat(m)
  return `${new Date().toLocaleDateString('en-IN', { month: 'long' })} so far:\n• Income: ${fmt(inc)}\n• Expenses: ${fmt(exp)}\n• Saved: ${fmt(inc - exp)}${inc ? ` (${Math.round((inc - exp) / inc * 100)}%)` : ''}\n• Transactions: ${m.length}${cs[0] ? `\n• Top category: ${cs[0][0]} (${fmt(cs[0][1])})` : ''}`
}
function ai() {
  if (!chat.length) chat = [{ me: 0, t: `Hi${S.profile.name ? ' ' + S.profile.name : ''}! I analyse your NUVORA data right here on your phone. Ask me anything about your money.` }]
  const chips = ['How much did I spend this month?', 'Where am I spending the most?', 'How can I save ₹5,000 monthly?', 'How much EMI do I have remaining?', 'Monthly summary']
  const ins = insights()
  return `${pageHead('NUVORA INTELLIGENCE', 'AI Assist')}
  <div class="chat" id="chat">${chat.map(c => `<div class="msg ${c.me ? 'me' : ''}">${esc(c.t).replace(/\n/g, '<br>')}</div>`).join('')}</div>
  <div class="chips">${chips.map(c => `<button data-act="ask" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <div class="quick-bar"><input id="aq" placeholder="Ask about your money..." autocomplete="off">${SR ? `<button class="qb-mic" data-act="voice" data-target="aq">${icon('mic')}</button>` : ''}<button class="qb-go" data-act="ask">${icon('send')}</button></div>
  <section class="section">${head('BASED ON YOUR DATA', 'Smart Insights')}${ins.length ? ins.map(t => `<div class="tip">${esc(t)}</div>`).join('') : empty('Insights appear once you add transactions.')}</section>
  <p class="fine">Answers are calculated on this device from your own data. No data leaves your phone. A cloud AI assistant (through a secure server, never with keys inside the app) is planned for a later update.</p>`
}

/* =========================================================
   ANALYTICS & REPORTS
   ========================================================= */
function analytics() {
  const per = AN, a = S.tx.filter(t => inPeriod(t, per)), inc = sum(a, 'income'), exp = sum(a, 'expense'), cs = byCat(a)
  const n = new Date()
  const days7 = [...Array(7)].map((_, i) => { const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 6 + i), k = ymd(d); return { l: d.toLocaleDateString('en-IN', { weekday: 'narrow' }), a: sum(S.tx.filter(t => t.type === 'expense' && t.date.slice(0, 10) === k)) } })
  const weeks = [...Array(8)].map((_, i) => { const s = weekStart(new Date(n.getFullYear(), n.getMonth(), n.getDate() - (7 - i) * 7)), e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7); return { l: s.getDate() + '/' + (s.getMonth() + 1), a: sum(S.tx.filter(t => t.type === 'expense' && pdate(t.date) >= s && pdate(t.date) < e)) } })
  const months = [-5, -4, -3, -2, -1, 0].map(o => ({ l: mname(o), a: sum(monthTx(o), 'income'), b: sum(monthTx(o), 'expense') }))
  const yr = [...Array(12)].map((_, i) => { const k = n.getFullYear() + '-' + String(i + 1).padStart(2, '0'), t = S.tx.filter(x => x.date.slice(0, 7) === k); return { m: new Date(n.getFullYear(), i, 1).toLocaleDateString('en-IN', { month: 'short' }), i: sum(t, 'income'), e: sum(t, 'expense') } })
  const mcs = Object.fromEntries(byCat(monthTx()))
  const budCats = Object.entries(S.budget.cat).filter(([, b]) => b > 0)
  return `${pageHead('REPORTS', 'Analytics', 'home')}
  <div class="seg">${[['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['all', 'All time']].map(([k, l]) => `<button class="${per === k ? 'on' : ''}" data-act="an" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="mini-stats"><div><span>INCOME</span><b class="pos">${fmt(inc)}</b></div><div><span>EXPENSES</span><b>${fmt(exp)}</b></div><div><span>SAVED</span><b class="${inc - exp < 0 ? 'bad' : 'pos'}">${fmt(inc - exp)}</b></div></div>
  <section class="section">${head('WHERE IT WENT', 'Category Breakdown')}<div class="panel">${cs.length ? `<div class="donut-wrap">${donut(cs)}<div class="donut-c"><small>Spent</small><b>${fmt(exp)}</b></div></div>${cs.map(([c, v], i) => `<div class="leg-row"><i style="background:${PALETTE[i % PALETTE.length]}"></i><span>${esc(c)}</span><span>${Math.round(v / exp * 100)}%</span><b>${fmt(v)}</b></div>`).join('')}` : empty('No expenses in this period.')}</div></section>
  <section class="section">${head('LAST 6 MONTHS', 'Income vs Expenses')}<div class="panel">${bars(months, { legend: ['Income', 'Expenses'] })}</div></section>
  <section class="section">${head('SAVINGS TREND', 'Monthly Savings')}<div class="panel">${line(months.map(x => x.a - x.b), months.map(x => x.l))}</div></section>
  <section class="section">${head('DAILY', 'Last 7 Days')}<div class="panel">${bars(days7)}</div></section>
  <section class="section">${head('WEEKLY', 'Last 8 Weeks')}<div class="panel">${bars(weeks)}</div></section>
  <section class="section">${head('THIS MONTH', 'Budget Performance')}<div class="panel">${S.budget.month || budCats.length ? `${S.budget.month ? `<div class="kv"><span>Overall</span><span>${fmt(sum(monthTx(), 'expense'))} / ${fmt(S.budget.month)}</span></div>${prog(sum(monthTx(), 'expense'), S.budget.month)}` : ''}${budCats.map(([c, b]) => `<div class="kv"><span>${esc(c)}</span><span>${fmt(mcs[c] || 0)} / ${fmt(b)}</span></div>${prog(mcs[c] || 0, b)}`).join('')}` : empty('No budgets set.')}</div></section>
  <section class="section">${head('LOANS', 'EMI Summary')}<div class="panel">${S.emi.length ? S.emi.map(e => `<div class="kv"><span>${esc(e.name)}</span><span>${fmt(e.amt)}/mo · ${e.left} left · ${fmt(e.amt * e.left)}</span></div>`).join('') + `<div class="kv tot"><span>Total remaining</span><span>${fmt(S.emi.reduce((s, e) => s + e.amt * e.left, 0))}</span></div>` : empty('No EMIs.')}</div></section>
  <section class="section">${head('YEARLY REPORT', String(n.getFullYear()))}<div class="panel"><table class="yr"><tr><th>Month</th><th>Income</th><th>Expense</th><th>Saved</th></tr>${yr.map(r => `<tr><td>${r.m}</td><td>${fmt(r.i)}</td><td>${fmt(r.e)}</td><td class="${r.i - r.e < 0 ? 'bad' : ''}">${fmt(r.i - r.e)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${fmt(yr.reduce((s, r) => s + r.i, 0))}</td><td>${fmt(yr.reduce((s, r) => s + r.e, 0))}</td><td>${fmt(yr.reduce((s, r) => s + r.i - r.e, 0))}</td></tr></table></div></section>
  <div class="row-btns"><button class="ghost" data-act="rep-csv">${icon('download')} CSV</button><button class="ghost" data-act="rep-pdf">${icon('file')} PDF report</button></div>`
}

/* =========================================================
   SETTINGS
   ========================================================= */
function settings() {
  const N = S.settings.notif, sw = (k, l) => `<label class="set-row"><span>${l}</span><input type="checkbox" class="switch" data-act="notif" data-k="${k}" ${N[k] ? 'checked' : ''}></label>`
  const row = (act, ic, l, sub = '', cls = '') => `<button class="set-row ${cls}" data-act="${act}"><span class="si">${icon(ic)}</span><span class="st">${l}${sub ? `<small>${sub}</small>` : ''}</span>${icon('arrow', 'chev')}</button>`
  return `${pageHead('PROFILE & PREFERENCES', 'Settings', 'home')}
  <div class="profile"><label class="avatar big">${S.profile.photo ? `<img src="${S.profile.photo}" alt="">` : esc((S.profile.name || 'N')[0].toUpperCase())}<input type="file" accept="image/*" id="ph" hidden></label>
    <div><input id="pn" class="in" value="${esc(S.profile.name)}" placeholder="Your name" maxlength="30"><small>Tap the photo to change it</small></div></div>
  <div class="set-group"><span class="eyebrow">PREFERENCES</span>
    <div class="set-row"><span>Currency</span><b>INR (₹)</b></div>
    <div class="set-row"><span>Language</span><b>English</b></div>
    ${SR ? `<label class="set-row"><span>Voice input language</span><select id="vl" class="in sm"><option value="en-IN" ${S.settings.voice !== 'hi-IN' ? 'selected' : ''}>English (India)</option><option value="hi-IN" ${S.settings.voice === 'hi-IN' ? 'selected' : ''}>Hindi</option></select></label>` : ''}
    <label class="set-row"><span>Dark mode</span><input type="checkbox" class="switch" data-act="theme" ${S.settings.theme !== 'light' ? 'checked' : ''}></label></div>
  <div class="set-group"><span class="eyebrow">NOTIFICATIONS</span>${sw('emi', 'EMI reminders')}${sw('bill', 'Bill reminders')}${sw('credit', 'Credit due dates')}${sw('debt', 'Udhar repayments')}${sw('budget', 'Budget alerts (80% / 100%)')}${sw('backup', 'Backup reminders')}
    <label class="set-row"><span>Phone notifications</span><input type="checkbox" class="switch" data-act="push" ${S.settings.push !== false ? 'checked' : ''}></label>
    <p class="fine">Due dates also reach your phone's notification bar at 9 AM, the day before and on the day.</p></div>
  <div class="set-group"><span class="eyebrow">SECURITY</span>${row('pin', 'lock', S.settings.pin ? 'Change app lock PIN' : 'Set app lock PIN', S.settings.pin ? 'App lock is on' : 'Ask for a PIN when NUVORA opens')}${BIO && S.settings.pin ? row('bio', 'lock', S.settings.bio ? 'Turn off fingerprint unlock' : 'Turn on fingerprint unlock', 'PIN stays as the backup') : ''}${S.settings.pin ? row('pin-off', 'shield', 'Turn off app lock') : ''}</div>
  <div class="set-group"><span class="eyebrow">AUTOMATION</span>${row('rec', 'refresh', 'Recurring entries', S.rec.filter(r => r.on).length + ' active · salary, SIP, rent')}</div>
  <div class="set-group"><span class="eyebrow">BACKUP & DATA</span>
    ${row('backup', 'download', 'Back up data (JSON)', S.settings.lastBackup ? 'Last backup ' + dlong(S.settings.lastBackup) : 'Never backed up')}
    ${row('backup-enc', 'lock', 'Encrypted backup', 'Protected with a password')}
    ${row('restore', 'upload', 'Restore from backup')}
    ${row('import', 'file', 'Import bank / UPI statement (CSV)', 'Google Pay, PhonePe, Paytm, bank exports')}
    ${row('tx-csv', 'download', 'Export transactions (CSV)')}
    ${row('wipe', 'trash', 'Delete all data', 'Permanently remove everything from this phone', 'danger')}
    <input type="file" id="rf" accept=".json,application/json" hidden><input type="file" id="cf" accept=".csv,text/csv,text/comma-separated-values" hidden></div>
  <div class="set-group"><span class="eyebrow">UPDATE CENTER</span><div class="set-row"><span>Current version</span><b>${VER} (build ${BUILD})</b></div>${row('upd', 'refresh', 'Check for updates')}</div>
  <div class="set-group"><span class="eyebrow">ABOUT</span>${row('privacy', 'shield', 'Privacy policy')}${row('terms', 'file', 'Terms & conditions')}${row('about', 'info', 'About NUVORA')}</div>
  <footer>NUVORA <span>·</span> CREATED BY TARUN <span>·</span> V${VER}</footer>`
}

const VIEWS = { home, tx: activity, bud: budget, pay: payments, ai, an: analytics, set: settings }

/* =========================================================
   Generic form sheet
   ========================================================= */
function sheet(html) { $('#modal').innerHTML = `<div class="modal show" data-act="modal-bg"><div class="modal-box">${html}</div></div>` }
function form({ eyebrow = 'NUVORA', title, fields, val = {}, onSave, onDelete, saveLabel = 'SAVE' }) {
  const f = ([k, l, t = 'text', o = {}]) => {
    const v = val[k] != null ? val[k] : (o.def != null ? o.def : '')
    if (t === 'select') return `<label>${l}<select id="f_${k}">${o.opts.map(x => { const [ov, ol] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(ov)}" ${String(v) === String(ov) ? 'selected' : ''}>${esc(ol)}</option>` }).join('')}</select></label>`
    return `<label>${l}<input id="f_${k}" type="${t}" value="${esc(v)}" ${t === 'number' ? 'inputmode="decimal" min="0" step="any"' : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.max ? `maxlength="${o.max}"` : ''}></label>`
  }
  sheet(`<button class="modal-close" data-act="close">×</button><span class="eyebrow">${eyebrow}</span><h2>${title}</h2>${fields.map(f).join('')}<div class="err" id="fe"></div>
  <button class="submit-button" id="fs">${saveLabel}</button>${onDelete ? '<button class="del-button" id="fd">DELETE</button>' : ''}`)
  $('#fs').onclick = () => {
    const o = {}; fields.forEach(([k, , t]) => { const el = $('#f_' + k); o[k] = t === 'number' ? (el.value === '' ? NaN : parseFloat(el.value)) : el.value.trim() })
    const e = onSave(o); if (e) { $('#fe').textContent = e; return }
    closeM(); save(); render()
  }
  if (onDelete) $('#fd').onclick = () => { if (confirm('Delete this record?')) { onDelete(); closeM(); save(); render(); toast('Deleted') } }
}
const need = (o, rules) => { for (const [k, test, msg] of rules) if (!test(o[k])) return msg; return '' }
const pos = v => v > 0, nn = v => v >= 0 || isNaN(v), txt = v => !!v, dt = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '')

/* ---------- transaction form ---------- */
function txForm(id, type = 'expense', pre) {
  const old = id ? S.tx.find(x => x.id === id) : null
  const t = old ? { ...old } : { type, amount: '', cat: '', date: nowL(), note: '', mode: '', rep: '', ...(pre || {}) }
  const keep = () => { if ($('#fa')) { t.amount = $('#fa').value; t.cat = $('#fc').value; t.date = $('#fdt').value; t.note = $('#fn').value; t.mode = $('#fm').value; if ($('#fr')) t.rep = $('#fr').value } }
  const draw = () => {
    sheet(`<button class="modal-close" data-act="close">×</button><span class="eyebrow">${old ? 'EDIT TRANSACTION' : 'NUVORA MONEY MANAGER'}</span><h2>${old ? 'Edit' : 'Add'} ${t.type === 'income' ? 'Income' : 'Expense'}</h2>
    ${old ? '' : `<div class="quick-bar in-sheet"><input id="fq" placeholder='Quick fill: "500 petrol"'>${SR ? `<button class="qb-mic" data-act="voice" data-target="fq">${icon('mic')}</button>` : ''}<button class="qb-go" id="fqb">${icon('check')}</button></div>`}
    <div class="seg"><button class="${t.type === 'expense' ? 'on' : ''}" data-ty="expense">Expense</button><button class="${t.type === 'income' ? 'on' : ''}" data-ty="income">Income</button></div>
    <label>AMOUNT (INR)<input id="fa" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(t.amount)}" placeholder="0"></label>
    <label>CATEGORY<div class="catrow"><select id="fc">${cats(t.type).map(c => `<option ${c === t.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><button class="mini" id="addc" type="button">+ NEW</button></div></label>
    <label>DATE & TIME<input id="fdt" type="datetime-local" value="${esc(t.date)}"></label>
    <label>NOTE<input id="fn" maxlength="120" value="${esc(t.note)}" placeholder="${t.type === 'income' ? 'e.g. November salary' : 'e.g. Lunch with team'}"></label>
<label>PAID VIA<select id="fm">${['', 'Cash', 'UPI', 'Card', 'Bank'].map(m => `<option value="${m}" ${m === (t.mode || '') ? 'selected' : ''}>${m || 'Not set'}</option>`).join('')}</select></label>
    ${old ? '' : `<label>REPEAT<select id="fr">${[['', 'Does not repeat'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']].map(([v, l]) => `<option value="${v}" ${v === (t.rep || '') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`}
    <div class="err" id="fe"></div><button class="submit-button" id="fs">${old ? 'SAVE CHANGES' : 'SAVE TRANSACTION'}</button>${old ? '<button class="del-button" id="fdel">DELETE</button>' : ''}`)
    document.querySelectorAll('[data-ty]').forEach(b => b.onclick = () => { keep(); t.type = b.dataset.ty; t.cat = ''; draw() })
    if (!old) $('#fqb').onclick = () => { const p = parseEntry($('#fq').value); if (!p) { $('#fe').textContent = 'Could not find an amount. Try "250 food".'; return } keep(); Object.assign(t, p); draw(); toast('Filled — check and tap Save') }
    $('#addc').onclick = () => { keep(); const n = (prompt('New category name') || '').trim().slice(0, 24); if (!n) return; const ex = cats(t.type).find(c => c.toLowerCase() === n.toLowerCase()); if (ex) t.cat = ex; else { (S.cats[t.type] = S.cats[t.type] || []).push(n); t.cat = n; save() } draw() }
    if (old) $('#fdel').onclick = () => { if (confirm('Delete this transaction?')) { S.tx = S.tx.filter(x => x.id !== id); save(); closeM(); render(); toast('Deleted') } }
    $('#fs').onclick = () => {
      keep(); const a = parseFloat(t.amount); let e = ''
      if (!(a > 0)) e = 'Enter an amount greater than 0.'; else if (a > 1e9) e = 'Amount is too large.'; else if (!t.cat) e = 'Select a category.'; else if (!t.date || isNaN(pdate(t.date))) e = 'Select a valid date and time.'
      if (e) { $('#fe').textContent = e; return }
      const rec = { id: old ? old.id : uid(), type: t.type, amount: r2(a), cat: t.cat, date: t.date, note: (t.note || '').trim(), mode: t.mode || '' }
      if (old) S.tx = S.tx.map(x => x.id === id ? rec : x); else S.tx.push(rec)
      if (!old && t.rep) S.rec.push({ id: uid(), type: rec.type, amount: rec.amount, cat: rec.cat, note: rec.note, mode: rec.mode, freq: t.rep, a: rec.date.slice(0, 10), k: 1, on: true })
      save(); closeM(); render(); toast(old ? 'Changes saved' : (t.type === 'income' ? 'Income added' : 'Expense added'))
    }
  }
  draw()
}
const addTx = (type, amount, cat, note) => S.tx.push({ id: uid(), type, amount: r2(amount), cat, date: nowL(), note })

/* ---------- payment forms ---------- */
function emiForm(id) {
  const e = id ? S.emi.find(x => x.id === id) : null
  form({ eyebrow: 'EMI MANAGER', title: e ? 'Edit EMI' : 'Add EMI', val: e || {}, onDelete: e && (() => { S.emi = S.emi.filter(x => x.id !== id) }),
    fields: [['name', 'LOAN NAME', 'text', { ph: 'e.g. Bike loan', max: 40 }], ['bank', 'BANK OR COMPANY', 'text', { ph: 'e.g. HDFC Bank', max: 40 }], ['total', 'TOTAL LOAN AMOUNT (OPTIONAL)', 'number'], ['amt', 'MONTHLY EMI (INR)', 'number'], ['rate', 'INTEREST RATE % P.A. (OPTIONAL)', 'number'], ['start', 'LOAN START DATE', 'date'], ['end', 'LOAN END DATE', 'date'], ['next', 'NEXT PAYMENT DATE', 'date', { def: today() }], ['left', 'REMAINING INSTALLMENTS', 'number']],
    onSave: o => {
      const err = need(o, [['name', txt, 'Enter the loan name.'], ['amt', pos, 'Enter a valid EMI amount.'], ['next', dt, 'Select the next payment date.']]); if (err) return err
      if (!(o.left >= 1) && dt(o.end)) o.left = Math.max(1, Math.round((pdate(o.end) - pdate(o.next)) / (30.44 * 864e5)) + 1)
      if (!(o.left >= 1)) return 'Enter remaining installments (or a loan end date).'
      const rec = { ...(e || { id: uid(), hist: [] }), ...o, left: Math.round(o.left), total: o.total || 0, rate: o.rate || 0 }
      if (e) S.emi = S.emi.map(x => x.id === id ? rec : x); else S.emi.push(rec); toast(e ? 'EMI updated' : 'EMI added')
    }
  })
}
function billForm(id) {
  const b = id ? S.bills.find(x => x.id === id) : null
  form({ eyebrow: 'BILL REMINDER', title: b ? 'Edit Bill' : 'Add Bill', val: b || {}, onDelete: b && (() => { S.bills = S.bills.filter(x => x.id !== id) }),
    fields: [['name', 'BILL NAME', 'text', { ph: 'e.g. Jio recharge', max: 40 }], ['cat', 'TYPE', 'select', { opts: ['Electricity', 'Mobile Recharge', 'Internet', 'Water Bill', 'Rent', 'Insurance', 'Loan EMI', 'Credit Card Bill', 'Gas', 'Subscription', 'Other'] }], ['amt', 'AMOUNT (INR)', 'number'], ['due', 'DUE DATE', 'date', { def: today() }], ['freq', 'REPEATS', 'select', { opts: [['monthly', 'Every month'], ['quarterly', 'Every 3 months'], ['yearly', 'Every year'], ['once', 'One time only']], def: 'monthly' }]],
    onSave: o => { const err = need(o, [['name', txt, 'Enter the bill name.'], ['amt', pos, 'Enter a valid amount.'], ['due', dt, 'Select the due date.']]); if (err) return err
      const rec = { ...(b || { id: uid(), log: [] }), ...o, done: false }; if (b) S.bills = S.bills.map(x => x.id === id ? rec : x); else S.bills.push(rec); toast(b ? 'Bill updated' : 'Bill added') }
  })
}
function creditForm(id) {
  const c = id ? S.credit.find(x => x.id === id) : null
  const presets = ['Flipkart Pay Later', 'Amazon Pay Later', 'Simpl', 'LazyPay', 'Paytm Postpaid', 'Credit Card', 'Other']
  form({ eyebrow: 'CREDIT & PAY LATER', title: c ? 'Edit Account' : 'Add Account', val: c ? { ...c, preset: presets.includes(c.name) ? c.name : 'Other' } : { preset: 'Flipkart Pay Later' }, onDelete: c && (() => { S.credit = S.credit.filter(x => x.id !== id) }),
    fields: [['preset', 'SERVICE', 'select', { opts: presets }], ['custom', 'NAME (IF OTHER / CARD NAME)', 'text', { ph: 'e.g. SBI Card', max: 40 }], ['limit', 'CREDIT LIMIT (INR)', 'number'], ['out', 'OUTSTANDING AMOUNT (INR)', 'number', { def: 0 }], ['due', 'NEXT DUE DATE', 'date']],
    onSave: o => {
      const name = (o.preset === 'Other' || o.preset === 'Credit Card') && o.custom ? o.custom : o.preset
      if (!(o.out >= 0)) o.out = 0; if (!(o.limit >= 0)) o.limit = 0
      if (o.limit && o.out > o.limit * 1.5) return 'Outstanding looks much higher than the limit. Please check.'
      const rec = { ...(c || { id: uid(), hist: [] }), name, limit: o.limit, out: r2(o.out), due: o.due }
      if (c) S.credit = S.credit.map(x => x.id === id ? rec : x); else S.credit.push(rec); toast(c ? 'Account updated' : 'Account added')
    }
  })
}
function debtForm(id) {
  const d = id ? S.debts.find(x => x.id === id) : null, kind = d ? d.kind : DEBT
  form({ eyebrow: 'UDHAR MANAGER', title: d ? 'Edit Record' : kind === 'lent' ? 'Money Lent' : 'Money Borrowed', val: d || { kind }, onDelete: d && (() => { S.debts = S.debts.filter(x => x.id !== id) }),
    fields: [['kind', 'TYPE', 'select', { opts: [['lent', 'I gave money (lent)'], ['borrowed', 'I took money (borrowed)']] }], ['person', 'PERSON\'S NAME', 'text', { max: 40 }], ['phone', 'MOBILE NUMBER (OPTIONAL)', 'tel', { max: 15 }], ['amount', 'AMOUNT (INR)', 'number'], ['date', 'DATE', 'date', { def: today() }], ['due', 'EXPECTED REPAYMENT DATE (OPTIONAL)', 'date'], ['note', 'NOTE (OPTIONAL)', 'text', { max: 80 }]],
    onSave: o => { const err = need(o, [['person', txt, 'Enter the person\'s name.'], ['amount', pos, 'Enter a valid amount.'], ['date', dt, 'Select the date.']]); if (err) return err
      if (o.phone && !/^[+\d][\d\s-]{6,14}$/.test(o.phone)) return 'Enter a valid mobile number or leave it empty.'
      const rec = { ...(d || { id: uid(), paid: [], closed: false }), ...o, amount: r2(o.amount) }
      if (d && pending(rec) <= 0) rec.closed = true
      if (d) S.debts = S.debts.map(x => x.id === id ? rec : x); else { S.debts.push(rec); DEBT = o.kind } toast('Saved') }
  })
}
function histSheet(title, rows) {
  sheet(`<button class="modal-close" data-act="close">×</button><span class="eyebrow">PAYMENT HISTORY</span><h2>${esc(title)}</h2>${rows.length ? `<div class="transaction-list">${rows.map(r => `<div class="transaction"><div class="transaction-info"><strong>${esc(r.t)}</strong><span>${dlong(r.d)}</span></div><strong class="amount ${r.pos ? 'positive' : ''}">${fmt(r.a)}</strong></div>`).join('')}</div>` : empty('No payments recorded yet.')}<button class="submit-button" data-act="close">CLOSE</button>`)
}
function amountPrompt(title, sub, def, cb) {
  form({ eyebrow: sub, title, fields: [['amt', 'AMOUNT (INR)', 'number', { def }], ['date', 'DATE', 'date', { def: today() }], ['rec', 'ALSO ADD TO TRANSACTIONS', 'select', { opts: [['yes', 'Yes'], ['no', 'No']] }]], onSave: o => { if (!(o.amt > 0)) return 'Enter a valid amount.'; if (!dt(o.date)) return 'Select a date.'; return cb(r2(o.amt), o.date, o.rec === 'yes') } })
}

/* =========================================================
   App lock
   ========================================================= */
let locked = false, hiddenAt = 0
function lockScreen() {
  if (!S.settings.pin) return
  locked = true; let pin = ''
  const el = $('#lock')
  const bioUnlock = async () => { try { const r = await Native.biometricAuth({ title: 'Unlock NUVORA' }); if (r && r.ok) { locked = false; el.innerHTML = ''; render() } } catch (e) {} }
  const draw = (msg = '') => {
    el.innerHTML = `<div class="lock"><div class="brand-mark lg im"><img src="/logo-mark.png" alt=""></div><h2>NUVORA is locked</h2><p class="${msg ? 'bad' : ''}">${msg || 'Enter your PIN'}</p><div class="dots">${[...Array(Math.max(4, pin.length))].map((_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => `<button data-k="${k}" ${k === '' ? 'disabled' : ''}>${k}</button>`).join('')}</div>${BIO && S.settings.bio ? '<button class="link" id="lk-bio">Use fingerprint</button>' : ''}<button class="link" id="lk-ok">Unlock</button></div>`
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => { const k = b.dataset.k; if (k === '⌫') pin = pin.slice(0, -1); else if (pin.length < 6) pin += k; draw(); if (pin.length >= 4) tryPin(false) })
    $('#lk-ok').onclick = () => tryPin(true)
    const bb = $('#lk-bio'); if (bb) bb.onclick = bioUnlock
  }
  const tryPin = async manual => { if (await sha256(pin) === S.settings.pin) { locked = false; el.innerHTML = ''; render() } else if (manual || pin.length === 6) { pin = ''; draw('Wrong PIN. Try again.') } }
  draw()
  if (BIO && S.settings.bio) bioUnlock()
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (S.settings.pin && !locked && Date.now() - hiddenAt > 60000) lockScreen() })
function setPin() {
  form({ eyebrow: 'SECURITY', title: S.settings.pin ? 'Change PIN' : 'Set App Lock PIN', saveLabel: 'SAVE PIN',
    fields: [...(S.settings.pin ? [['old', 'CURRENT PIN', 'password']] : []), ['p1', 'NEW PIN (4–6 DIGITS)', 'password'], ['p2', 'CONFIRM NEW PIN', 'password']],
    onSave: () => 'checking'
  })
  $('#fs').onclick = async () => {
    const g = k => ($('#f_' + k) || {}).value || ''
    if (S.settings.pin && await sha256(g('old')) !== S.settings.pin) { $('#fe').textContent = 'Current PIN is wrong.'; return }
    if (!/^\d{4,6}$/.test(g('p1'))) { $('#fe').textContent = 'PIN must be 4 to 6 digits.'; return }
    if (g('p1') !== g('p2')) { $('#fe').textContent = 'PINs do not match.'; return }
    S.settings.pin = await sha256(g('p1')); save(); closeM(); render(); toast('App lock is on')
  }
  document.querySelectorAll('.modal-box input[type=password]').forEach(i => { i.inputMode = 'numeric'; i.maxLength = 6 })
}

/* =========================================================
   Backup, restore, import, export
   ========================================================= */
const stamp = () => today().replace(/-/g, '')
async function doBackup(pass) {
  const raw = JSON.stringify({ app: 'NUVORA', exported: new Date().toISOString(), data: S })
  const out = pass ? await encrypt(raw, pass) : raw
  S.settings.lastBackup = today(); save()
  await saveFile(`nuvora-backup-${stamp()}${pass ? '-encrypted' : ''}.json`, out, 'application/json')
  render(); toast('Backup ready — choose where to save it')
}
async function doRestore(text) {
  let o; try { o = JSON.parse(text) } catch (e) { toast('This is not a valid NUVORA backup file'); return }
  if (o.nuvora === 'encrypted-backup') {
    const pass = prompt('This backup is encrypted. Enter its password:'); if (!pass) return
    try { o = JSON.parse(await decrypt(o, pass)) } catch (e) { toast('Wrong password or damaged file'); return }
  }
  const d = o.data || o
  if (!d || !Array.isArray(d.tx)) { toast('This is not a valid NUVORA backup file'); return }
  if (!confirm(`Restore backup with ${d.tx.length} transactions? This replaces the data currently on this phone.`)) return
  const keepPin = S.settings.pin; S = migrate(d); if (!S.settings.pin) S.settings.pin = keepPin
  save(); render(); toast('Backup restored')
}
function importStatement(text) {
  const rows = parseCSV(text); if (rows.length < 2) { toast('No rows found in this file'); return }
  let hi = rows.findIndex(r => r.some(c => /date/i.test(c))); if (hi < 0) hi = 0
  const h = rows[hi].map(c => c.toLowerCase()), col = re => h.findIndex(c => re.test(c))
  const cD = col(/date/), cDesc = col(/narration|description|remark|particular|details|note|name|merchant|to\/from/), cDr = col(/debit|withdraw|dr\b|paid/), cCr = col(/credit|deposit|cr\b|received/), cAmt = col(/^amount|amount|amt/), cType = col(/type|dr\/cr|cr\/dr/)
  if (cD < 0 || (cDr < 0 && cCr < 0 && cAmt < 0)) { toast('Could not find Date and Amount columns in this CSV'); return }
  const toDate = s => { s = (s || '').trim(); let m
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
    if ((m = s.match(/^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{2,4})/))) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
    const d = new Date(s); return isNaN(d) ? '' : ymd(d) }
  const num = s => parseFloat(String(s || '').replace(/[^\d.-]/g, '')) || 0
  const seen = new Set(S.tx.map(t => t.date.slice(0, 10) + '|' + t.amount + '|' + t.type)), add = []
  rows.slice(hi + 1).forEach(r => {
    const d = toDate(r[cD]); if (!d) return
    let type, amt
    if (cDr >= 0 || cCr >= 0) { const dr = num(r[cDr]), cr = num(r[cCr]); if (dr > 0) { type = 'expense'; amt = dr } else if (cr > 0) { type = 'income'; amt = cr } }
    if (!type && cAmt >= 0) { const v = num(r[cAmt]), ty = cType >= 0 ? (r[cType] || '').toLowerCase() : ''; if (!v) return; type = /cr|credit|received/.test(ty) ? 'income' : /dr|debit|paid|sent/.test(ty) ? 'expense' : v < 0 ? 'expense' : 'income'; amt = Math.abs(v) }
    if (!type || !(amt > 0)) return
    const desc = (cDesc >= 0 ? r[cDesc] : '').slice(0, 120), p = parseEntry(desc + ' 1'), cat = type === 'income' ? (p && p.type === 'income' ? p.cat : 'Other') : (p && p.type === 'expense' ? p.cat : 'Other')
    const key = d + '|' + r2(amt) + '|' + type; if (seen.has(key)) return; seen.add(key)
    add.push({ id: uid(), type, amount: r2(amt), cat, date: d + 'T12:00', note: desc })
  })
  if (!add.length) { toast('No new transactions found (duplicates are skipped)'); return }
  if (!confirm(`Import ${add.length} transactions (${add.filter(t => t.type === 'expense').length} expenses, ${add.filter(t => t.type === 'income').length} income)?`)) return
  S.tx.push(...add); save(); render(); toast(add.length + ' transactions imported')
}
function txCSV(list = S.tx) {
  const rows = [['Date', 'Time', 'Type', 'Category', 'Amount (INR)', 'Note', 'Paid via'], ...[...list].sort((a, b) => a.date.localeCompare(b.date)).map(t => [t.date.slice(0, 10), t.date.slice(11, 16), t.type, t.cat, t.amount, t.note || '', t.mode || ''])]
  return rows.map(r => r.map(csvCell).join(',')).join('\n')
}
function reportLines() {
  const a = S.tx.filter(t => inPeriod(t, AN)), inc = sum(a, 'income'), exp = sum(a, 'expense'), L = []
  const pl = { week: 'This week', month: 'This month', year: 'This year', all: 'All time' }[AN]
  L.push('# Summary — ' + pl, `Generated: ${dlong(today())}${S.profile.name ? '   For: ' + S.profile.name : ''}`, `Income: ${fmt(inc)}`, `Expenses: ${fmt(exp)}`, `Saved: ${fmt(inc - exp)}${inc ? ' (' + Math.round((inc - exp) / inc * 100) + '%)' : ''}`, `Transactions: ${a.length}`, '')
  L.push('# Expenses by category'); byCat(a).forEach(([c, v]) => L.push(`${c.padEnd(22, ' ')} ${fmt(v)}   ${Math.round(v / exp * 100)}%`)); L.push('')
  if (S.emi.length) { L.push('# EMI summary'); S.emi.forEach(e => L.push(`${e.name}: ${fmt(e.amt)}/month, ${e.left} left, ${fmt(e.amt * e.left)} remaining`)); L.push('') }
  L.push('# Transactions'); [...a].sort((x, y) => y.date.localeCompare(x.date)).forEach(t => L.push(`${t.date.slice(0, 10)}  ${(t.type === 'income' ? '+' : '-') + fmt(t.amount)}  ${t.cat}${t.note ? ' - ' + t.note.slice(0, 50) : ''}`))
  return L
}

/* =========================================================
   Voice input (only shown where the WebView supports it)
   ========================================================= */
function voice(target) {
  if (!SR) return
  const r = new SR(); r.lang = S.settings.voice || 'en-IN'; r.interimResults = false; r.maxAlternatives = 1
  const inp = $('#' + target); toast('Listening...')
  r.onresult = e => { const t = e.results[0][0].transcript; if (inp) inp.value = t; if (target === 'qe') quickAdd(); else if (target === 'aq') ask(); else if (target === 'fq') $('#fqb').click() }
  r.onerror = () => toast('Could not hear you. Please try again or type.')
  try { r.start() } catch (e) { toast('Voice input is not available') }
}
function quickAdd() {
  const v = ($('#qe') || {}).value || '', p = parseEntry(v)
  if (!p) { toast('Include an amount, e.g. "spent 250 on food"'); return }
  txForm(null, p.type, p)   // always confirm before saving
}
function ask(q) {
  const inp = $('#aq'); q = q || (inp && inp.value.trim()); if (!q) return
  chat.push({ me: 1, t: q }, { me: 0, t: answer(q) }); if (chat.length > 40) chat = chat.slice(-40); render()
}

/* =========================================================
   Updates (GitHub releases)
   ========================================================= */
async function checkUpdate(manual) {
  if (!Capacitor.isNativePlatform()) { if (manual) toast('Updates work in the installed app'); return }
  try {
    try { const v = await Native.version(); if (v && v.code > 0) BUILD = v.code } catch (e) {}
    const r = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest'); if (!r.ok) throw 0
    const j = await r.json(), n = parseInt(String(j.tag_name).replace(/\D/g, ''), 10), a = (j.assets || []).find(x => x.name === 'nuvora.apk')
    if (n > BUILD && a) updSheet(n, j.body || 'Improvements and fixes.', a.browser_download_url); else if (manual) toast('You are on the latest version')
  } catch (e) { if (manual) toast('Could not check for updates right now') }
}
function updSheet(n, notes, url) {
  sheet(`<button class="modal-close" data-act="close">×</button><span class="eyebrow">UPDATE CENTER</span><h2>New version detected</h2><div class="kv"><span>Installed</span><span>Build ${BUILD}</span></div><div class="kv"><span>Latest</span><span>Build ${n}</span></div><h4>What's new</h4><div class="tip">${esc(notes)}</div><p class="fine">Android will ask you to confirm the installation.</p><button class="submit-button" id="uu">INSTALL NOW</button><button class="text-button center" data-act="close">LATER</button>`)
  $('#uu').onclick = () => startUpd(url)
}
async function startUpd(url) {
  const c = await Native.canInstall()
  if (!c.value) { toast('Allow "Install unknown apps" for NUVORA, then tap Update again'); await Native.openSettings(); return }
  sheet(`<span class="eyebrow">UPDATE CENTER</span><h2>Downloading update</h2>${prog(0, 100)}<p id="ut">Starting...</p><button class="del-button" id="uc">CANCEL</button>`)
  $('#uc').onclick = async () => { await Native.cancel(); closeM() }
  const h = await Native.addListener('progress', e => { const p = document.querySelector('.modal .prog i'); if (p) { p.style.width = e.percent + '%'; $('#ut').textContent = 'Downloading ' + e.percent + '%' } })
  try { await Native.download({ url }); h.remove(); const t = $('#ut'); if (t) t.textContent = 'Download complete. Opening installer...'; await Native.install() }
  catch (e) { h.remove(); closeM(); if (String(e && e.message || e) !== 'cancelled') toast('Update failed. Please try again.') }
}

/* =========================================================
   Static texts
   ========================================================= */
const TEXT = {
  privacy: ['Privacy Policy', 'NUVORA stores all your financial data only on this phone, inside the app\'s private storage. Nothing is uploaded to any server.\n\nNUVORA never asks for or stores UPI PINs, banking passwords, card numbers or OTPs, and it does not read data from other apps.\n\nBackups are files you create and control. Encrypted backups use AES-256 with your password; if you forget the password the backup cannot be opened.\n\nThe app connects to the internet only to check for app updates.\n\nYou can export or permanently delete all your data at any time from Settings.'],
  terms: ['Terms & Conditions', 'NUVORA is a personal money-tracking tool. Figures, insights and suggestions are calculated from the data you enter and are for information only — they are not financial, tax or legal advice.\n\nCredit, Pay Later and payment-app entries are tracked manually. NUVORA is not affiliated with or connected to Flipkart, Amazon, Simpl, LazyPay, Google Pay, PhonePe, Paytm, BHIM or any bank.\n\nYou are responsible for keeping backups of your data. The app is provided as is, without warranty.'],
  about: ['About NUVORA', `NUVORA — Your Money. Your Control.\n\nVersion ${VER} (build ${BUILD})\nCreated by Tarun\n\nTrack expenses and income, plan budgets, manage EMIs, bills, credit and udhar, see clear reports, and get on-device insights — all private, all on your phone.`]
}
const textSheet = k => sheet(`<button class="modal-close" data-act="close">×</button><span class="eyebrow">NUVORA</span><h2>${TEXT[k][0]}</h2><div class="prose">${esc(TEXT[k][1]).replace(/\n/g, '<br>')}</div><button class="submit-button" data-act="close">CLOSE</button>`)

/* =========================================================
   Events
   ========================================================= */

/* ---------- recurring entries (salary, SIP, rent...) ---------- */
const nth = (a, f, k) => { if (f === 'weekly') { const x = pdate(a); x.setDate(x.getDate() + 7 * k); return ymd(x) } return addMonths(a, (f === 'yearly' ? 12 : 1) * k) }
function runRecurring() {
  let n = 0
  S.rec.forEach(r => { if (!r.on) return; let g = 0
    while (g < 60 && nth(r.a, r.freq, r.k) <= today()) { S.tx.push({ id: uid(), type: r.type, amount: r.amount, cat: r.cat, date: nth(r.a, r.freq, r.k) + 'T09:00', note: r.note || '', mode: r.mode || '' }); r.k++; g++; n++ } })
  if (n) { save(); toast(n + ' recurring ' + (n > 1 ? 'entries' : 'entry') + ' added') }
  return n
}
function scheduleReminders() {
  if (!Capacitor.isNativePlatform()) return
  const N = S.settings.notif, items = [], now = Date.now(), lim = now + 60 * 864e5
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) % 2147483000 + 1 }
  const add = (key, date, label) => {
    if (!date || !/^\d{4}-\d{2}-\d{2}/.test(date)) return
    for (const off of [1, 0]) {
      const dt = pdate(date.slice(0, 10)); dt.setDate(dt.getDate() - off); dt.setHours(9, 0, 0, 0)
      const at = dt.getTime(); if (at <= now || at > lim) continue
      items.push({ id: hash(key + date + off), at, title: 'NUVORA reminder', body: label + (off ? ' — due tomorrow.' : ' — due today.') })
    }
  }
  if (S.settings.push !== false) {
    if (N.emi) S.emi.forEach(e => add('e' + e.id, e.next, `${e.name} EMI ${fmt(e.amt)}`))
    if (N.bill) S.bills.filter(b => !b.done).forEach(b => add('b' + b.id, b.due, `${b.name} bill ${fmt(b.amt)}`))
    if (N.credit) S.credit.filter(c => c.out > 0 && c.due).forEach(c => add('c' + c.id, c.due, `${c.name} payment ${fmt(c.out)}`))
    if (N.debt) S.debts.filter(x => !x.closed && x.due).forEach(x => add('d' + x.id, x.due, (x.kind === 'lent' ? `Collect ${fmt(pending(x))} from ` : `Repay ${fmt(pending(x))} to `) + x.person))
  }
  items.sort((a, b) => a.at - b.at)
  Native.scheduleReminders({ json: JSON.stringify(items.slice(0, 60)) }).catch(() => {})
  if (items.length) Native.askNotif().catch(() => {})
}
function recSheet() {
  const F = { weekly: 'Every week', monthly: 'Every month', yearly: 'Every year' }
  sheet(`<button class="modal-close" data-act="close">×</button><span class="eyebrow">AUTOMATIC ENTRIES</span><h2>Recurring</h2>${S.rec.length ? S.rec.map(r => `<div class="set-row"><span class="st">${esc(r.note || r.cat)}<small>${r.type === 'income' ? '+' : '−'}${fmt(r.amount)} · ${F[r.freq]} · ${r.on ? 'next ' + dshort(nth(r.a, r.freq, r.k)) : 'paused'}</small></span><span><button class="mini" data-act="rec-tog" data-id="${r.id}">${r.on ? 'PAUSE' : 'RESUME'}</button> <button class="mini" data-act="rec-del" data-id="${r.id}">DELETE</button></span></div>`).join('') : empty('No recurring entries yet. When you add an expense or income, choose “Repeat”.')}`)
}
const byId = (arr, id) => arr.find(x => x.id === id)
const A = {
  nav: el => go(el.dataset.v),
  close: closeM,
  'modal-bg': (el, e) => { if (e.target === el) closeM() },
  bell: () => {
    const a = alerts(); S.settings.seen = alertSig(a); save(); render()
    sheet(`<button class="modal-close" data-act="close">×</button><span class="eyebrow">NOTIFICATIONS</span><h2>Alerts & reminders</h2>${a.length ? a.map(x => `<button class="tip ${x.bad ? 'bad-tip' : ''}" data-act="alert-go" data-v="${x.go}" data-tab="${x.tab || ''}">${esc(x.t)}</button>`).join('') : empty('You\'re all caught up.')}<button class="text-button center" data-act="nav-set-notif">NOTIFICATION SETTINGS ${icon('arrow')}</button>`)
  },
  'alert-go': el => { closeM(); if (el.dataset.tab) PAY = el.dataset.tab; go(el.dataset.v) },
  'nav-set-notif': () => { closeM(); go('set') },
  bio: async () => {
    if (S.settings.bio) { S.settings.bio = false; save(); render(); toast('Fingerprint unlock off'); return }
    try { const r = await Native.biometricAuth({ title: 'Confirm your fingerprint' }); if (r && r.ok) { S.settings.bio = true; save(); render(); toast('Fingerprint unlock on') } else toast('Fingerprint not confirmed') } catch (e) { toast('Fingerprint is not available') }
  },
  push: el => { S.settings.push = el.checked; save(); scheduleReminders() },
  'rec': recSheet,
  'rec-tog': el => { const r = byId(S.rec, el.dataset.id); if (r) { r.on = !r.on; save(); recSheet() } },
  'rec-del': el => { if (confirm('Delete this recurring entry? Entries already added stay.')) { S.rec = S.rec.filter(x => x.id !== el.dataset.id); save(); recSheet() } },
  'tx-new': el => txForm(null, el.dataset.type),
  'tx-edit': el => txForm(el.dataset.id),
  'tx-csv': () => saveFile(`nuvora-transactions-${stamp()}.csv`, txCSV(V === 'tx' ? filtered() : S.tx), 'text/csv').catch(() => toast('Could not export')),
  tf: el => { T[el.dataset.k] = el.dataset.val; render() },
  quick: quickAdd,
  voice: el => voice(el.dataset.target),
  ask: el => ask(el.dataset.q),
  'pay-tab': el => { if (V !== 'pay') { PAY = el.dataset.tab; go('pay') } else { if (PAY !== el.dataset.tab) pushNav(); PAY = el.dataset.tab; render() } },
  'budget-edit': () => form({ eyebrow: 'SMART BUDGET', title: 'Budgets', val: { m: S.budget.month || '', w: S.budget.week || '' }, fields: [['m', 'MONTHLY BUDGET (INR)', 'number', { ph: 'e.g. 20000' }], ['w', 'WEEKLY BUDGET (INR, OPTIONAL)', 'number', { ph: 'e.g. 5000' }]], onSave: o => { if (!nn(o.m) || !nn(o.w)) return 'Enter valid amounts.'; S.budget.month = o.m || 0; S.budget.week = o.w || 0; toast('Budget saved') } }),
  catbud: el => { const c = el.dataset.c; form({ eyebrow: 'CATEGORY BUDGET', title: c, val: { b: S.budget.cat[c] || '' }, fields: [['b', 'MONTHLY LIMIT (INR) — LEAVE EMPTY TO REMOVE', 'number']], onSave: o => { if (!nn(o.b)) return 'Enter a valid amount.'; if (o.b > 0) S.budget.cat[c] = o.b; else delete S.budget.cat[c]; toast('Saved') } }) },
  'emi-form': el => emiForm(el.dataset.id),
  'emi-paid': el => { const e = byId(S.emi, el.dataset.id); if (!e || !confirm(`Mark ${fmt(e.amt)} ${e.name} EMI as paid? It will be added to your expenses.`)) return
    addTx('expense', e.amt, 'Bills', 'EMI: ' + e.name); (e.hist = e.hist || []).push({ d: today(), a: e.amt }); e.left -= 1
    if (e.left <= 0) { S.emi = S.emi.filter(x => x !== e); toast('Loan completed! 🎉') } else { e.next = addMonths(e.next, 1); toast('Marked as paid') } save(); render() },
  'emi-hist': el => { const e = byId(S.emi, el.dataset.id); histSheet(e.name, [...(e.hist || [])].reverse().map(h => ({ t: 'EMI paid', d: h.d, a: h.a }))) },
  'bill-form': el => billForm(el.dataset.id),
  'bill-paid': el => { const b = byId(S.bills, el.dataset.id); if (!b || !confirm(`Mark ${b.name} (${fmt(b.amt)}) as paid? It will be added to your expenses.`)) return
    addTx('expense', b.amt, 'Bills', b.name); (b.log = b.log || []).push({ d: today(), a: b.amt })
    if (b.freq === 'once') b.done = true; else b.due = addMonths(b.due, { monthly: 1, quarterly: 3, yearly: 12 }[b.freq] || 1)
    save(); render(); toast(b.done ? 'Bill paid' : 'Paid — next due ' + dshort(b.due)) },
  'credit-form': el => creditForm(el.dataset.id),
  'credit-spend': el => { const c = byId(S.credit, el.dataset.id); amountPrompt('Add spend', c.name.toUpperCase(), '', (a, d, rec) => { c.out = r2(c.out + a); (c.hist = c.hist || []).push({ d, a, t: 'spend' }); if (rec) S.tx.push({ id: uid(), type: 'expense', amount: a, cat: 'Shopping', date: d + 'T12:00', note: 'Via ' + c.name }); toast('Spend added') }) },
  'credit-pay': el => { const c = byId(S.credit, el.dataset.id); amountPrompt('Record payment', c.name.toUpperCase(), c.out, (a, d, rec) => { if (a > c.out + 0.01) return 'Payment is more than the outstanding ' + fmt(c.out) + '.'; c.out = r2(Math.max(0, c.out - a)); (c.hist = c.hist || []).push({ d, a, t: 'payment' }); if (rec) S.tx.push({ id: uid(), type: 'expense', amount: a, cat: 'Bills', date: d + 'T12:00', note: c.name + ' payment' }); if (c.out === 0 && c.due) c.due = addMonths(c.due, 1); toast('Payment recorded') }) },
  'credit-hist': el => { const c = byId(S.credit, el.dataset.id); histSheet(c.name, [...(c.hist || [])].reverse().map(h => ({ t: h.t === 'payment' ? 'Payment' : 'Spend', d: h.d, a: h.a, pos: h.t === 'payment' }))) },
  'debt-kind': el => { DEBT = el.dataset.k; render() },
  'debt-form': el => debtForm(el.dataset.id),
  'debt-part': el => { const d = byId(S.debts, el.dataset.id); form({ eyebrow: 'PARTIAL PAYMENT', title: d.person, fields: [['amt', `AMOUNT ${d.kind === 'lent' ? 'RECEIVED' : 'REPAID'} (PENDING ${fmt(pending(d))})`, 'number'], ['date', 'DATE', 'date', { def: today() }]], onSave: o => { if (!(o.amt > 0)) return 'Enter a valid amount.'; if (o.amt > pending(d) + 0.01) return 'More than the pending ' + fmt(pending(d)) + '.'; (d.paid = d.paid || []).push({ d: o.date || today(), amt: r2(o.amt) }); if (pending(d) <= 0) d.closed = true; toast(d.closed ? 'Fully settled' : 'Payment recorded') } }) },
  'debt-settle': el => { const d = byId(S.debts, el.dataset.id); if (!confirm(`Mark ${d.person} as fully settled (${fmt(pending(d))})?`)) return; const p = pending(d); if (p > 0) (d.paid = d.paid || []).push({ d: today(), amt: p }); d.closed = true; save(); render(); toast('Settled') },
  'debt-done': el => { SHOWDONE = el.checked; render() },
  an: el => { AN = el.dataset.k; render() },
  'rep-csv': () => saveFile(`nuvora-report-${AN}-${stamp()}.csv`, txCSV(S.tx.filter(t => inPeriod(t, AN))), 'text/csv').catch(() => toast('Could not export')),
  'rep-pdf': () => saveFile(`nuvora-report-${AN}-${stamp()}.pdf`, makePDF('NUVORA Financial Report', reportLines()), 'application/pdf').catch(() => toast('Could not export')),
  notif: el => { S.settings.notif[el.dataset.k] = el.checked; save() },
  theme: el => { S.settings.theme = el.checked ? 'dark' : 'light'; save(); render() },
  pin: setPin,
  'pin-off': async () => { const p = prompt('Enter your current PIN to turn off app lock'); if (p === null) return; if (await sha256(p) !== S.settings.pin) { toast('Wrong PIN'); return } S.settings.pin = ''; S.settings.bio = false; save(); render(); toast('App lock turned off') },
  backup: () => doBackup('').catch(() => toast('Backup failed')),
  'backup-enc': () => form({ eyebrow: 'ENCRYPTED BACKUP', title: 'Choose a password', fields: [['p1', 'PASSWORD (MIN 6 CHARACTERS)', 'password'], ['p2', 'CONFIRM PASSWORD', 'password']], saveLabel: 'CREATE BACKUP', onSave: o => { if (o.p1.length < 6) return 'Use at least 6 characters.'; if (o.p1 !== o.p2) return 'Passwords do not match.'; setTimeout(() => doBackup(o.p1).catch(() => toast('Backup failed')), 50) } }),
  restore: () => $('#rf').click(),
  import: () => $('#cf').click(),
  wipe: () => { if (!confirm('Delete ALL NUVORA data from this phone? This cannot be undone.')) return; if (prompt('Type DELETE to confirm') !== 'DELETE') { toast('Cancelled'); return } S = fresh(); chat = []; save(); go('home'); toast('All data deleted') },
  upd: () => checkUpdate(true),
  privacy: () => textSheet('privacy'), terms: () => textSheet('terms'), about: () => textSheet('about')
}
document.addEventListener('click', e => {
  if (locked) return
  const el = e.target.closest('[data-act]'); if (!el) return
  const f = A[el.dataset.act]; if (!f) return
  if (el.type === 'checkbox') { f(el, e); return }
  f(el, e)
})
document.addEventListener('input', e => {
  if (e.target.id === 'q') { T.q = e.target.value; list() }
  if (e.target.id === 'dq') { DQ = e.target.value; const q = DQ.toLowerCase(); $('#dlist').innerHTML = debtList(S.debts.filter(d => d.kind === DEBT && (SHOWDONE || !d.closed) && (!q || (d.person + ' ' + (d.phone || '') + ' ' + (d.note || '')).toLowerCase().includes(q)))) }
})
document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'qe') quickAdd(); if (e.target.id === 'aq') ask() })
document.addEventListener('change', e => {
  const t = e.target
  if (t.id === 'tc') { T.c = t.value; list() }
  if (t.id === 'pn') { S.profile.name = t.value.trim(); save(); toast('Name saved') }
  if (t.id === 'vl') { S.settings.voice = t.value; save() }
  if (t.id === 'ph' && t.files[0]) {
    const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256); S.profile.photo = c.toDataURL('image/jpeg', .8); save(); render(); toast('Photo updated') }; im.src = r.result }; r.readAsDataURL(t.files[0])
  }
  if ((t.id === 'rf' || t.id === 'cf') && t.files[0]) { const r = new FileReader(); r.onload = () => { (t.id === 'rf' ? doRestore : importStatement)(String(r.result)); t.value = '' }; r.readAsText(t.files[0]) }
})

runRecurring()
render()
lockScreen()
if (Capacitor.isNativePlatform()) {
  Native.biometricAvailable().then(r => { BIO = !!(r && r.value); if (locked) lockScreen(); else render() }).catch(() => {})
  setTimeout(scheduleReminders, 4000)
}

/* Android back button: called from MainActivity. Returns true if handled, false -> app minimises */
window.__nuvoraBack = () => {
  try {
    if ($('#lock').innerHTML.trim()) return false
    if ($('#modal').innerHTML.trim()) { closeM(); return true }
    const p = NAVSTK.pop()
    if (p) { V = p.v; PAY = p.pay; render(); window.scrollTo(0, 0); return true }
    if (V !== 'home') { V = 'home'; render(); window.scrollTo(0, 0); return true }
  } catch (e) {}
  return false
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (runRecurring()) render(); scheduleReminders() } })
if (Capacitor.isNativePlatform()) Native.version().then(v => { if (v && v.code > 0) BUILD = v.code }).catch(() => {})
setTimeout(() => checkUpdate(false), 3000)
