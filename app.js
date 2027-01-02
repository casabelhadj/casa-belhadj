/* CASA BELHADJ — boutique (catalogue, panier, commande) */
(function () {
  'use strict';

  const D = window.CB_DATA;
  const DB_KEY = 'casa_belhadj_db_v1';
  const CART_KEY = 'casa_belhadj_cart_v1';
  const CUST_KEY = 'casa_belhadj_customer_v1';

  /* ---------- Helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const UI = {
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',
    shield: '<path d="M12 3 5 6v6c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    chat: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 10h8"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .7 3.2 2.7 3.5 6"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    logout: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    store: '<path d="M4 9h16l-1-5H5z"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.01"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'
  };
  const ui = (name, cls = '') => `<svg class="ui ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI[name] || ''}</svg>`;
  const icon = (name) => `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D.ICONS[name] || D.ICONS.box}</svg>`;

  /* ---------- Base de données locale ---------- */
  const SEED_VERSION = 5; // à augmenter quand les articles de data.js changent
  const DEMO_ID = /^p([1-9]|[12]\d|3[0-5])$/; // anciens articles de démonstration p1 à p35, supprimés
  // Les articles avec un « id » le gardent ; les autres sont numérotés p1, p2…
  function seedProducts() {
    let n = 0;
    return D.SEED.products.map((p, i) => Object.assign({ oldPrice: 0, image: '', featured: false, active: true, createdAt: Date.now() - i * 36e5 }, clone(p), { id: p.id || 'p' + (++n) }));
  }
  function seed(keepSettings) {
    return {
      version: SEED_VERSION,
      settings: Object.assign({}, D.DEFAULT_SETTINGS, keepSettings || {}),
      categories: clone(D.SEED.categories),
      products: seedProducts(),
      orders: [],
      nextOrder: 1001
    };
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(DB_KEY) || 'null');
      if (d && Array.isArray(d.products)) {
        d.settings = Object.assign({}, D.DEFAULT_SETTINGS, d.settings);
        d.categories = Array.isArray(d.categories) && d.categories.length ? d.categories : clone(D.SEED.categories);
        d.orders = []; // les commandes vivent dans Firestore, jamais dans le navigateur
        d.nextOrder = d.nextOrder || 1001;
        delete d.settings.adminHash;
        // Ancienne copie : on ajoute les nouveaux articles en tête et on retire ceux de démonstration
        if ((d.version || 1) < SEED_VERSION) {
          const known = new Set(d.products.map((p) => p.id));
          d.products = seedProducts().filter((p) => !/^p\d+$/.test(p.id) && !known.has(p.id)).concat(d.products.filter((p) => !DEMO_ID.test(p.id)));
          // et on reprend les photos à jour des articles de départ (prix et stock conservés)
          seedProducts().forEach((s) => { const p = d.products.find((x) => x.id === s.id); if (p) Object.assign(p, { image: s.image, gallery: s.gallery, colors: s.colors }); });
          d.version = SEED_VERSION;
        }
        return d;
      }
    } catch (e) { /* données corrompues : on repart des données de départ */ }
    return seed();
  }
  let DB = load();
  // Copie locale du catalogue (affichage instantané au prochain chargement). Sans les commandes.
  function save() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(Object.assign({}, DB, { orders: [] }))); return true; }
    catch (e) { return false; }
  }

  /* ---------- Firebase ---------- */
  let FIRE = null;
  const fireWaiters = [];
  function onFire(cb) { if (FIRE) cb(FIRE); else fireWaiters.push(cb); }
  window.addEventListener('cb-fire-ready', () => {
    FIRE = window.CBFire;
    fireWaiters.splice(0).forEach((cb) => cb(FIRE));
  });
  // Remplace le catalogue affiché par celui de Firestore
  function applyRemote(remote) {
    if (!remote || !remote.products.length) return false; // base encore vide : on garde le catalogue de départ
    DB.settings = Object.assign({}, D.DEFAULT_SETTINGS, remote.settings || DB.settings);
    delete DB.settings.adminHash;
    if (remote.categories.length) DB.categories = remote.categories;
    DB.products = remote.products;
    save();
    return true;
  }
  // Tant que Firestore n'a pas répondu, un article inconnu affiche « Chargement » et non « Page introuvable »
  let catalogReady = false;
  let missedView = ''; // fiche ouverte avant l'arrivée du catalogue : « ViewContent » envoyé après
  onFire(async (fire) => {
    let changed = false;
    try { changed = applyRemote(await fire.loadCatalog()); }
    catch (e) { console.warn('Catalogue Firebase indisponible, affichage de la copie locale.', e); }
    const waiting = !catalogReady;
    catalogReady = true;
    if (!$('#admin').hidden) return;
    if (changed) renderChrome();
    const r = currentRoute();
    // Ne pas effacer un formulaire de commande en cours de saisie
    if ((changed || waiting) && r[0] !== 'commande') renderView();
    if (missedView && r[0] === 'p' && r[1] === missedView) trackProduct(missedView);
  });
  // Connexion impossible : on cesse d'attendre après 10 s
  setTimeout(() => {
    if (catalogReady) return;
    catalogReady = true;
    const r = currentRoute();
    if ($('#admin').hidden && r[0] === 'p' && !getProd(r[1])) renderView();
  }, 10000);
  const getCat = (id) => DB.categories.find((c) => c.id === id);
  // Photo de la tuile : celle importée dans l'admin, sinon la photo par défaut
  const catPhoto = (c) => (c && (c.image || (D.CATEGORY_PHOTOS || {})[c.id])) || '';
  const getProd = (id) => DB.products.find((p) => p.id === id);
  const visibleProducts = () => DB.products.filter((p) => p.active !== false);
  const catName = (id) => (getCat(id) || {}).name || '—';
  // Catégories montrées aux clients : celles qui ont au moins un article visible (retour automatique dès qu'un article arrive)
  function shopCats() {
    const list = DB.categories.filter((c) => visibleProducts().some((p) => p.category === c.id));
    return list.length ? list : DB.categories;
  }

  function money(n) {
    const v = Number(n) || 0;
    return v.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' ' + esc(DB.settings.currency || '');
  }
  function fmtDate(iso, withTime = true) {
    const o = { day: '2-digit', month: 'short', year: 'numeric' };
    if (withTime) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return new Date(iso).toLocaleString('fr-FR', o);
  }
  /* Couleurs d'un article : [{ name, hex, image }]. Sans « image », la photo principale est utilisée. */
  const colorsOf = (p) => (p && Array.isArray(p.colors) ? p.colors : []);
  const getColor = (p, name) => colorsOf(p).find((c) => c.name === name);
  // Couleur pas encore photographiée : on dit quelle couleur est sur la photo
  const photoNote = (p, color) => { const c = getColor(p, color); return c && c.shown ? `Photo du modèle en ${c.shown}. Vous recevrez le coloris ${c.name}.` : ''; };
  function visual(p, color) {
    const src = (getColor(p, color) || {}).image || p.image;
    if (src) return `<img src="${esc(src)}" alt="${esc(p.name + (color ? ' — ' + color : ''))}" loading="lazy">`;
    const cat = getCat(p.category);
    const tint = (cat && cat.tint) || '#F1EEE8';
    return `<div class="ph" style="background:${esc(tint)}">${icon(p.icon || (cat && cat.icon))}</div>`;
  }

  /* ---------- Toasts / modals ---------- */
  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = (type === 'error' ? ui('alert') : ui('check')) + `<span>${esc(msg)}</span>`;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 2600);
  }
  function modal({ title = '', body = '', foot = '', wide = false, onClose } = {}) {
    closeModal();
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${title}</h3><button class="icon-btn" data-close aria-label="Fermer">${ui('close')}</button></div>
      <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
    back.addEventListener('mousedown', (e) => { if (e.target === back) closeModal(); });
    back.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
    back._onClose = onClose;
    $('#modalRoot').appendChild(back);
    document.body.style.overflow = 'hidden';
    return back;
  }
  function closeModal() {
    const m = $('#modalRoot .modal-back');
    if (m) { if (m._onClose) m._onClose(); m.remove(); }
    if (!$('#drawer').classList.contains('open')) document.body.style.overflow = '';
  }
  function confirmBox(message, { okText = 'Confirmer', danger = true, title = 'Confirmation' } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal({
        title,
        body: `<p>${message}</p>`,
        foot: `<button class="btn btn-ghost" data-close>Annuler</button><button class="btn ${danger ? 'btn-danger' : ''}" data-ok>${okText}</button>`,
        onClose: () => { if (!done) resolve(false); }
      });
      $('[data-ok]', m).addEventListener('click', () => { done = true; resolve(true); closeModal(); });
    });
  }

  /* ---------- Outils image & sécurité (partagés avec l'admin) ---------- */
  function readImage(file, max = 1000) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('Fichier non image'));
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = reject;
        img.src = fr.result;
      };
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
  }
  async function hash(str) {
    const input = 'casa-belhadj::' + str;
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, '0')).join('');
    }
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < input.length; i++) { const c = input.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    return 'f' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  }

  /* ---------- Panier ---------- */
  let cart = (() => { try { const c = JSON.parse(localStorage.getItem(CART_KEY)); return Array.isArray(c) ? c : []; } catch (e) { return []; } })();
  const PIXEL = window.CBPixel;
  function saveCart() { localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateBadge(true); }
  // Une ligne = un article dans une couleur. Clé : « id » ou « id|couleur ».
  const lineKey = (id, color) => (color ? id + '|' + color : id);
  const findLine = (key) => cart.find((x) => lineKey(x.id, x.color) === key);
  const lineName = (l) => l.p.name + (l.color ? ' — ' + l.color : '');
  function cartLines() {
    return cart.map((l) => ({ id: l.id, color: l.color || '', key: lineKey(l.id, l.color), qty: l.qty, p: getProd(l.id) }))
      .filter((l) => l.p && l.p.active !== false && (colorsOf(l.p).length ? getColor(l.p, l.color) : !l.color));
  }
  // Le stock est commun à toutes les couleurs d'un article
  const qtyOf = (id) => cartLines().reduce((s, l) => s + (l.id === id ? l.qty : 0), 0);
  function cartCount() { return cartLines().reduce((s, l) => s + l.qty, 0); }
  function cartTotals() {
    const sub = cartLines().reduce((s, l) => s + l.p.price * l.qty, 0);
    const st = DB.settings;
    const free = Number(st.freeShippingFrom) || 0;
    const ship = sub === 0 ? 0 : (free > 0 && sub >= free ? 0 : Number(st.shippingFee) || 0);
    return { sub, ship, total: sub + ship };
  }
  function addToCart(id, qty = 1, color = '') {
    const p = getProd(id);
    if (!p) return;
    if (p.stock <= 0) return toast('Cet article est en rupture de stock', 'error');
    // Article en plusieurs couleurs : le client choisit d'abord sur la fiche
    if (colorsOf(p).length && !getColor(p, color)) { location.hash = '#/p/' + encodeURIComponent(id); return; }
    const add = Math.min(qty, p.stock - qtyOf(id));
    if (add <= 0) return toast('Quantité maximale disponible atteinte', 'error');
    const line = findLine(lineKey(id, color));
    if (line) line.qty += add; else cart.push(color ? { id, color, qty: add } : { id, qty: add });
    saveCart();
    if (PIXEL) PIXEL.trackItems('AddToCart', [{ id, price: p.price, qty: add }], p.price * add);
    renderDrawer();
    openDrawer();
  }
  // « Commander maintenant » : met la quantité choisie dans le panier (sans la doubler) et ouvre la commande
  function buyNow(id, qty = 1, color = '') {
    const p = getProd(id);
    if (!p) return;
    const line = findLine(lineKey(id, color));
    const before = line ? line.qty : 0;
    const q = Math.min(qty, p.stock - (qtyOf(id) - before));
    if (q <= 0) return toast('Quantité maximale disponible atteinte', 'error');
    if (line) line.qty = q; else cart.push(color ? { id, color, qty: q } : { id, qty: q });
    saveCart();
    renderDrawer();
    if (PIXEL && q > before) PIXEL.trackItems('AddToCart', [{ id, price: p.price, qty: q - before }], p.price * (q - before));
    location.hash = '#/commande';
  }
  function setQty(key, q) {
    const line = findLine(key);
    if (!line) return;
    const p = getProd(line.id);
    const max = p ? p.stock - (qtyOf(line.id) - line.qty) : q;
    if (q > line.qty && q > max) { toast('Stock disponible : ' + p.stock, 'error'); q = max; }
    q = Math.max(0, q);
    if (q === 0) cart = cart.filter((x) => x !== line); else line.qty = q;
    saveCart();
    renderDrawer();
    const r = currentRoute();
    if (r[0] === 'panier' || r[0] === 'commande') renderView();
  }
  function updateBadge(bump) {
    const b = $('#cartBadge');
    if (!b) return;
    const n = cartCount();
    b.textContent = n ? String(n) : '';
    if (bump && n) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  function openDrawer() {
    renderDrawer();
    $('#drawer').classList.add('open');
    $('#overlay').classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#overlay').classList.remove('show');
    if (!$('#modalRoot .modal-back')) document.body.style.overflow = '';
  }

  function lineHTML(l) {
    return `<div class="line">
      <a href="#/p/${esc(l.p.id)}" class="line-media">${visual(l.p, l.color)}</a>
      <div>
        <span class="line-cat">${esc(catName(l.p.category))}</span>
        <a href="#/p/${esc(l.p.id)}" class="line-name">${esc(l.p.name)}</a>
        ${l.color ? `<div class="line-color"><i style="background:${esc(getColor(l.p, l.color).hex)}"></i>${esc(l.color)}</div>` : ''}
        <div class="line-unit">${money(l.p.price)} / unité</div>
        <div class="line-ctrl">
          <div class="qty sm"><button data-qty="${esc(l.key)}" data-d="-1" aria-label="Diminuer">−</button><span>${l.qty}</span><button data-qty="${esc(l.key)}" data-d="1" aria-label="Augmenter">+</button></div>
          <button class="link" data-remove="${esc(l.key)}">Retirer</button>
        </div>
      </div>
      <div class="line-total">${money(l.p.price * l.qty)}</div>
    </div>`;
  }
  function freeShipHTML(sub) {
    const free = Number(DB.settings.freeShippingFrom) || 0;
    if (!free || sub <= 0) return '';
    if (sub >= free) return `<div class="free-ship">${ui('truck')} <b>Livraison offerte</b> sur cette commande</div>`;
    const pct = Math.min(100, (sub / free) * 100);
    return `<div class="free-ship">Plus que <b>${money(free - sub)}</b> pour la livraison gratuite<div class="progress"><i style="width:${pct}%"></i></div></div>`;
  }
  function renderDrawer() {
    const lines = cartLines();
    const t = cartTotals();
    $('#drawer').innerHTML = `
      <div class="drawer-head"><h3>Panier <span>(${cartCount()})</span></h3><button class="icon-btn" data-close-drawer aria-label="Fermer">${ui('close')}</button></div>
      ${lines.length ? `
        <div class="drawer-body">${lines.map(lineHTML).join('')}</div>
        <div class="drawer-foot">
          ${freeShipHTML(t.sub)}
          <div class="sum-row"><span>Sous-total</span><strong>${money(t.sub)}</strong></div>
          <a href="#/commande" class="btn btn-block">Passer la commande</a>
          <a href="#/panier" class="btn btn-ghost btn-block">Voir le panier</a>
        </div>` : `
        <div class="drawer-body"><div class="empty">${ui('bag')}<h3>Votre panier est vide</h3><p>Choisissez un univers pour commencer.</p>
          <button class="btn" data-close-drawer>Continuer mes achats</button></div></div>`}`;
  }

  /* ---------- Rendu : en-tête / pied de page ---------- */
  // Logo : monogramme « CB » + nom de la boutique (le nom reste lisible même en petit)
  function logoHTML() {
    const n = (DB.settings.shopName || 'CASA BELHADJ').trim();
    return `<img src="images/logo-mark.png" class="logo-mark" alt="" width="48" height="48"><span class="logo-text">${esc(n)}</span>`;
  }
  const logoFullHTML = () => `<img src="images/logo.png" class="logo-full" alt="${esc(DB.settings.shopName || 'CASA BELHADJ')}" width="226" height="124">`;
  function renderChrome() {
    const s = DB.settings;
    const ann = $('#announce');
    // Bandeau défilant : deux groupes identiques qui glissent en boucle sans coupure
    const msg = (s.announcement || '').trim();
    const group = `<div class="marquee-group" aria-hidden="true">${Array(6).fill(`<span>${esc(msg)}</span>`).join('')}</div>`;
    ann.innerHTML = msg ? `<span class="sr-only">${esc(msg)}</span><div class="marquee-track">${group}${group}</div>` : '';
    ann.hidden = !msg;
    $('#siteHeader').innerHTML = `<div class="wrap header-row">
      <a href="#/" class="logo" aria-label="Accueil">${logoHTML()}</a>
      <nav class="main-nav" aria-label="Catégories">
        <a href="#/" data-nav="home">Accueil</a>
        ${shopCats().map((c) => `<a href="#/c/${esc(c.id)}" data-nav="${esc(c.id)}">${esc(c.name)}</a>`).join('')}
      </nav>
      <div class="header-actions">
        <form class="search" id="searchForm" role="search">${ui('search')}<input type="search" name="q" placeholder="Rechercher un article" aria-label="Rechercher"></form>
        <a href="#/recherche/" class="icon-btn search-mobile" aria-label="Rechercher">${ui('search')}</a>
        <button class="cart-btn" data-open-cart aria-label="Ouvrir le panier">${ui('bag')}<span class="badge" id="cartBadge"></span></button>
      </div>
    </div>`;
    $('#searchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      location.hash = '#/recherche/' + encodeURIComponent(e.target.q.value.trim());
    });
    const year = new Date().getFullYear();
    $('#siteFooter').innerHTML = `<div class="wrap">
      <div class="foot-grid">
        <div><a href="#/" class="foot-logo">${logoFullHTML()}</a><p>${esc(s.slogan || '')}. Tables, chaises et rangements pour la maison, livrés partout en Tunisie.</p></div>
        <div><h4>Univers</h4><ul>${shopCats().map((c) => `<li><a href="#/c/${esc(c.id)}">${esc(c.name)}</a></li>`).join('')}</ul></div>
        <div><h4>Contact</h4><ul>
          ${s.phone ? `<li><a href="tel:${esc(s.phone.replace(/\s/g, ''))}">${esc(s.phone)}</a></li>` : ''}
          ${s.whatsapp ? `<li><a href="https://wa.me/${esc(s.whatsapp.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a></li>` : ''}
          ${s.email ? `<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : ''}
          ${s.address ? `<li>${esc(s.address)}</li>` : ''}
          <li>Paiement à la livraison</li>
          <li><a href="#/retours">Échange et retour</a></li>
        </ul></div>
      </div>
      <div class="foot-bottom"><span>© ${year} ${esc(s.shopName)}. Tous droits réservés.</span><span>Livraison · Paiement à la livraison · Service client</span></div>
    </div>`;
    updateBadge();
    renderDrawer();
  }
  function setActiveNav(key) {
    $$('#siteHeader [data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === key));
  }

  /* ---------- Rendu : composants ---------- */
  function cardHTML(p) {
    const out = p.stock <= 0;
    const sale = p.oldPrice && p.oldPrice > p.price;
    const pct = sale ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    return `<article class="card">
      <a href="#/p/${esc(p.id)}" class="card-media" aria-label="${esc(p.name)}">${visual(p)}
        <div class="tags">${sale ? `<span class="tag tag-sale">−${pct}%</span>` : ''}${out ? '<span class="tag tag-out">Rupture</span>' : ''}</div>
      </a>
      <div class="card-body">
        <span class="card-cat">${esc(catName(p.category))}</span>
        <a href="#/p/${esc(p.id)}" class="card-title">${esc(p.name)}</a>
        ${colorsOf(p).length ? `<div class="card-colors" aria-label="Couleurs : ${esc(colorsOf(p).map((c) => c.name).join(', '))}">${colorsOf(p).map((c) => `<i style="background:${esc(c.hex)}" title="${esc(c.name)}"></i>`).join('')}</div>` : ''}
        <div class="card-foot">
          <div class="price">${money(p.price)}${sale ? `<span class="old">${money(p.oldPrice)}</span>` : ''}</div>
          <button class="add-btn" data-add="${esc(p.id)}" ${out ? 'disabled' : ''} aria-label="${colorsOf(p).length ? 'Choisir la couleur' : 'Ajouter au panier'}" title="${colorsOf(p).length ? 'Choisir la couleur' : 'Ajouter au panier'}">${ui('plus')}</button>
        </div>
      </div>
    </article>`;
  }
  const gridHTML = (list) => list.length ? `<div class="grid">${list.map(cardHTML).join('')}</div>` : `<div class="empty">${ui('search')}<h3>Aucun article trouvé</h3><p>Essayez une autre recherche ou un autre univers.</p></div>`;
  const perksHTML = () => `<section class="wrap perks">
      <div class="perk">${ui('truck')}<div><b>Livraison à domicile</b><span>Partout dans le pays</span></div></div>
      <div class="perk">${ui('cash')}<div><b>Paiement à la livraison</b><span>Payez à la réception</span></div></div>
      <div class="perk">${ui('shield')}<div><b>Vérifiez avant de payer</b><span>Ouvrez votre colis à la réception</span></div></div>
      <div class="perk">${ui('chat')}<div><b>Service client</b><span>À votre écoute 7j/7</span></div></div>
    </section>`;
  function catChips(active) {
    return `<div class="chips">
      ${shopCats().map((c) => `<a href="#/c/${esc(c.id)}" class="chip ${c.id === active ? 'active' : ''}">${esc(c.name)}</a>`).join('')}
    </div>`;
  }

  /* ---------- Vues ---------- */
  function viewHome() {
    setActiveNav('home');
    const featured = visibleProducts().filter((p) => p.featured);
    const list = (featured.length ? featured : visibleProducts().slice().sort((a, b) => b.createdAt - a.createdAt)).slice(0, 8);
    return `
      <div class="wrap"><a class="home-cover" href="#/c/mobilier"><img src="images/couverture-2027.jpg" width="1459" height="540" fetchpriority="high" alt="Casa Belhadj, tout pour votre maison"></a></div>
      <section class="wrap univers">
        <div class="univers-head">
          <h1>Explorez nos univers</h1>
          <p>Un seul endroit, toutes vos envies.</p>
        </div>
        <div class="univ-grid n${shopCats().length}">
          ${shopCats().map((c) => {
            const photo = catPhoto(c);
            return `<a href="#/c/${esc(c.id)}" class="univ">
              <div class="univ-media" style="background:${esc(c.tint)}">${icon(c.icon)}${photo ? `<img src="${esc(photo)}" alt="${esc(c.name)}" onerror="this.remove()">` : ''}</div>
              <h2>${esc(c.name)}</h2>
              <span>Découvrir la collection</span>
            </a>`;
          }).join('')}
        </div>
      </section>
      ${sliderHTML()}
      ${list.length ? `<section class="wrap section">
        <div class="section-head"><h2>Sélection du moment</h2></div>
        ${gridHTML(list)}
      </section>` : ''}
      ${perksHTML()}`;
  }

  /* ---------- Diaporama (accueil) ---------- */
  function sliderHTML() {
    const slides = (D.SLIDES || []).filter((s) => shopCats().some((c) => c.id === s.cat));
    if (!slides.length) return '';
    const n = String(slides.length).padStart(2, '0');
    const shown = (s) => visibleProducts().some((p) => p.id === s.product);
    return `<section class="wrap section">
      <div class="slider" id="slider" aria-roledescription="carrousel" aria-label="Inspirations">
        ${slides.map((s, i) => `<article class="slide ${i === 0 ? 'active' : ''}" aria-hidden="${i !== 0}">
          <div class="slide-text">
            <span class="slide-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <span class="slide-eyebrow">${esc(catName(s.cat))}<em>${String(i + 1).padStart(2, '0')} / ${n}</em></span>
            <h2>${esc(s.title)}</h2>
            <p>${esc(s.text)}</p>
            <a class="btn" href="${shown(s) ? '#/p/' + esc(s.product) : '#/c/' + esc(s.cat)}" tabindex="${i === 0 ? 0 : -1}">${shown(s) ? "Voir l'article" : 'Découvrir la collection'} ${ui('arrow')}</a>
          </div>
          <div class="slide-media"><img src="${esc(s.image)}" alt="${esc(s.title)}"></div>
        </article>`).join('')}
        <div class="slider-nav">
          <button class="slider-arrow" data-dir="-1" aria-label="Diapositive précédente">${ui('back')}</button>
          <div class="slider-bars">${slides.map((s, i) => `<button class="bar ${i === 0 ? 'active' : ''}" data-go="${i}" aria-label="Aller à : ${esc(s.title)}"><i></i></button>`).join('')}</div>
          <button class="slider-arrow" data-dir="1" aria-label="Diapositive suivante">${ui('arrow')}</button>
        </div>
      </div>
    </section>`;
  }
  function mountSlider() {
    const el = $('#slider');
    if (!el) return;
    const slides = $$('.slide', el);
    const bars = $$('.bar', el);
    let cur = 0;
    const go = (i) => {
      cur = (i + slides.length) % slides.length;
      slides.forEach((s, j) => {
        s.classList.toggle('active', j === cur);
        s.setAttribute('aria-hidden', j !== cur);
        $('a', s).tabIndex = j === cur ? 0 : -1;
      });
      bars.forEach((b, j) => {
        b.classList.remove('active');
        b.classList.toggle('done', j < cur);
      });
      void el.offsetWidth; // relance l'animation de la barre
      bars[cur].classList.add('active');
    };
    // La barre active se remplit en 6 s ; à la fin, diapositive suivante
    el.addEventListener('animationend', (e) => { if (e.target.parentElement && e.target.parentElement.classList.contains('active')) go(cur + 1); });
    el.addEventListener('click', (e) => {
      const d = e.target.closest('[data-dir]'), g = e.target.closest('[data-go]');
      if (d) go(cur + Number(d.dataset.dir));
      if (g) go(Number(g.dataset.go));
    });
    el.addEventListener('mouseenter', () => el.classList.add('paused'));
    el.addEventListener('mouseleave', () => el.classList.remove('paused'));
    let x0 = null;
    el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; el.classList.add('paused'); }, { passive: true });
    el.addEventListener('touchend', (e) => {
      el.classList.remove('paused');
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  let sortBy = 'default';
  function sortList(list) {
    const l = list.slice();
    if (sortBy === 'asc') l.sort((a, b) => a.price - b.price);
    else if (sortBy === 'desc') l.sort((a, b) => b.price - a.price);
    else if (sortBy === 'new') l.sort((a, b) => b.createdAt - a.createdAt);
    else if (sortBy === 'promo') l.sort((a, b) => (b.oldPrice > b.price) - (a.oldPrice > a.price));
    // les articles en rupture passent en dernier
    return l.sort((a, b) => (a.stock <= 0) - (b.stock <= 0));
  }
  const sortSelect = () => `<select class="select" id="sortSel" aria-label="Trier">
      <option value="default">Trier : recommandé</option>
      <option value="asc">Prix croissant</option>
      <option value="desc">Prix décroissant</option>
      <option value="new">Nouveautés</option>
      <option value="promo">Promotions d'abord</option>
    </select>`;

  function viewCategory(id) {
    const c = getCat(id);
    if (!c) return view404();
    setActiveNav(c.id);
    const list = visibleProducts().filter((p) => p.category === c.id);
    return `<div class="wrap">
      <div class="page-head">
        <div class="crumbs"><a href="#/">Accueil</a><span>/</span><span>${esc(c.name)}</span></div>
        <h1>${esc(c.name)}</h1><p>${esc(c.tagline)}</p>
      </div>
      ${catChips(c.id)}
      <div class="toolbar-shop"><span class="muted">${list.length} article${list.length > 1 ? 's' : ''}</span>${sortSelect()}</div>
      <div id="listing">${list.length ? gridHTML(sortList(list)) : `<div class="empty"><h3>Bientôt disponible</h3><p>De nouveaux articles arrivent dans cet univers.</p></div>`}</div>
    </div>`;
  }
  function mountCategory(id) {
    const sel = $('#sortSel');
    if (!sel) return;
    sel.value = sortBy;
    sel.addEventListener('change', () => {
      sortBy = sel.value;
      $('#listing').innerHTML = gridHTML(sortList(visibleProducts().filter((p) => p.category === id)));
    });
  }

  function viewSearch(q) {
    setActiveNav('');
    const nq = norm(q);
    const list = nq ? visibleProducts().filter((p) => norm(p.name + ' ' + p.description + ' ' + catName(p.category)).includes(nq)) : [];
    return `<div class="wrap">
      <div class="page-head">
        <div class="crumbs"><a href="#/">Accueil</a><span>/</span><span>Recherche</span></div>
        <h1>Recherche</h1>
        <form id="searchPage" style="margin-top:18px;max-width:520px;display:flex;gap:10px">
          <input class="input" name="q" value="${esc(q)}" placeholder="Ex. table, chaise, étagère…" autofocus>
          <button class="btn">Chercher</button>
        </form>
      </div>
      ${nq ? `<p class="muted" style="margin-bottom:20px">${list.length} résultat${list.length > 1 ? 's' : ''} pour « ${esc(q)} »</p>${gridHTML(list)}` : catChips('')}
    </div>`;
  }

  let pq = 1;
  let pColor = '';
  function viewProduct(id) {
    const p = getProd(id);
    if (!p && !catalogReady) return '<div class="wrap"><div class="empty" role="status"><h3>Chargement de l’article…</h3></div></div>';
    if (!p || p.active === false) return view404();
    const c = getCat(p.category);
    setActiveNav(p.category);
    pq = 1;
    const colors = colorsOf(p);
    pColor = colors.length ? colors[0].name : '';
    const extra = Array.isArray(p.gallery) ? p.gallery : [];
    const sale = p.oldPrice && p.oldPrice > p.price;
    const stockTxt = p.stock <= 0 ? '<span class="dot out"></span>Rupture de stock'
      : p.stock <= 3 ? `<span class="dot low"></span>Plus que ${p.stock} en stock`
        : '<span class="dot"></span>En stock, prêt à être livré';
    const related = visibleProducts().filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
    return `<div class="wrap">
      <div class="crumbs" style="margin-top:28px"><a href="#/">Accueil</a><span>/</span><a href="#/c/${esc(p.category)}">${esc(c ? c.name : '')}</a><span>/</span><span>${esc(p.name)}</span></div>
      <div class="product">
        <div class="product-photos">
          <div class="product-media" id="pMedia">${visual(p, pColor)}</div>
          ${extra.length ? `<div class="thumbs">
            <button type="button" class="active" data-photo="" aria-label="Photo de la couleur choisie">${visual(p, pColor)}</button>
            ${extra.map((src, i) => `<button type="button" data-photo="${esc(src)}" aria-label="Autre photo ${i + 1}"><img src="${esc(src)}" alt=""></button>`).join('')}
          </div>` : ''}
        </div>
        <div class="product-info">
          <span class="card-cat">${esc(catName(p.category))}</span>
          <h1>${esc(p.name)}</h1>
          <div class="price">${money(p.price)}${sale ? `<span class="old">${money(p.oldPrice)}</span>` : ''}</div>
          <p class="product-desc">${esc(p.description || '')}</p>
          ${colors.length ? `<fieldset class="color-pick">
            <legend>Couleur : <b id="pColorName">${esc(pColor)}</b></legend>
            <div>${colors.map((c, i) => `<label title="${esc(c.name)}"><input type="radio" name="pcolor" value="${esc(c.name)}" ${i === 0 ? 'checked' : ''}><i style="background:${esc(c.hex)}"></i><span>${esc(c.name)}</span></label>`).join('')}</div>
            <p id="pColorNote" aria-live="polite">${esc(photoNote(p, pColor))}</p>
          </fieldset>` : ''}
          <div class="stock-line">${stockTxt}</div>
          <div class="buy-row">
            <div class="qty"><button id="pqMinus" aria-label="Diminuer">−</button><span id="pqVal">1</span><button id="pqPlus" aria-label="Augmenter">+</button></div>
            <button class="btn btn-ghost" id="pAdd" ${p.stock <= 0 ? 'disabled' : ''}>${ui('bag')} Ajouter au panier</button>
            <button class="btn buy-now" id="pBuy" ${p.stock <= 0 ? 'disabled' : ''}>Commander maintenant ${ui('arrow')}</button>
          </div>
          <div class="perk-list">
            <div>${ui('truck')} Livraison à domicile sous 48 à 72 h${Number(DB.settings.freeShippingFrom) > 0 ? ` — offerte dès ${money(DB.settings.freeShippingFrom)}` : ''}</div>
            <div>${ui('cash')} Paiement à la livraison</div>
            <div>${ui('shield')} Ouvrez et vérifiez votre colis avant de payer</div>
            <div>${ui('check')} <span>Arrivé cassé ? Échange à notre charge. <a class="link" href="#/retours">En savoir plus</a></span></div>
            <div>${ui('bag')} Ajoutez aussi des articles d'autres univers au même panier</div>
          </div>
        </div>
      </div>
      ${related.length ? `<section class="section"><div class="section-head"><h2>Dans le même univers</h2><a class="link" href="#/c/${esc(p.category)}">Tout voir</a></div>${gridHTML(related)}</section>` : ''}
    </div>`;
  }
  function mountProduct(id) {
    const p = getProd(id);
    if (!p || !$('#pAdd')) return;
    const upd = () => { $('#pqVal').textContent = pq; };
    $('#pqMinus').addEventListener('click', () => { pq = Math.max(1, pq - 1); upd(); });
    $('#pqPlus').addEventListener('click', () => { pq = Math.min(Math.max(1, p.stock), pq + 1); upd(); });
    $('#pAdd').addEventListener('click', () => addToCart(p.id, pq, pColor));
    $('#pBuy').addEventListener('click', () => buyNow(p.id, pq, pColor));
    const thumbs = $$('.thumbs [data-photo]');
    const show = (html, btn) => {
      $('#pMedia').innerHTML = html;
      thumbs.forEach((b) => b.classList.toggle('active', b === btn));
    };
    thumbs.forEach((b) => b.addEventListener('click', () => show(b.dataset.photo ? `<img src="${esc(b.dataset.photo)}" alt="${esc(p.name)}">` : visual(p, pColor), b)));
    $$('input[name="pcolor"]').forEach((inp) => inp.addEventListener('change', () => {
      pColor = inp.value;
      $('#pColorName').textContent = pColor;
      $('#pColorNote').textContent = photoNote(p, pColor);
      if (thumbs[0]) thumbs[0].innerHTML = visual(p, pColor);
      show(visual(p, pColor), thumbs[0]);
    }));
    colorsOf(p).forEach((c) => { if (c.image) new Image().src = c.image; }); // changement de couleur sans attente
  }

  function summaryHTML(withButton) {
    const lines = cartLines();
    const t = cartTotals();
    const cats = [...new Set(lines.map((l) => l.p.category))];
    return `<div class="box summary">
      <h3>Récapitulatif</h3>
      ${cats.length > 1 ? `<div class="mix-note">${cats.map((c) => `<span class="pill-cat">${esc(catName(c))}</span>`).join('')}</div>` : ''}
      ${!withButton ? `<div class="mini-lines">${lines.map((l) => `<div class="mini-line"><span>${l.qty} × ${esc(lineName(l))}</span><span>${money(l.p.price * l.qty)}</span></div>`).join('')}</div>` : ''}
      <div class="sum-row"><span>Sous-total</span><span>${money(t.sub)}</span></div>
      <div class="sum-row"><span>Livraison</span><span>${t.ship ? money(t.ship) : 'Offerte'}</span></div>
      ${freeShipHTML(t.sub)}
      <div class="sum-row total"><span>Total</span><strong>${money(t.total)}</strong></div>
      ${withButton ? '<a href="#/commande" class="btn btn-block">Passer la commande</a><a href="#/" class="btn btn-ghost btn-block">Continuer mes achats</a>' : ''}
    </div>`;
  }
  function viewCart() {
    setActiveNav('');
    const lines = cartLines();
    if (!lines.length) {
      return `<div class="wrap"><div class="empty">${ui('bag')}<h3>Votre panier est vide</h3><p>Parcourez nos univers et ajoutez vos articles.</p><a href="#/" class="btn">Choisir un univers</a></div></div>`;
    }
    return `<div class="wrap cart-page">
      <div class="page-head"><div class="crumbs"><a href="#/">Accueil</a><span>/</span><span>Panier</span></div><h1>Votre panier</h1></div>
      <div class="two-col">
        <div class="box" style="padding:4px 24px">${lines.map(lineHTML).join('')}</div>
        ${summaryHTML(true)}
      </div>
    </div>`;
  }

  // Les 24 gouvernorats de Tunisie (ordre alphabétique)
  const GOVERNORATES = ['Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan', 'Kasserine', 'Kébili',
    'Le Kef', 'Mahdia', 'La Manouba', 'Médenine', 'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse',
    'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan'];

  function viewCheckout() {
    setActiveNav('');
    if (!cartLines().length) return viewCart();
    let c = {};
    try { c = JSON.parse(localStorage.getItem(CUST_KEY)) || {}; } catch (e) { }
    return `<div class="wrap">
      <div class="page-head"><div class="crumbs"><a href="#/">Accueil</a><span>/</span><a href="#/panier">Panier</a><span>/</span><span>Commande</span></div><h1>Finaliser la commande</h1></div>
      <div class="two-col">
        <form class="box" id="checkoutForm" novalidate>
          <h3 class="form-title">Vos coordonnées</h3>
          <div class="row2">
            <div class="field"><label for="f-name">Nom et prénom *</label><input class="input" id="f-name" name="name" autocomplete="name" value="${esc(c.name)}"><span class="err"></span></div>
            <div class="field"><label for="f-phone">Téléphone *</label><input class="input" id="f-phone" name="phone" type="tel" autocomplete="tel" value="${esc(c.phone)}"><span class="err"></span></div>
          </div>
          <div class="field"><label for="f-city">Ville *</label><select class="select" id="f-city" name="city" autocomplete="address-level1">
              <option value="">Choisissez votre gouvernorat</option>
              ${GOVERNORATES.map((g) => `<option ${g === c.city ? 'selected' : ''}>${esc(g)}</option>`).join('')}
            </select><span class="err"></span></div>
          <div class="field"><label for="f-address">Adresse de livraison *</label><input class="input" id="f-address" name="address" autocomplete="street-address" value="${esc(c.address)}"><span class="err"></span></div>
          <div class="field"><label for="f-note">Remarque (facultatif)</label><textarea class="input" id="f-note" name="note" placeholder="Étage, horaires de livraison, précisions…"></textarea></div>
          <h3 class="form-title">Paiement</h3>
          <div class="pay-option">${ui('cash')}<div><b>Paiement à la livraison</b><small>Vous payez en espèces à la réception de votre commande. Vous pouvez ouvrir et vérifier le colis avant de payer.</small></div></div>
          <button class="btn btn-block" style="margin-top:16px" id="placeOrder">Confirmer la commande · ${money(cartTotals().total)}</button>
        </form>
        ${summaryHTML(false)}
      </div>
    </div>`;
  }
  function mountCheckout() {
    const form = $('#checkoutForm');
    if (!form) return;
    const clearErr = (e) => {
      const f = e.target.closest('.field');
      if (!f || !e.target.classList.contains('invalid')) return;
      e.target.classList.remove('invalid');
      const er = $('.err', f); if (er) er.textContent = '';
    };
    form.addEventListener('input', clearErr);
    form.addEventListener('change', clearErr);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if ($('#placeOrder').disabled) return;
      const v = Object.fromEntries(new FormData(form).entries());
      Object.keys(v).forEach((k) => { v[k] = String(v[k]).trim(); });
      const errors = {};
      if (v.name.length < 3) errors.name = 'Veuillez indiquer votre nom complet.';
      if (v.phone.replace(/\D/g, '').length < 8) errors.phone = 'Numéro de téléphone invalide.';
      if (!GOVERNORATES.includes(v.city)) errors.city = 'Veuillez choisir votre gouvernorat.';
      if (v.address.length < 5) errors.address = 'Veuillez indiquer une adresse complète.';
      $$('.field', form).forEach((f) => {
        const input = $('input,select,textarea', f);
        const err = $('.err', f);
        const msg = errors[input.name];
        input.classList.toggle('invalid', !!msg);
        if (err) err.textContent = msg || '';
      });
      if (Object.keys(errors).length) { $('.invalid', form).focus(); return; }

      const lines = cartLines();
      for (const l of lines) {
        if (qtyOf(l.id) > l.p.stock) { toast(`Stock insuffisant pour « ${l.p.name} » (disponible : ${l.p.stock})`, 'error'); return; }
      }
      if (!FIRE) return toast('Connexion en cours… réessayez dans un instant.', 'error');
      const t = cartTotals();
      const now = new Date().toISOString();
      const order = {
        date: now,
        customer: { name: v.name, phone: v.phone, city: v.city, email: '', address: v.address },
        note: v.note,
        items: lines.map((l) => ({ id: l.p.id, name: lineName(l), color: l.color, category: l.p.category, price: l.p.price, qty: l.qty })),
        subtotal: t.sub, shipping: t.ship, total: t.total,
        payment: 'Paiement à la livraison',
        status: 'nouvelle',
        adminNote: '',
        stockDeducted: false,
        history: [{ status: 'nouvelle', at: now }]
      };
      const btn = $('#placeOrder');
      const label = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = 'Envoi de la commande…';
      try {
        const id = await FIRE.placeOrder(order);
        notifyOwner(Object.assign({ id }, order));
        if (PIXEL) PIXEL.trackItems('Purchase', order.items, order.total, { eventID: id });
        // Gardé seulement pour la page de remerciement de ce client
        sessionStorage.setItem('casa_belhadj_last_order', JSON.stringify(Object.assign({ id }, order)));
        localStorage.setItem(CUST_KEY, JSON.stringify({ name: v.name, phone: v.phone, city: v.city, address: v.address }));
        cart = [];
        saveCart();
        renderDrawer();
        location.hash = '#/merci/' + id;
      } catch (err) {
        console.error(err);
        btn.disabled = false;
        btn.innerHTML = label;
        toast("La commande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.", 'error');
      }
    });
  }

  // Prévient le gérant par e-mail (script Google privé). Un échec ici ne bloque jamais la commande.
  function notifyOwner(order) {
    if (!D.NOTIFY_URL) return;
    fetch(D.NOTIFY_URL, { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify(order) })
      .catch((e) => console.warn('Notification non envoyée', e));
  }

  function whatsappOrderLink(o) {
    const num = (DB.settings.whatsapp || '').replace(/\D/g, '');
    if (!num) return '';
    const cur = DB.settings.currency;
    const txt = [
      `Bonjour ${DB.settings.shopName}, voici ma commande ${o.id} :`,
      ...o.items.map((i) => `• ${i.qty} × ${i.name} — ${i.price * i.qty} ${cur}`),
      `Total : ${o.total} ${cur} (livraison ${o.shipping ? o.shipping + ' ' + cur : 'offerte'})`,
      `Nom : ${o.customer.name}`, `Tél : ${o.customer.phone}`, `Adresse : ${o.customer.address}, ${o.customer.city}`
    ].join('\n');
    return `https://wa.me/${num}?text=${encodeURIComponent(txt)}`;
  }
  function viewThanks(id) {
    setActiveNav('');
    let o = null;
    try { o = JSON.parse(sessionStorage.getItem('casa_belhadj_last_order') || 'null'); } catch (e) { }
    if (o && o.id !== id) o = null;
    const wa = o ? whatsappOrderLink(o) : '';
    return `<div class="thanks">
      <div class="circle">${ui('check')}</div>
      <h1>Merci pour votre commande&nbsp;!</h1>
      <p>Votre commande a bien été enregistrée.</p>
      <div class="order-no">Commande n° ${esc(id)}</div>
      <div class="next-steps">
        <div>${ui('phone')}<span><b>Appel de confirmation</b>Notre service client vous appellera pour confirmer votre commande.</span></div>
        <div>${ui('truck')}<span><b>Livraison sous 48 à 72 h</b>Après confirmation, votre commande est livrée à votre adresse${o ? ` à ${esc(o.customer.city)}` : ''}.</span></div>
      </div>
      ${o ? `<p style="margin-top:0">${o.items.reduce((s, i) => s + i.qty, 0)} article(s) · Total à payer à la livraison : <b style="color:var(--text)">${money(o.total)}</b></p>` : ''}
      <div class="actions" style="margin-top:26px">
        ${wa ? `<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">${ui('chat')} Envoyer aussi par WhatsApp</a>` : ''}
        <a class="btn ${wa ? 'btn-ghost' : ''}" href="#/">Retour à l'accueil</a>
      </div>
    </div>`;
  }
  function viewReturns() {
    setActiveNav('');
    const num = (DB.settings.whatsapp || '').replace(/\D/g, '');
    const wa = num ? `https://wa.me/${num}?text=${encodeURIComponent("Bonjour, j'ai un problème avec ma commande n° ")}` : '';
    return `<div class="wrap">
      <div class="page-head"><div class="crumbs"><a href="#/">Accueil</a><span>/</span><span>Échange et retour</span></div><h1>Échange et retour</h1></div>
      <div class="box info-page">
        <h3>À la livraison</h3>
        <p>Ouvrez votre colis et vérifiez votre article avant de payer.</p>
        <h3>Article arrivé cassé</h3>
        <p><b>Nous l'échangeons à notre charge.</b> Vous ne payez rien pour l'échange.</p>
        <h3>Autre raison</h3>
        <p>Dites-nous ce qui s'est passé avec l'article et pourquoi vous souhaitez le rendre ou l'échanger. Nous étudions chaque demande et nous vous proposons une solution.</p>
        <h3>Comment faire ?</h3>
        <p>Contactez-nous avec votre numéro de commande, une photo de l'article et une courte explication${DB.settings.phone ? ` : <a class="link" href="tel:${esc(DB.settings.phone.replace(/\s/g, ''))}">${esc(DB.settings.phone)}</a>` : ''}.</p>
        ${wa ? `<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">${ui('chat')} Nous écrire sur WhatsApp</a>` : ''}
      </div>
    </div>`;
  }
  function view404() {
    setActiveNav('');
    return `<div class="wrap"><div class="empty">${ui('search')}<h3>Page introuvable</h3><p>Cet article ou cette page n'existe plus.</p><a href="#/" class="btn">Retour à l'accueil</a></div></div>`;
  }

  // Bouton WhatsApp flottant : sur une fiche, le message contient déjà l'article
  function updateWhatsapp([a, b = '']) {
    const el = $('#waFloat');
    const num = (DB.settings.whatsapp || '').replace(/\D/g, '');
    el.hidden = !num;
    if (!num) return;
    const p = a === 'p' ? getProd(b) : null;
    const txt = p && p.active !== false
      ? `Bonjour, je suis intéressé(e) par : ${p.name} (${p.price} ${DB.settings.currency})\n${location.origin}/#/p/${encodeURIComponent(p.id)}`
      : `Bonjour ${DB.settings.shopName}, j'ai une question.`;
    el.href = `https://wa.me/${num}?text=${encodeURIComponent(txt)}`;
  }

  /* ---------- Routeur ---------- */
  function currentRoute() {
    const h = location.hash.replace(/^#\/?/, '');
    return h.split('/').map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
  }
  function renderView() {
    const [a, b = ''] = currentRoute();
    updateWhatsapp([a, b]);
    const view = $('#view');
    if (!a) { view.innerHTML = viewHome(); mountSlider(); }
    else if (a === 'c') { view.innerHTML = viewCategory(b); mountCategory(b); }
    else if (a === 'p') { view.innerHTML = viewProduct(b); mountProduct(b); }
    else if (a === 'recherche') {
      view.innerHTML = viewSearch(b);
      $('#searchPage').addEventListener('submit', (e) => { e.preventDefault(); location.hash = '#/recherche/' + encodeURIComponent(e.target.q.value.trim()); });
    }
    else if (a === 'panier') view.innerHTML = viewCart();
    else if (a === 'commande') { view.innerHTML = viewCheckout(); mountCheckout(); }
    else if (a === 'merci') view.innerHTML = viewThanks(b);
    else if (a === 'retours') view.innerHTML = viewReturns();
    else view.innerHTML = view404();
  }
  function trackProduct(id) {
    const p = getProd(id);
    missedView = !p && !catalogReady ? id : '';
    if (PIXEL && p && p.active !== false) PIXEL.trackItems('ViewContent', [{ id: p.id, price: p.price, qty: 1 }], p.price);
  }
  // Événements Meta Pixel de la page affichée (boutique seulement)
  function trackRoute([a, b = '']) {
    if (!PIXEL) return;
    PIXEL.track('PageView');
    if (a === 'p') trackProduct(b);
    else if (a === 'commande') {
      const lines = cartLines();
      if (lines.length) PIXEL.trackItems('InitiateCheckout', lines.map((l) => ({ id: l.id, price: l.p.price, qty: l.qty })), cartTotals().total);
    }
  }
  let wasAdmin = null;
  function router() {
    const r = currentRoute();
    const isAdmin = r[0] === 'admin';
    closeDrawer();
    closeModal();
    if (isAdmin) {
      $('#shop').hidden = true;
      $('#admin').hidden = false;
      document.title = 'Administration — ' + DB.settings.shopName;
      if (window.CB.admin) window.CB.admin.render(r[1] || '');
    } else {
      if (wasAdmin) { DB = load(); renderChrome(); }
      $('#admin').hidden = true;
      $('#shop').hidden = false;
      document.title = DB.settings.shopName + ' — ' + (DB.settings.slogan || 'Maison & Intérieur');
      renderView();
      trackRoute(r);
    }
    wasAdmin = isAdmin;
    window.scrollTo(0, 0);
  }

  /* ---------- Événements globaux ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-add],[data-qty],[data-remove],[data-open-cart],[data-close-drawer]');
    if (!t) return;
    if (t.hasAttribute('data-add')) { e.preventDefault(); addToCart(t.dataset.add, 1); }
    else if (t.hasAttribute('data-qty')) {
      const l = findLine(t.dataset.qty);
      if (l) setQty(t.dataset.qty, l.qty + Number(t.dataset.d));
    }
    else if (t.hasAttribute('data-remove')) setQty(t.dataset.remove, 0);
    else if (t.hasAttribute('data-open-cart')) openDrawer();
    else if (t.hasAttribute('data-close-drawer')) closeDrawer();
  });
  $('#overlay').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('#modalRoot .modal-back')) closeModal(); else closeDrawer(); }
  });
  $('#drawer').addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) closeDrawer(); });
  window.addEventListener('hashchange', router);
  // Synchronise le panier entre plusieurs onglets
  window.addEventListener('storage', (e) => {
    if (e.key === CART_KEY) { try { cart = JSON.parse(e.newValue) || []; } catch (x) { cart = []; } updateBadge(); renderDrawer(); }
    if (e.key === DB_KEY && $('#admin').hidden) { DB = load(); renderChrome(); renderView(); }
  });

  /* ---------- API partagée avec l'admin ---------- */
  window.CB = {
    $, $$, esc, uid, norm, ui, icon, money, fmtDate, visual, toast, modal, closeModal, confirmBox, readImage, hash,
    db: () => DB,
    save,
    seed,
    onFire,
    applyRemote,
    setDB: (d) => { DB = d; save(); renderChrome(); },
    getCat, getProd, catName, catPhoto, renderChrome, logoHTML, logoFullHTML,
    ICONS: D.ICONS, ICON_LABELS: D.ICON_LABELS
  };

  renderChrome();
  document.addEventListener('DOMContentLoaded', router);
  if (document.readyState !== 'loading') setTimeout(router, 0);
})();
