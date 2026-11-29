// Shared UI pieces: icons, charts, file export, PDF, encryption.
import { Capacitor, registerPlugin } from '@capacitor/core'
import { esc, fmt } from './store.js'
export const Native = registerPlugin('Updater')

const P = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',
  activity: '<path d="M3 12h4l3-9 4 18 3-9h4"/>',
  chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-4 4"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/>',
  spark: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2z"/><path d="m19 14 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
  arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
  down: '<path d="M17 7 7 17M17 17H7V7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>',
  car: '<path d="M5 17h14M6 17v2M18 17v2M3 13l2-6h14l2 6v4H3z"/><circle cx="7.5" cy="13.5" r=".5"/><circle cx="16.5" cy="13.5" r=".5"/>',
  heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  basket: '<path d="m5 11 4-7M19 11l-4-7M2 11h20M3.5 11l1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.6-7.4"/>',
  film: '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M7 3v18M17 3v18M2 9h5M2 15h5M17 9h5M17 15h5"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'
}
export const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.dots}</svg>`
export const catIcon = c => ({ Food: 'food', Shopping: 'bag', Transportation: 'car', Bills: 'bolt', Entertainment: 'film', Healthcare: 'heart', Education: 'book', Travel: 'plane', Groceries: 'basket', Salary: 'wallet', Business: 'chart', Freelance: 'spark' }[c] || 'dots')

/* ---------- charts (pure SVG, no libraries) ---------- */
export const PALETTE = ['#a3f36b', '#5fd3a4', '#c5a8ff', '#ff9a8e', '#f5c86b', '#6bb8f3', '#f38bc8', '#9fb3a6', '#7be0e0', '#d9e67b']
export function bars(items, opt = {}) {
  // items: [{l, a, b?}] — a = main series, b = optional second series (drawn side by side)
  const H = 120, max = Math.max(1, ...items.flatMap(x => [x.a, x.b || 0])), two = items.some(x => x.b != null)
  return `<div class="bars">${items.map(x => `<div class="bc"><div class="bw">${[['a', x.a], ...(two ? [['b', x.b || 0]] : [])].map(([k, v]) => `<i class="${k}" style="height:${Math.max(v ? 3 : 0, Math.round(v / max * H))}px" title="${fmt(v)}"></i>`).join('')}</div><small>${esc(x.l)}</small></div>`).join('')}</div>${opt.legend ? `<div class="legend">${opt.legend.map((t, i) => `<span><i class="${i ? 'b' : 'a'}"></i>${esc(t)}</span>`).join('')}</div>` : ''}`
}
export function donut(parts) {
  const tot = parts.reduce((s, p) => s + p[1], 0) || 1, R = 15.9155
  let off = 25
  const segs = parts.map(([, v], i) => { const p = v / tot * 100, s = `<circle r="${R}" cx="21" cy="21" fill="none" stroke="${PALETTE[i % PALETTE.length]}" stroke-width="6" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${off}"/>`; off -= p; return s }).join('')
  return `<svg class="donut" viewBox="0 0 42 42"><circle r="${R}" cx="21" cy="21" fill="none" stroke="var(--line)" stroke-width="6"/>${segs}</svg>`
}
export function line(vals, labels) {
  const W = 300, H = 90, mn = Math.min(0, ...vals), mx = Math.max(1, ...vals), sx = W / Math.max(1, vals.length - 1)
  const y = v => H - (v - mn) / (mx - mn || 1) * (H - 10) - 5
  const pts = vals.map((v, i) => `${(i * sx).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  return `<svg class="line" viewBox="-6 0 ${W + 12} ${H + 18}"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)" stroke-dasharray="3 3"/><polyline points="${pts}" fill="none" stroke="var(--g)" stroke-width="2.2" stroke-linejoin="round"/>${vals.map((v, i) => `<circle cx="${i * sx}" cy="${y(v)}" r="3" fill="${v < 0 ? 'var(--r)' : 'var(--g)'}"/><text x="${i * sx}" y="${H + 15}" text-anchor="middle">${esc(labels[i])}</text>`).join('')}</svg>`
}

/* ---------- saving files ---------- */
const b64 = bytes => { let s = ''; const a = new Uint8Array(bytes); for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s) }
export async function saveFile(name, content, mime) {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content
  if (Capacitor.isNativePlatform()) {
    // Native: write to app cache and open Android's share sheet (Save to Files / Drive / WhatsApp ...)
    await Native.shareFile({ name, data: b64(bytes), mime })
    return
  }
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }))
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/* ---------- minimal PDF writer (text report, A4) ---------- */
export function makePDF(title, lines) {
  const clean = s => String(s).replace(/₹/g, 'Rs.').replace(/[^\x20-\x7E]/g, '').replace(/([()\\])/g, '\\$1')
  const per = 46, pages = []
  for (let i = 0; i < Math.max(1, lines.length); i += per) pages.push(lines.slice(i, i + per))
  const objs = []
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>'
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'
  const kids = []
  pages.forEach((pg, pi) => {
    const po = 5 + pi * 2, co = po + 1; kids.push(po + ' 0 R')
    let s = 'BT /F2 18 Tf 50 790 Td (' + clean(title) + ') Tj ET\nBT /F1 9 Tf 50 774 Td (NUVORA - Your Money. Your Control.   Page ' + (pi + 1) + ' of ' + pages.length + ') Tj ET\n'
    pg.forEach((l, i) => { const bold = l.startsWith('# '); s += 'BT /F' + (bold ? 2 : 1) + ' ' + (bold ? 12 : 10) + ' Tf 50 ' + (745 - i * 15.5) + ' Td (' + clean(bold ? l.slice(2) : l) + ') Tj ET\n' })
    objs[po] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + co + ' 0 R >>'
    objs[co] = '<< /Length ' + s.length + ' >>\nstream\n' + s + 'endstream'
  })
  objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>'
  let out = '%PDF-1.4\n'; const xref = []
  for (let i = 1; i < objs.length; i++) { xref[i] = out.length; out += i + ' 0 obj\n' + objs[i] + '\nendobj\n' }
  const xs = out.length
  out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n' + xref.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')
  out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + xs + '\n%%EOF'
  return out
}

/* ---------- crypto: PIN hash + encrypted backups (AES-GCM, PBKDF2) ---------- */
const enc = new TextEncoder(), dec = new TextDecoder()
export async function sha256(s) { const h = await crypto.subtle.digest('SHA-256', enc.encode('nuvora:' + s)); return b64(h) }
async function keyFrom(pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
export async function encrypt(text, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(pass, salt), enc.encode(text))
  return JSON.stringify({ nuvora: 'encrypted-backup', v: 1, salt: b64(salt), iv: b64(iv), data: b64(ct) })
}
export async function decrypt(obj, pass) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(obj.iv) }, await keyFrom(pass, unb64(obj.salt)), unb64(obj.data))
  return dec.decode(pt)
}
