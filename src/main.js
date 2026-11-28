import '@fontsource/sora/400.css';import '@fontsource/sora/700.css';import '@fontsource/sora/800.css'
import './style.css'
import {Capacitor,registerPlugin} from '@capacitor/core'
const Updater=registerPlugin('Updater'),BUILD=Number(import.meta.env.VITE_BUILD||0),REPO='tarunElevation/nuvora'
const KEY='nuvora_v1',VER='1.0.0'
const DE=['Food','Shopping','Transportation','Bills','Entertainment','Healthcare','Education','Travel','Groceries','Other'],DI=['Salary','Business','Freelance','Other']
let S=load(),V='home',P='month',F='all',Q=''
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.tx)){d.cats=d.cats||{};return d}}catch(e){}return{tx:[],cats:{},budget:0,name:'Tarun',photo:''}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Could not save data')}}
const $=s=>document.querySelector(s)
const fmt=n=>'₹'+Math.round(Number(n)).toLocaleString('en-IN')
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const nowL=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)}
const sum=(a,t)=>a.filter(x=>x.type===t).reduce((s,x)=>s+x.amount,0)
const cats=t=>[...(t==='income'?DI:DE),...(S.cats[t]||[])]
const fd=s=>new Date(s).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
const greet=()=>{const h=new Date().getHours();return h<12?'Good morning.':h<17?'Good afternoon.':'Good evening.'}
function toast(m){const t=$('#toast');t.textContent=m;t.className='show';setTimeout(()=>t.className='',1800)}
function inR(t,p){const d=new Date(t.date),n=new Date();if(p==='all')return true
if(p==='day')return d.toDateString()===n.toDateString()
if(p==='week')return d>=new Date(n.getFullYear(),n.getMonth(),n.getDate()-((n.getDay()+6)%7))
return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear()}
const row=t=>`<div class="row" data-edit="${t.id}"><div class="ic ${t.type}">${esc(t.cat[0])}</div><div class="mid"><b>${esc(t.cat)}</b><small>${fd(t.date)}${t.note?' · '+esc(t.note):''}</small></div><b class="${t.type}">${t.type==='income'?'+':'-'}${fmt(t.amount)}</b></div>`
function byCat(a){const m={};a.filter(t=>t.type==='expense').forEach(t=>m[t.cat]=(m[t.cat]||0)+t.amount);return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function home(){const m=S.tx.filter(t=>inR(t,'month')),inc=sum(m,'income'),exp=sum(m,'expense'),bal=sum(S.tx,'income')-sum(S.tx,'expense')
const pct=S.budget?Math.round(exp/S.budget*100):0,cls=pct>=100?'over':pct>=80?'warn':''
const tips=[],top=byCat(m)[0]
if(S.budget&&pct>=100)tips.push('Budget exceeded by '+fmt(exp-S.budget)+'.');else if(S.budget&&pct>=80)tips.push('You have used '+pct+'% of your monthly budget.')
if(top)tips.push('Top spending category this month: '+esc(top[0])+' ('+fmt(top[1])+').')
const n=new Date(),lmd=new Date(n.getFullYear(),n.getMonth()-1,1)
const lm=S.tx.filter(t=>{const d=new Date(t.date);return t.type==='expense'&&d.getMonth()===lmd.getMonth()&&d.getFullYear()===lmd.getFullYear()}).reduce((s,t)=>s+t.amount,0)
if(lm)tips.push('Spending is '+(exp>lm?fmt(exp-lm)+' higher':fmt(lm-exp)+' lower')+' than last month.')
if(!S.tx.length)tips.push('Tap + to add your first transaction.')
return `<div class="top"><img src="/logo.png" class="lg"><div><div class="brand">NUVORA</div><small class="tag">YOUR MONEY. YOUR CONTROL.</small></div></div>
<div class="gr"><div><small>YOUR FINANCIAL OVERVIEW</small><h1>${greet()}</h1><small>Here's what's happening with your money.</small></div><label class="av">${S.photo?`<img src="${S.photo}">`:esc((S.name||'N')[0].toUpperCase())}<input type="file" accept="image/*" id="ph" hidden></label></div>
<div class="hero"><small>Total Balance</small><div class="big">${fmt(bal)}</div><small>Available Balance</small> <b>${fmt(bal)}</b></div>
<div class="grid"><div class="card"><small>Monthly Income</small><b class="income">${fmt(inc)}</b></div><div class="card"><small>Monthly Expenses</small><b class="expense">${fmt(exp)}</b></div>
<div class="card"><small>Monthly Savings</small><b class="${inc-exp>=0?'pos':'expense'}">${fmt(inc-exp)}</b></div>
<div class="card"><small>Budget Used</small><b>${S.budget?pct+'%':'Not set'}</b></div></div>
<h3>Quick Actions</h3><div class="qa"><button data-qa="expense"><b>＋</b>Add Expense</button><button data-qa="income"><b>↙</b>Add Income</button><button data-qa="budget"><b>◔</b>My Budget</button><button data-qa="reports"><b>▥</b>Reports</button></div>
<h3>Monthly Budget</h3><div class="card">${S.budget?`<div class="prog"><i class="${cls}" style="width:${Math.min(100,pct)}%"></i></div><small>${fmt(exp)} of ${fmt(S.budget)} · ${fmt(Math.max(0,S.budget-exp))} left</small>`:'<small>Tap My Budget to set a monthly budget.</small>'}</div>
<h3>Insights</h3>${tips.map(t=>`<div class="tip">${t}</div>`).join('')}
<h3>Recent Transactions</h3>${S.tx.length?[...S.tx].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(row).join(''):'<div class="empty">No transactions yet</div>'}`}
function txv(){const o=(arr,cur,lab,k)=>arr.map(p=>`<button data-${k}="${p}" class="${cur===p?'on':''}">${lab[p]}</button>`).join('')
return `<h2>Transactions</h2><input id="q" class="in" placeholder="Search category or note" value="${esc(Q)}"><div class="seg">${o(['day','week','month','all'],P,{day:'Today',week:'Week',month:'Month',all:'All'},'p')}</div><div class="seg">${o(['all','expense','income'],F,{all:'All',expense:'Expenses',income:'Income'},'f')}</div><div id="list"></div>`}
function list(){const a=S.tx.filter(t=>inR(t,P)&&(F==='all'||t.type===F)&&(!Q||(t.cat+' '+t.note).toLowerCase().includes(Q.toLowerCase()))).sort((x,y)=>y.date.localeCompare(x.date))
$('#list').innerHTML=a.length?`<div class="grid" style="margin:0 0 12px"><div class="card"><small>Income</small><b class="income">${fmt(sum(a,'income'))}</b></div><div class="card"><small>Expenses</small><b class="expense">${fmt(sum(a,'expense'))}</b></div></div>`+a.map(row).join(''):'<div class="empty">No transactions found</div>'}
function an(){const m=S.tx.filter(t=>inR(t,'month')),inc=sum(m,'income'),exp=sum(m,'expense'),cs=byCat(m),mx=Math.max(1,inc,exp)
const w=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);w.push({l:d.toLocaleDateString('en-IN',{weekday:'short'}),v:S.tx.filter(t=>t.type==='expense'&&new Date(t.date).toDateString()===d.toDateString()).reduce((s,t)=>s+t.amount,0)})}
const wm=Math.max(1,...w.map(x=>x.v))
return `<h2>Analytics</h2><h3>Last 7 Days Spending</h3><div class="card"><div class="bars">${w.map(x=>`<div class="bc"><small>${x.v?fmt(x.v):''}</small><i style="height:${Math.round(x.v/wm*80)}%"></i><small>${x.l}</small></div>`).join('')}</div></div>
<h3>Income vs Expense</h3><div class="card"><div class="cat"><div><span>Income</span><b class="income">${fmt(inc)}</b></div><div class="prog"><i style="width:${inc/mx*100}%"></i></div></div><div class="cat"><div><span>Expense</span><b class="expense">${fmt(exp)}</b></div><div class="prog"><i class="over" style="width:${exp/mx*100}%"></i></div></div><small>Savings: ${fmt(inc-exp)}</small></div>
<h3>Category Breakdown</h3><div class="card">${cs.length?cs.map(([c,v])=>`<div class="cat"><div><span>${esc(c)}</span><span>${fmt(v)} · ${Math.round(v/exp*100)}%</span></div><div class="prog"><i style="width:${v/exp*100}%"></i></div></div>`).join(''):'<div class="empty">No expenses this month</div>'}</div>`}
function setv(){return `<h2>Settings</h2><label>Your name</label><input id="sn" class="in" value="${esc(S.name)}" maxlength="30"><label>Monthly budget (₹)</label><input id="sb" class="in" type="number" inputmode="decimal" min="0" value="${S.budget||''}" placeholder="e.g. 20000"><label>Currency</label><input class="in" value="INR (₹)" disabled>
<h3>About</h3><div class="card"><b>NUVORA</b><small>Your Money. Your Control.<br>Version ${VER} (build ${BUILD}) · Created by Tarun<br>Your data is stored only on this device.</small></div><button class="ghost" style="width:100%;margin-top:10px" data-upd="1">Check for updates</button><button class="btn-d" data-clear="1">Delete all data</button>`}
const views={home,tx:txv,an,set:setv}
function render(){$('#view').innerHTML=views[V]();if(V==='tx')list();document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===V))}
function openM(id,type){const old=id?S.tx.find(x=>x.id===id):null;const t=old?{...old}:{type:type||'expense',amount:'',cat:'',date:nowL(),note:''}
const m=$('#modal'),keep=()=>{if($('#fa')){t.amount=$('#fa').value;t.cat=$('#fc').value;t.date=$('#fd').value;t.note=$('#fn').value}}
const draw=()=>{m.innerHTML=`<div class="ov"><div class="sheet"><div class="seg"><button data-ty="expense" class="${t.type==='expense'?'on':''}">Expense</button><button data-ty="income" class="${t.type==='income'?'on':''}">Income</button></div>
<label>Amount (₹)</label><input id="fa" class="in" type="number" inputmode="decimal" min="0" step="0.01" value="${t.amount}"><label>Category</label><div class="catrow"><select id="fc" class="in">${cats(t.type).map(c=>`<option ${c===t.cat?'selected':''}>${esc(c)}</option>`).join('')}</select><button class="ghost" id="addc">+ New</button></div>
<label>Date &amp; time</label><input id="fd" class="in" type="datetime-local" value="${t.date}"><label>Note</label><input id="fn" class="in" maxlength="120" value="${esc(t.note)}"><div class="err" id="fe"></div>
<div class="acts">${old?'<button class="del" id="fdel">Delete</button>':''}<button id="fx">Cancel</button><button class="pri" id="fs">Save</button></div></div></div>`
m.querySelectorAll('[data-ty]').forEach(b=>b.onclick=()=>{keep();t.type=b.dataset.ty;t.cat='';draw()})
$('#addc').onclick=()=>{keep();const n=(prompt('New category name')||'').trim().slice(0,24);if(!n)return;const ex=cats(t.type).find(c=>c.toLowerCase()===n.toLowerCase());if(ex)t.cat=ex;else{(S.cats[t.type]=S.cats[t.type]||[]).push(n);t.cat=n;save()}draw()}
$('#fx').onclick=()=>m.innerHTML=''
if(old)$('#fdel').onclick=()=>{if(confirm('Delete this transaction?')){S.tx=S.tx.filter(x=>x.id!==id);save();m.innerHTML='';render();toast('Deleted')}}
$('#fs').onclick=()=>{keep();const a=parseFloat(t.amount);let e=''
if(!(a>0))e='Enter a valid amount greater than 0.';else if(!t.cat)e='Select a category.';else if(!t.date||isNaN(new Date(t.date)))e='Select a valid date and time.'
if(e){$('#fe').textContent=e;return}
const rec={id:old?old.id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),type:t.type,amount:Math.round(a*100)/100,cat:t.cat,date:t.date,note:t.note.trim()}
if(old)S.tx=S.tx.map(x=>x.id===id?rec:x);else S.tx.push(rec);save();m.innerHTML='';render();toast('Saved')}}
draw()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-v],[data-p],[data-f],[data-edit],[data-add],[data-clear],[data-qa]');if(!b)return
if(b.dataset.v){V=b.dataset.v;render();window.scrollTo(0,0)}
else if(b.dataset.p){P=b.dataset.p;render()}else if(b.dataset.f){F=b.dataset.f;render()}
else if(b.dataset.edit)openM(b.dataset.edit)
else if(b.dataset.add)openM(null,'expense')
else if(b.dataset.qa){const k=b.dataset.qa
if(k==='expense'||k==='income')openM(null,k)
else if(k==='reports'){V='an';render();window.scrollTo(0,0)}
else if(k==='budget'){const v=prompt('Monthly budget (₹)',S.budget||'');if(v===null)return;const n=parseFloat(v);if(!(n>=0)){toast('Enter a valid amount');return}S.budget=n;save();render();toast('Budget saved')}}
else if(b.dataset.clear&&confirm('Delete ALL NUVORA data from this device? This cannot be undone.')){S={tx:[],cats:{},budget:0,name:'Tarun',photo:''};save();render();toast('All data deleted')}})
document.addEventListener('input',e=>{if(e.target.id==='q'){Q=e.target.value;list()}})
document.addEventListener('change',e=>{
if(e.target.id==='sn'){S.name=e.target.value.trim();save();toast('Saved')}
if(e.target.id==='sb'){S.budget=Math.max(0,parseFloat(e.target.value)||0);save();toast('Budget saved')}
if(e.target.id==='ph'&&e.target.files[0]){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),s=Math.min(im.width,im.height);x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,256,256);S.photo=c.toDataURL('image/jpeg',.8);save();render();toast('Photo updated')};im.src=r.result};r.readAsDataURL(e.target.files[0])}})
render()

async function doCheck(manual){
if(!Capacitor.isNativePlatform()){if(manual)toast('Updates work in the installed app');return}
try{const r=await fetch('https://api.github.com/repos/'+REPO+'/releases/latest');if(!r.ok)throw 0;const j=await r.json()
const n=parseInt(String(j.tag_name).replace(/\D/g,''),10),a=(j.assets||[]).find(x=>x.name==='nuvora.apk')
if(n>BUILD&&a)updModal(n,j.body||'Improvements and fixes.',a.browser_download_url);else if(manual)toast('You are on the latest version')}
catch(e){if(manual)toast('Could not check for updates')}}
function updModal(n,notes,url){$('#modal').innerHTML=`<div class="ov"><div class="sheet"><h2>New update detected</h2><small>Build ${BUILD} → ${n}</small><h3>What's new</h3><div class="tip">${esc(notes)}</div><div class="acts"><button id="uc">Cancel</button><button class="pri" id="uu">Update</button></div></div></div>`
$('#uc').onclick=()=>{$('#modal').innerHTML=''};$('#uu').onclick=()=>startUpd(url)}
async function startUpd(url){
const c=await Updater.canInstall()
if(!c.value){toast('Allow "Install unknown apps" for NUVORA, then tap Update again');await Updater.openSettings();return}
$('#modal').innerHTML=`<div class="ov"><div class="sheet"><h2>Updating NUVORA</h2><div class="prog"><i id="up" style="width:0%"></i></div><b id="ut">Starting...</b><div class="acts"><button id="uc2">Cancel</button></div></div></div>`
$('#uc2').onclick=async()=>{await Updater.cancel();$('#modal').innerHTML=''}
const h=await Updater.addListener('progress',e=>{const p=$('#up');if(p){p.style.width=e.percent+'%';$('#ut').textContent='Downloading '+e.percent+'%'}})
try{await Updater.download({url});h.remove();const t=$('#ut');if(t)t.textContent='Download complete. Installing...';await Updater.install()}
catch(e){h.remove();$('#modal').innerHTML='';if(String(e&&e.message||e)!=='cancelled')toast('Update failed. Please try again.')}}
document.addEventListener('click',e=>{if(e.target.closest('[data-upd]'))doCheck(true)})
setTimeout(()=>doCheck(false),2500)
/* ---- NUVORA classic theme + Budget, Payments (EMI), AI Assist ---- */
S.cb=S.cb||{};S.emi=S.emi||[]
const sv=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`
const I={arrow:sv('<path d="M7 17 17 7M7 7h10v10"/>'),pulse:sv('<path d="M3 12h4l3-9 4 18 3-9h4"/>'),wallet:sv('<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/>'),plus:sv('<path d="M12 5v14M5 12h14"/>'),cal:sv('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),chart:sv('<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-4 4"/>'),home:sv('<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>'),spark:sv('<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2z"/>'),bell:sv('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>'),gear:sv('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>')}
$('#nav').innerHTML=[['home','Home',I.home],['tx','Activity',I.pulse],['bud','Budget',I.chart],['pay','Payments',I.wallet],['ai','AI Assist',I.spark]].map(([k,l,i])=>`<button data-v="${k}">${i}<span>${l}</span></button>`).join('')
const fmt2=n=>{const v=Number(n)||0,s=Math.abs(v).toFixed(2).split('.');return (v<0?'-':'')+'₹ '+Number(s[0]).toLocaleString('en-IN')+'<span class="dec">.'+s[1]+'</span>'}
const inLast=t=>{const n=new Date(),l=new Date(n.getFullYear(),n.getMonth()-1,1),d=new Date(t.date);return d.getMonth()===l.getMonth()&&d.getFullYear()===l.getFullYear()}
const chgT=(a,b,good)=>{if(!(b>0))return '<small class="mut">This month</small>';const c=Math.round((a-b)/b*1000)/10;return `<small class="${(c>=0)===good?'pos':'expense'}">${c>=0?'↑':'↓'} ${Math.abs(c)}% vs last month</small>`}
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
const days=s=>Math.ceil((new Date(s+'T00:00')-new Date().setHours(0,0,0,0))/864e5)
const alerts=()=>{const a=[],m=S.tx.filter(t=>inR(t,'month')),exp=sum(m,'expense')
if(S.budget){const p=Math.round(exp/S.budget*100);if(p>=100)a.push('Monthly budget exceeded by '+fmt(exp-S.budget)+'.');else if(p>=80)a.push('You have used '+p+'% of your monthly budget.')}
const cs=Object.fromEntries(byCat(m));Object.entries(S.cb||{}).forEach(([c,b])=>{if(b>0&&cs[c]){const p=Math.round(cs[c]/b*100);if(p>=100)a.push(c+' budget exceeded.');else if(p>=80)a.push(c+' budget is at '+p+'%.')}})
;(S.emi||[]).forEach(e=>{const d=days(e.next);if(d<0)a.push(e.name+' EMI is overdue.');else if(d<=3)a.push(e.name+' EMI due '+(d===0?'today':'in '+d+' day(s)')+'.')})
return a}
views.home=()=>{const m=S.tx.filter(t=>inR(t,'month')),inc=sum(m,'income'),exp=sum(m,'expense'),bal=sum(S.tx,'income')-sum(S.tx,'expense')
const lm=S.tx.filter(inLast),av=S.budget?S.budget-exp:bal,al=alerts()
const emi=[...(S.emi||[])].sort((a,b)=>a.next.localeCompare(b.next)).slice(0,2)
return `<div class="top"><img src="/logo.png" class="lg"><div><div class="brand">NUVORA</div><small class="tag">MONEY MANAGEMENT</small></div><div class="tb"><button class="ib" data-v="set">${I.gear}</button><button class="ib" data-bell="1">${I.bell}${al.length?'<i></i>':''}</button></div></div>
<div class="gr"><div><div class="lbl">Your financial overview</div><h1>${greet()}</h1><small>Here's what's happening with your money.</small></div><label class="av">${S.photo?`<img src="${S.photo}">`:esc((S.name||'N')[0].toUpperCase())}<input type="file" accept="image/*" id="ph" hidden></label></div>
<div class="hero"><div class="hd"><span class="lbl">Total balance</span><b>● OVERVIEW</b></div><div class="big">${fmt2(bal)}</div><div class="ft"><div><span class="lbl">Monthly income</span><b>${fmt(inc)}</b></div><div><span class="lbl">Monthly expenses</span><b>${fmt(exp)}</b></div><button class="go" data-go="an">${I.arrow}</button></div></div>
<div class="tri"><div class="card"><div class="ci">${I.arrow}</div><b class="income">${fmt(inc)}</b><span class="lbl">Income</span>${chgT(inc,sum(lm,'income'),true)}</div>
<div class="card"><div class="ci r">${I.pulse}</div><b class="expense">${fmt(exp)}</b><span class="lbl">Expenses</span>${chgT(exp,sum(lm,'expense'),false)}</div>
<div class="card"><div class="ci p">${I.wallet}</div><b>${fmt(av)}</b><span class="lbl">Available</span><small class="pos">${S.budget?'Remaining budget':'Total balance'}</small></div></div>
<div class="sec"><div class="lbl">Your money</div><h2>Quick Actions</h2></div>
<div class="qa"><button data-qa="expense"><div class="ci">${I.plus}</div>Add Expense</button><button data-qa="income"><div class="ci">${I.wallet}</div>Add Income</button><button data-go="pay"><div class="ci">${I.cal}</div>Manage EMI</button><button data-go="bud"><div class="ci">${I.chart}</div>My Budget</button></div>
${al.length?`<div class="sec"><div class="lbl">Alerts</div></div>${al.map(t=>`<div class="tip">${esc(t)}</div>`).join('')}`:''}
${emi.length?`<div class="sec"><div class="lbl">Upcoming EMI</div></div>${emi.map(e=>`<div class="row" data-go="pay"><div class="ic">${I.cal}</div><div class="mid"><b>${esc(e.name)}</b><small>Due ${e.next}</small></div><b>${fmt(e.amt)}</b></div>`).join('')}`:''}
<div class="sec"><div class="lbl">Your activity</div><h2>Recent Transactions</h2></div>${S.tx.length?[...S.tx].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(row).join(''):'<div class="empty">No transactions yet. Tap Add Expense or Add Income.</div>'}`}
views.bud=()=>{const m=S.tx.filter(t=>inR(t,'month')),exp=sum(m,'expense'),cs=Object.fromEntries(byCat(m)),le=sum(S.tx.filter(inLast),'expense'),pct=S.budget?Math.round(exp/S.budget*100):0,cl=pct>=100?'over':pct>=80?'warn':''
const names=[...DE,...(S.cats.expense||[])]
return `<h2>Budget</h2><div class="card"><div class="lbl">Monthly budget</div><b style="font-size:28px;margin:8px 0">${S.budget?fmt(S.budget):'Not set'}</b>${S.budget?`<div class="prog"><i class="${cl}" style="width:${Math.min(100,pct)}%"></i></div><small>${fmt(exp)} spent · ${fmt(Math.max(0,S.budget-exp))} left · ${pct}%</small>`:''}<small style="display:block;margin-top:6px">Last month spending: ${fmt(le)}</small><button class="ghost" style="width:100%;margin-top:12px" data-sb="1">${S.budget?'Change':'Set'} monthly budget</button></div>
<h3>Category budgets</h3>${names.map(c=>{const b=S.cb[c]||0,s=cs[c]||0,p=b?Math.round(s/b*100):0,k=p>=100?'over':p>=80?'warn':'';return `<div class="card" style="margin-bottom:8px;padding:14px" data-cb="${esc(c)}"><div style="display:flex;justify-content:space-between"><b style="font-size:17px">${esc(c)}</b><small>${b?fmt(s)+' / '+fmt(b):(s?fmt(s)+' · tap to set':'Tap to set')}</small></div>${b?`<div class="prog"><i class="${k}" style="width:${Math.min(100,p)}%"></i></div><small>${p}% used</small>`:''}</div>`}).join('')}`}
views.pay=()=>{const l=[...(S.emi||[])].sort((a,b)=>a.next.localeCompare(b.next)),tot=l.reduce((s,e)=>s+e.amt,0)
return `<h2>EMI Manager</h2><div class="card"><div class="lbl">Total monthly EMI</div><b style="font-size:28px;margin-top:8px">${fmt(tot)}</b></div><button class="ghost" style="width:100%;margin:12px 0" data-ea="1">+ Add EMI</button>
${l.length?l.map(e=>{const d=days(e.next);return `<div class="card emi"><div style="display:flex;justify-content:space-between"><b style="font-size:18px">${esc(e.name)}</b><b>${fmt(e.amt)}</b></div><small>${esc(e.bank||'')}${e.bank?' · ':''}${e.left} installment(s) left</small><small style="display:block" class="${d<0?'expense':d<=3?'':'mut'}">Next: ${e.next} ${d<0?'(overdue)':d===0?'(today)':'(in '+d+' days)'}</small><div class="acts"><button class="del" data-ed="${e.id}">Delete</button><button class="pri" data-ep="${e.id}">Mark as paid</button></div></div>`}).join(''):'<div class="empty">No EMIs added yet</div>'}`}
views.ai=()=>{const m=S.tx.filter(t=>inR(t,'month')),inc=sum(m,'income'),exp=sum(m,'expense'),cs=byCat(m),n=new Date(),dm=new Date(n.getFullYear(),n.getMonth()+1,0).getDate(),pr=n.getDate()?Math.round(exp/n.getDate()*dm):0,t=[]
if(!S.tx.length)t.push('Add a few transactions and I will analyse your spending here.')
else{if(cs[0])t.push('Your highest spending category is '+cs[0][0]+' at '+fmt(cs[0][1])+' ('+Math.round(cs[0][1]/exp*100)+'% of expenses).')
t.push('At this pace you will spend about '+fmt(pr)+' this month.')
if(inc>0)t.push('You have saved '+Math.round((inc-exp)/inc*100)+'% of your income this month.')
if(inc>0&&exp>inc*0.8)t.push('Expenses are above 80% of income. Try trimming '+(cs[0]?cs[0][0]:'your top category')+' by 10% to save about '+fmt((cs[0]?cs[0][1]:exp)*0.1)+'.')
const emi=(S.emi||[]).reduce((s,e)=>s+e.amt,0);if(emi)t.push('Your monthly EMIs total '+fmt(emi)+(inc?' ('+Math.round(emi/inc*100)+'% of income).':'.'))}
return `<h2>AI Assist</h2><h3>Smart insights</h3>${t.map(x=>`<div class="tip">${esc(x)}</div>`).join('')}<div class="card"><small>These insights are calculated from your data on this device. A conversational AI assistant is planned for a later update.</small></div>`}
function emiM(){$('#modal').innerHTML=`<div class="ov"><div class="sheet"><h2>Add EMI</h2><label>Loan name</label><input id="en" class="in" maxlength="40"><label>Bank or company</label><input id="eb" class="in" maxlength="40"><label>Monthly EMI (₹)</label><input id="ea" class="in" type="number" inputmode="decimal" min="0"><label>Remaining installments</label><input id="el" class="in" type="number" inputmode="numeric" min="1"><label>Next payment date</label><input id="ed" class="in" type="date" value="${ymd(new Date())}"><div class="err" id="ee"></div><div class="acts"><button id="ex">Cancel</button><button class="pri" id="es">Save</button></div></div></div>`
$('#ex').onclick=()=>$('#modal').innerHTML=''
$('#es').onclick=()=>{const n=$('#en').value.trim(),a=parseFloat($('#ea').value),l=parseInt($('#el').value,10),d=$('#ed').value;let e=''
if(!n)e='Enter the loan name.';else if(!(a>0))e='Enter a valid EMI amount.';else if(!(l>=1))e='Enter remaining installments.';else if(!d)e='Select the next payment date.'
if(e){$('#ee').textContent=e;return}
S.emi.push({id:Date.now().toString(36),name:n,bank:$('#eb').value.trim(),amt:a,left:l,next:d});save();$('#modal').innerHTML='';render();toast('EMI added')}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go],[data-bell],[data-cb],[data-sb],[data-ea],[data-ep],[data-ed]');if(!b)return;const d=b.dataset
if(d.go){V=d.go;render();window.scrollTo(0,0)}
else if(d.bell){const a=alerts();$('#modal').innerHTML=`<div class="ov"><div class="sheet"><h2>Notifications</h2>${a.length?a.map(t=>`<div class="tip">${esc(t)}</div>`).join(''):'<div class="empty">No new notifications</div>'}<div class="acts"><button class="pri" id="nx">Close</button></div></div></div>`;$('#nx').onclick=()=>$('#modal').innerHTML=''}
else if(d.sb){const v=prompt('Monthly budget (₹)',S.budget||'');if(v===null)return;const n=parseFloat(v);if(!(n>=0)){toast('Enter a valid amount');return}S.budget=n;save();render();toast('Budget saved')}
else if(d.cb!==undefined){const c=d.cb,v=prompt('Monthly budget for '+c+' (₹). Enter 0 to remove.',S.cb[c]||'');if(v===null)return;const n=parseFloat(v);if(!(n>=0)){toast('Enter a valid amount');return}if(n>0)S.cb[c]=n;else delete S.cb[c];save();render();toast('Saved')}
else if(d.ea)emiM()
else if(d.ed){if(confirm('Delete this EMI?')){S.emi=S.emi.filter(x=>x.id!==d.ed);save();render()}}
else if(d.ep){const x=S.emi.find(y=>y.id===d.ep);if(!x)return
S.tx.push({id:Date.now().toString(36)+'e',type:'expense',amount:x.amt,cat:'Bills',date:nowL(),note:'EMI: '+x.name})
x.left-=1;if(x.left<=0){S.emi=S.emi.filter(y=>y.id!==x.id);toast('EMI completed')}else{const nd=new Date(x.next+'T00:00');nd.setMonth(nd.getMonth()+1);x.next=ymd(nd);toast('Marked as paid')}
save();render()}})
render()
