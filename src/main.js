import './style.css'

const transactions = [
  {name:'Amazon Shopping', category:'Shopping', date:'Today, 10:42 AM', amount:-2499, icon:'shopping-bag'},
  {name:'Monthly Salary', category:'Income', date:'Today, 09:15 AM', amount:45000, icon:'wallet'},
  {name:'Google Pay', category:'UPI Payment', date:'Yesterday', amount:-850, icon:'arrow-up-right'},
  {name:'Electricity Bill', category:'Utilities', date:'Yesterday', amount:-1200, icon:'zap'}
];

const icon = (name) => {
  const paths = {
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',
    activity:'<path d="M3 12h4l3-9 4 18 3-9h4"/>',
    chart:'<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-4 4"/>',
    wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/>',
    spark:'<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2z"/><path d="m19 14 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
    arrow:'<path d="M7 17 17 7M7 7h10v10"/>',
    down:'<path d="m7 10 5 5 5-5"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2z"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.home}</svg>`;
};

function renderTransactions(){
  return transactions.map(t=>`
    <div class="transaction">
      <div class="transaction-icon">${icon(t.icon)}</div>
      <div class="transaction-info"><strong>${t.name}</strong><span>${t.category} · ${t.date}</span></div>
      <strong class="amount ${t.amount>0?'positive':''}">${t.amount>0?'+':'−'}₹${Math.abs(t.amount).toLocaleString('en-IN')}</strong>
    </div>`).join('');
}

document.querySelector('#app').innerHTML = `
<div class="app-shell">
  <header class="topbar">
    <div class="brand">
      <div class="brand-mark">N</div>
      <div><div class="brand-name">NUVORA</div><div class="brand-caption">MONEY MANAGEMENT</div></div>
    </div>
    <button class="icon-button" aria-label="Notifications">${icon('bell')}<i></i></button>
  </header>

  <main>
    <section class="welcome">
      <div><span class="eyebrow">YOUR FINANCIAL OVERVIEW</span><h1>Good evening.</h1><p>Here's what's happening with your money.</p></div>
      <div class="avatar">T</div>
    </section>

    <section class="balance-card">
      <div class="balance-top"><span>TOTAL BALANCE</span><span class="live-dot">● OVERVIEW</span></div>
      <h2>₹ 84,650<span>.00</span></h2>
      <div class="balance-bottom">
        <div><span>MONTHLY INCOME</span><strong>₹45,000</strong></div>
        <div><span>MONTHLY EXPENSES</span><strong>₹18,350</strong></div>
        <div class="balance-arrow">${icon('arrow')}</div>
      </div>
      <div class="card-decoration"></div>
    </section>

    <section class="quick-stats">
      <article class="stat-card"><div class="stat-icon green">${icon('arrow')}</div><span>INCOME</span><strong>₹45,000</strong><small>↑ 12.8% this month</small></article>
      <article class="stat-card"><div class="stat-icon red">${icon('activity')}</div><span>EXPENSES</span><strong>₹18,350</strong><small>↓ 8.2% this month</small></article>
      <article class="stat-card"><div class="stat-icon purple">${icon('wallet')}</div><span>AVAILABLE</span><strong>₹26,650</strong><small>Remaining budget</small></article>
    </section>

    <section class="section">
      <div class="section-heading"><div><span class="eyebrow">YOUR MONEY</span><h3>Quick Actions</h3></div></div>
      <div class="quick-actions">
        <button data-action="expense"><span>${icon('plus')}</span><strong>Add Expense</strong></button>
        <button data-action="income"><span>${icon('wallet')}</span><strong>Add Income</strong></button>
        <button data-action="emi"><span>${icon('calendar')}</span><strong>Manage EMI</strong></button>
        <button data-action="budget"><span>${icon('chart')}</span><strong>My Budget</strong></button>
      </div>
    </section>

    <section class="section">
      <div class="section-heading"><div><span class="eyebrow">YOUR ACTIVITY</span><h3>Recent Transactions</h3></div><button class="text-button" data-action="activity">VIEW ALL ${icon('arrow')}</button></div>
      <div class="transaction-list" id="transactions">${renderTransactions()}</div>
    </section>

    <section class="section">
      <div class="section-heading"><div><span class="eyebrow">NEVER MISS A PAYMENT</span><h3>Upcoming Payments</h3></div><button class="text-button" data-action="emi">VIEW ALL ${icon('arrow')}</button></div>
      <div class="payment-card">
        <div class="payment-icon">${icon('card')}</div>
        <div class="payment-info"><strong>Flipkart Pay Later</strong><span>Next payment · 05 December</span></div>
        <strong>₹2,500</strong>
      </div>
      <div class="payment-card">
        <div class="payment-icon purple">${icon('calendar')}</div>
        <div class="payment-info"><strong>Personal Loan EMI</strong><span>Next payment · 10 December</span></div>
        <strong>₹3,200</strong>
      </div>
    </section>

    <section class="ai-card">
      <div class="ai-symbol">${icon('spark')}</div>
      <div><span>NUVORA INTELLIGENCE</span><h3>Your money, made smarter.</h3><p>Get insights into your spending and discover smarter ways to save.</p><button data-action="ai">EXPLORE AI ASSISTANT ${icon('arrow')}</button></div>
    </section>

    <footer>NUVORA <span>·</span> CREATED BY TARUN <span>·</span> V1.0.0</footer>
  </main>

  <nav class="bottom-nav">
    <button class="active" data-action="home">${icon('home')}<span>HOME</span></button>
    <button data-action="activity">${icon('activity')}<span>ACTIVITY</span></button>
    <button data-action="budget">${icon('chart')}<span>BUDGET</span></button>
    <button data-action="emi">${icon('wallet')}<span>PAYMENTS</span></button>
    <button data-action="ai">${icon('spark')}<span>AI ASSIST</span></button>
  </nav>
</div>

<div class="modal" id="modal">
  <div class="modal-box">
    <button class="modal-close" id="closeModal">×</button>
    <span class="eyebrow">NUVORA MONEY MANAGER</span>
    <h2 id="modalTitle">Add Expense</h2>
    <form id="entryForm">
      <label>DESCRIPTION<input id="entryName" placeholder="e.g. Grocery shopping" required></label>
      <label>AMOUNT (INR)<input id="entryAmount" type="number" min="1" placeholder="Enter amount" required></label>
      <label>DATE<input id="entryDate" type="date" required></label>
      <button class="submit-button" type="submit">SAVE TRANSACTION</button>
    </form>
  </div>
</div>
`;

let entryType='expense';
const modal=document.querySelector('#modal');
const closeModal=()=>modal.classList.remove('show');

document.querySelectorAll('[data-action]').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const action=btn.dataset.action;
    if(action==='expense'||action==='income'){
      entryType=action;
      document.querySelector('#modalTitle').textContent=action==='expense'?'Add Expense':'Add Income';
      document.querySelector('#entryDate').value=new Date().toISOString().slice(0,10);
      modal.classList.add('show');
    }else{
      const messages={emi:'EMI Manager is coming in the next development phase.',budget:'Budget Planner is coming in the next development phase.',activity:'Transaction history is coming in the next development phase.',ai:'AI Financial Assistant is coming in the next development phase.',home:'You are already on Home.'};
      alert(messages[action]||'Coming soon.');
    }
  });
});

document.querySelector('#closeModal').addEventListener('click',closeModal);
modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});

document.querySelector('#entryForm').addEventListener('submit',e=>{
  e.preventDefault();
  const name=document.querySelector('#entryName').value.trim();
  const amount=Number(document.querySelector('#entryAmount').value);
  const date=document.querySelector('#entryDate').value;
  if(!name||!Number.isFinite(amount)||amount<=0||!date)return;
  transactions.unshift({name,category:entryType==='income'?'Income':'Expense',date,amount:entryType==='income'?amount:-amount,icon:entryType==='income'?'wallet':'arrow-up-right'});
  document.querySelector('#transactions').innerHTML=renderTransactions();
  e.target.reset();
  closeModal();
  alert('Transaction saved in this session.');
});
