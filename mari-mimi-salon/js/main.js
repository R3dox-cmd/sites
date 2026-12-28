/* ============================================================
   CATALOG
   ============================================================ */
const SERVICES = {
  box:       { name:'Box Braids',          price:180, dur:'~4 hours' },
  feedin:    { name:'Feed-In Braids',      price:60,  dur:'~1 hour'  },
  invisible: { name:'Invisible Braids',    price:200, dur:'~5 hours' },
  micro:     { name:'Micro Braids',        price:200, dur:'~5 hours' },
  twists:    { name:'Twists',              price:180, dur:'~4 hours' },
  locs:      { name:'Locs & Maintenance',  price:60,  dur:'~1 hour'  }
};
const SALON_PHONE = '13127744574';

const store = {
  get(k, f){ try{ return JSON.parse(localStorage.getItem(k)) ?? f; }catch(e){ return f; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
let cart = store.get('mm_cart', {});        // {id: qty}
let orders = store.get('mm_orders', []);    // [order]

/* ============================================================
   THEME — auto (system) + manual toggle
   ============================================================ */
const themeBtn = document.getElementById('themeBtn');
const themeIcon = document.getElementById('themeIcon');
const metaTheme = document.getElementById('metaTheme');
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>';
const MOON = '<path d="M21 12.8A8.5 8.5 0 1111.2 3a7 7 0 009.8 9.8z"/>';
function isDark(){
  const t = document.documentElement.dataset.theme;
  if(t) return t === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}
function paintTheme(){
  const dark = isDark();
  themeIcon.innerHTML = dark ? SUN : MOON;   // show what clicking will do
  metaTheme.content = dark ? '#121916' : '#F5F3EE';
}
themeBtn.addEventListener('click', () => {
  document.documentElement.dataset.theme = isDark() ? 'light' : 'dark';
  try{ localStorage.setItem('mm-theme', document.documentElement.dataset.theme); }catch(e){}
  paintTheme();
});
/* Follow live system changes when user hasn't chosen manually */
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if(!localStorage.getItem('mm-theme')) paintTheme();
});
paintTheme();

/* ============================================================
   TOAST
   ============================================================ */
const toastEl = document.getElementById('toast');
let toastTimer;
function toast(msg){
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

/* ============================================================
   CART
   ============================================================ */
const backdrop = document.getElementById('backdrop');
const drawer = document.getElementById('cartDrawer');
const cartBody = document.getElementById('cartBody');
const cartFoot = document.getElementById('cartFoot');
const cartTotal = document.getElementById('cartTotal');
const cartBadge = document.getElementById('cartBadge');
const mCartBadge = document.getElementById('mCartBadge');

function cartCount(){ return Object.values(cart).reduce((a,b)=>a+b, 0); }
function cartSum(){ return Object.entries(cart).reduce((s,[id,q]) => s + SERVICES[id].price * q, 0); }

function saveCart(){
  store.set('mm_cart', cart);
  const n = cartCount();
  [cartBadge, mCartBadge].forEach(b => {
    b.hidden = n === 0;
    b.textContent = n;
  });
  renderCart();
}

function renderCart(){
  const ids = Object.keys(cart).filter(id => cart[id] > 0);
  if(!ids.length){
    cartBody.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24"><path d="M4 5h2l2.2 10.4a1.5 1.5 0 001.5 1.2h7.6a1.5 1.5 0 001.5-1.2L20.5 8H7"/><circle cx="10.5" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/></svg>
        <p>Your order is empty.<br>Add a style to get started.</p>
      </div>`;
    cartFoot.hidden = true;
    return;
  }
  cartBody.innerHTML = ids.map(id => {
    const s = SERVICES[id], q = cart[id];
    return `
      <div class="cart-item">
        <div class="ci-info">
          <h4>${s.name}</h4>
          <p>${s.dur} · from $${s.price}</p>
          <button class="ci-remove" data-remove="${id}">Remove</button>
        </div>
        <div class="qty">
          <button data-dec="${id}" aria-label="Decrease ${s.name}">−</button>
          <span>${q}</span>
          <button data-inc="${id}" aria-label="Increase ${s.name}">+</button>
        </div>
        <div class="ci-price">$${s.price * q}</div>
      </div>`;
  }).join('');
  cartTotal.textContent = '$' + cartSum();
  cartFoot.hidden = false;
}

cartBody.addEventListener('click', e => {
  const t = e.target;
  if(t.dataset.inc){ cart[t.dataset.inc]++; saveCart(); }
  else if(t.dataset.dec){ const id = t.dataset.dec; cart[id]--; if(cart[id] <= 0) delete cart[id]; saveCart(); }
  else if(t.dataset.remove){ delete cart[t.dataset.remove]; saveCart(); toast('Removed from order'); }
});

function addToCart(id, qty = 1){
  cart[id] = (cart[id] || 0) + qty;
  saveCart();
  toast(`${SERVICES[id].name} added to your order`);
  const btn = document.querySelector(`.add-btn[data-id="${id}"]`);
  if(btn){
    btn.classList.add('added');
    btn.textContent = '✓ Added';
    setTimeout(() => { btn.classList.remove('added'); btn.textContent = 'Add to order'; }, 1600);
  }
}

document.querySelectorAll('.add-btn').forEach(b =>
  b.addEventListener('click', () => addToCart(b.dataset.id))
);
document.querySelectorAll('.style-card[data-add]').forEach(c =>
  c.addEventListener('click', () => addToCart(c.dataset.add))
);

/* Drawer / modal plumbing */
function openDrawer(){
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden','false');
  backdrop.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeDrawer(){
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden','true');
  if(!document.querySelector('.modal.show')) backdrop.classList.remove('show');
  document.body.style.overflow = '';
}
function openModal(id){
  document.getElementById(id).classList.add('show');
  backdrop.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeModal(id){
  document.getElementById(id).classList.remove('show');
  if(!drawer.classList.contains('open') && !document.querySelector('.modal.show'))
    { backdrop.classList.remove('show'); document.body.style.overflow = ''; }
}
document.getElementById('cartBtn').addEventListener('click', openDrawer);
document.getElementById('mCartBtn').addEventListener('click', openDrawer);
document.getElementById('closeCart').addEventListener('click', closeDrawer);
backdrop.addEventListener('click', () => {
  closeDrawer();
  document.querySelectorAll('.modal.show').forEach(m => closeModal(m.id));
});
document.querySelectorAll('[data-close]').forEach(b =>
  b.addEventListener('click', () => closeModal(b.dataset.close))
);
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){
    closeDrawer();
    document.querySelectorAll('.modal.show').forEach(m => closeModal(m.id));
  }
});

/* ============================================================
   CHECKOUT
   ============================================================ */
const checkoutForm = document.getElementById('checkoutForm');
const checkoutSummary = document.getElementById('checkoutSummary');
const dateInput = document.getElementById('cDate');
const timeSelect = document.getElementById('cTime');

/* min date = today */
(function(){
  const d = new Date();
  const iso = new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  dateInput.min = iso;
})();
/* time slots 8:30 AM → 7:00 PM */
(function(){
  for(let m = 8*60+30; m <= 19*60; m += 30){
    let h = Math.floor(m/60), mm = String(m%60).padStart(2,'0');
    const ap = h >= 12 ? 'PM' : 'AM'; h = h%12 || 12;
    const label = `${h}:${mm} ${ap}`;
    const opt = document.createElement('option');
    opt.value = opt.textContent = label;
    timeSelect.appendChild(opt);
  }
})();

document.getElementById('checkoutBtn').addEventListener('click', () => {
  const ids = Object.keys(cart).filter(id => cart[id] > 0);
  if(!ids.length){ toast('Add a style first'); return; }
  checkoutSummary.innerHTML =
    ids.map(id => `<div class="line"><span>${SERVICES[id].name} × ${cart[id]}</span><span>$${SERVICES[id].price * cart[id]}</span></div>`).join('') +
    `<div class="line total"><span>Estimated total</span><span>from $${cartSum()}</span></div>`;
  closeDrawer();
  openModal('checkoutModal');
});

function setInvalid(fieldId, bad){
  document.getElementById(fieldId).classList.toggle('invalid', bad);
  return !bad;
}

/* Build the WhatsApp message for an order */
function waMessage(o){
  const lines = [
    `Hi Mari Mimi! I placed an order on your website.`,
    `Order #${o.id}`,
    ...o.items.map(i => `• ${i.name} × ${i.qty} — est. $${i.price * i.qty}`),
    `Estimated total: from $${o.total}`,
    `Name: ${o.name}`,
    `Phone: ${o.phone}`,
    `Preferred: ${fmtDate(o.date)} at ${o.time}`
  ];
  if(o.notes) lines.push(`Notes: ${o.notes}`);
  return `https://wa.me/${SALON_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
}
function sendToWhatsApp(o, markSent = true){
  if(!o) return;
  window.open(waMessage(o), '_blank', 'noopener');
  if(markSent && o.status !== 'cancelled'){
    o.status = 'sent';
    store.set('mm_orders', orders);
    renderOrders();
  }
}

checkoutForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('cName').value.trim();
  const phone = document.getElementById('cPhone').value.trim();
  const date = dateInput.value;
  const time = timeSelect.value;
  const notes = document.getElementById('cNotes').value.trim();

  const digits = phone.replace(/\D/g,'');
  let ok = true;
  ok = setInvalid('f-name', !name) && ok;
  ok = setInvalid('f-phone', digits.length < 7) && ok;
  ok = setInvalid('f-date', !date) && ok;
  ok = setInvalid('f-time', !time) && ok;
  if(!ok){ toast('Please fix the highlighted fields'); return; }

  const order = {
    id: 'MM-' + Date.now().toString(36).toUpperCase().slice(-5),
    items: Object.entries(cart).filter(([,q]) => q > 0).map(([id,q]) => ({ id, name: SERVICES[id].name, price: SERVICES[id].price, qty: q })),
    total: cartSum(),
    name, phone, date, time, notes,
    status: 'ready',
    createdAt: new Date().toISOString()
  };
  orders.unshift(order);
  store.set('mm_orders', orders);
  cart = {}; saveCart();

  document.getElementById('confirmName').textContent = name.split(' ')[0];
  document.getElementById('confirmId').textContent = '#' + order.id;
  checkoutForm.reset();
  document.querySelectorAll('.field.invalid').forEach(f => f.classList.remove('invalid'));
  closeModal('checkoutModal');

  /* Open WhatsApp immediately — inside the submit gesture — with the order ready */
  const opened = window.open(waMessage(order), '_blank', 'noopener');
  window.__lastOrder = order;
  window.__waOpened = !!opened;

  openModal('confirmModal');
});

/* Confirmation buttons */
document.getElementById('waShareBtn').addEventListener('click', () => {
  sendToWhatsApp(window.__lastOrder, true);
  closeModal('confirmModal');
  toast('Order ready in WhatsApp — press send there');
});

document.getElementById('viewOrdersBtn').addEventListener('click', () => {
  closeModal('confirmModal');
  renderOrders();
  openModal('ordersModal');
});

/* ============================================================
   MY ORDERS
   ============================================================ */
function fmtDate(iso){
  try{
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-US',
      { weekday:'short', month:'short', day:'numeric' });
  }catch(e){ return iso; }
}
function renderOrders(){
  const el = document.getElementById('ordersList');
  if(!orders.length){
    el.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>
        <p>No orders yet.<br>Your orders will show up here with live status.</p>
      </div>
      <div style="text-align:center"><button class="btn btn-action" id="emptyStart">Start an order</button></div>`;
    const b = document.getElementById('emptyStart');
    if(b) b.addEventListener('click', () => { closeModal('ordersModal'); location.hash = '#services'; });
    return;
  }
  const statusLabel = s => ({
    ready: 'Ready to send',
    received: 'Ready to send',
    sent: 'Sent to salon',
    cancelled: 'Cancelled'
  }[s] || s);
  el.innerHTML = orders.map(o => {
    const ready = (o.status === 'ready' || o.status === 'received');
    return `
    <div class="order-card">
      <div class="oc-top">
        <div>
          <div class="oc-id">#${o.id}</div>
          <div class="oc-date">Placed ${new Date(o.createdAt).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</div>
        </div>
        <span class="status-chip ${o.status}">${statusLabel(o.status)}</span>
      </div>
      <ul>
        ${o.items.map(i => `<li><span>${i.name} × ${i.qty}</span><span>$${i.price * i.qty}</span></li>`).join('')}
        <li><span>Preferred slot</span><span>${fmtDate(o.date)} · ${o.time}</span></li>
        ${o.notes ? `<li><span>Notes</span><span>${o.notes.replace(/</g,'&lt;')}</span></li>` : ''}
      </ul>
      <div class="oc-total"><span>Est. total</span><span>from $${o.total}</span></div>
      <div class="oc-actions">
        ${ready
          ? `<button class="mini-btn send" data-send="${o.id}">Send on WhatsApp</button>`
          : `<button class="mini-btn" data-wa="${o.id}">Message salon</button>`}
        ${ready ? `<button class="mini-btn danger" data-cancel="${o.id}">Cancel</button>` : ''}
        <button class="mini-btn danger" data-del="${o.id}">Delete</button>
      </div>
    </div>`;
  }).join('');
}
document.getElementById('ordersList').addEventListener('click', e => {
  const t = e.target;
  const o = orders.find(x => x.id === t.dataset.send || x.id === t.dataset.wa || x.id === t.dataset.cancel || x.id === t.dataset.del);
  if(!o) return;
  if(t.dataset.send){
    sendToWhatsApp(o, true);
    toast('Order ready in WhatsApp — press send there');
  } else if(t.dataset.wa){
    const lines = [`Hi Mari Mimi! Question about my order #${o.id} (${o.name})`];
    window.open(`https://wa.me/${SALON_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`,'_blank','noopener');
  } else if(t.dataset.cancel){
    o.status = 'cancelled'; store.set('mm_orders', orders); renderOrders(); toast('Order cancelled');
  } else if(t.dataset.del){
    orders = orders.filter(x => x.id !== o.id); store.set('mm_orders', orders); renderOrders(); toast('Order deleted');
  }
});
function openOrders(){ renderOrders(); openModal('ordersModal'); }
document.getElementById('ordersBtn').addEventListener('click', openOrders);
document.getElementById('mOrdersBtn').addEventListener('click', openOrders);

/* ============================================================
   NAV / MISC
   ============================================================ */
const toggle = document.getElementById('navToggle');
const nav = document.getElementById('mainNav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded','false');
}));

/* Open-now indicator (America/Chicago) */
function updateOpenState(){
  const now = new Date(new Date().toLocaleString('en-US',{timeZone:'America/Chicago'}));
  const day = now.getDay();
  const mins = now.getHours()*60 + now.getMinutes();
  const open  = (day===0||day===6) ? 9*60 : 8*60 + 30;
  const close = 19*60 + 30;
  const isOpen = mins >= open && mins < close;
  const pill = document.getElementById('openPill');
  const label = document.getElementById('openLabel');
  const sub = document.getElementById('openSub');
  const top = document.getElementById('topbar-hours');
  const fmt = m => {
    let h = Math.floor(m/60), mm = String(m%60).padStart(2,'0');
    const ap = h>=12?'PM':'AM'; h = h%12||12;
    return h+':'+mm+' '+ap;
  };
  pill.classList.toggle('closed', !isOpen);
  label.textContent = isOpen ? 'Open now' : 'Closed now';
  sub.textContent = isOpen
    ? 'Closes today at ' + fmt(close)
    : (mins < open ? 'Opens today at ' + fmt(open) : 'Opens tomorrow at ' + ((day===5||day===6) ? fmt(9*60) : fmt(8*60+30)));
  top.textContent = isOpen ? 'Open today till 7:30 PM' : 'Closed · opens ' + (mins<open?fmt(open):'tomorrow');
  document.querySelectorAll('#hoursTable tr').forEach(tr=>{
    tr.classList.toggle('today', Number(tr.dataset.day)===day);
  });
}
updateOpenState();
setInterval(updateOpenState, 60000);

document.getElementById('year').textContent = new Date().getFullYear();
saveCart(); // paint badges on load
