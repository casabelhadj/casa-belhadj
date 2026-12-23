/* CASA BELHADJ — espace d'administration (accessible via #admin) */
(function () {
  'use strict';

  const CB = window.CB;
  const { $, $$, esc, ui, icon, money, fmtDate, visual, toast, modal, closeModal, confirmBox, readImage, norm } = CB;
  const root = $('#admin');

  const STATUSES = [
    ['nouvelle', 'Nouvelle'],
    ['confirmee', 'Confirmée'],
    ['expediee', 'Expédiée'],
    ['livree', 'Livrée'],
    ['annulee', 'Annulée']
  ];
  const statusLabel = (s) => (STATUSES.find((x) => x[0] === s) || [s, s])[1];
  const pill = (s) => `<span class="pill st-${esc(s)}">${esc(statusLabel(s))}</span>`;
  const PAGES = [
    ['', 'Tableau de bord', 'dashboard'],
    ['produits', 'Articles', 'box'],
    ['commandes', 'Commandes', 'receipt'],
    ['clients', 'Clients', 'users'],
    ['categories', 'Catégories', 'tag'],
    ['parametres', 'Paramètres', 'settings']
  ];
  const state = { prodQ: '', prodCat: '', prodStock: '', ordQ: '', ordStatus: '', cliQ: '' };
  let currentPage = '';

  const db = () => CB.db();
  const sum = (arr, f) => arr.reduce((s, x) => s + (typeof f === 'function' ? f(x) : x[f]), 0);
  const validOrders = () => db().orders.filter((o) => o.status !== 'annulee');

  /* ---------- État Firebase ---------- */
  let FIRE = null;          // API Firebase (firebase.js)
  let authReady = false;    // l'état de connexion est connu
  let user = null;          // utilisateur Firebase connecté
  let dataReady = false;    // catalogue + commandes chargés
  let remoteEmpty = false;  // Firestore ne contient encore aucun article
  let ORDERS = [];          // commandes (temps réel, jamais stockées dans le navigateur)
  let unsubOrders = null;
  let firstSnapshot = true;

  function fireError(e) {
    const code = (e && e.code) || '';
    if (code.includes('permission-denied')) return 'Accès refusé par Firebase : vérifiez que les règles de sécurité sont publiées.';
    if (code.includes('unavailable') || code.includes('network')) return 'Connexion à Firebase impossible. Vérifiez internet.';
    return 'Erreur Firebase : ' + (e && e.message ? e.message : 'inconnue');
  }
  // Enregistre dans Firebase puis met à jour la copie locale de la boutique
  async function write(task, msg) {
    try {
      await task;
      CB.save();
      if (msg) toast(msg);
      return true;
    } catch (e) {
      console.error(e);
      toast(fireError(e), 'error');
      return false;
    }
  }

  async function startData() {
    dataReady = false;
    try {
      const remote = await FIRE.loadCatalog();
      remoteEmpty = !remote.products.length;
      if (!remoteEmpty) CB.applyRemote(remote);
    } catch (e) {
      console.error(e);
      toast(fireError(e), 'error');
    }
    if (unsubOrders) unsubOrders();
    firstSnapshot = true;
    unsubOrders = FIRE.watchOrders((list, snap) => {
      if (!firstSnapshot) {
        snap.docChanges().filter((c) => c.type === 'added').forEach((c) => toast(`Nouvelle commande ${c.doc.id} — ${c.doc.data().customer.name}`));
      }
      firstSnapshot = false;
      ORDERS = list;
      db().orders = ORDERS;
      if (!dataReady) { dataReady = true; render(currentPage); return; }
      // Rafraîchit la page sans fermer une fenêtre ouverte ni effacer une saisie
      if (!$('#admin').hidden && !$('#modalRoot .modal-back') && ['', 'commandes', 'clients'].includes(currentPage)) refresh();
      else updateNewBadge();
    }, (e) => { console.error(e); toast(fireError(e), 'error'); dataReady = true; render(currentPage); });
  }
  function stopData() {
    if (unsubOrders) unsubOrders();
    unsubOrders = null;
    ORDERS = [];
    db().orders = [];
    dataReady = false;
  }
  function updateNewBadge() {
    const link = $('.adm-link[href="#admin/commandes"]', root);
    if (!link) return;
    const n = ORDERS.filter((o) => o.status === 'nouvelle').length;
    let c = $('.count', link);
    if (!n) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('span'); c.className = 'count'; link.appendChild(c); }
    c.textContent = n;
  }
  CB.onFire((fire) => {
    // Tant que Firebase est vide, on y envoie d'abord tout le catalogue : sinon la première
    // modification échouerait (stock d'un article inexistant) ou laisserait un seul article en ligne.
    let importing = null;
    const ensureCatalog = () => {
      if (!remoteEmpty) return Promise.resolve();
      if (!importing) {
        importing = (async () => {
          const remote = await fire.loadCatalog(); // un autre admin l'a peut-être déjà importé
          if (!remote.products.length) {
            const d = db();
            await fire.replaceAll({ settings: d.settings, categories: d.categories, products: d.products, nextOrder: 1001 });
          }
          remoteEmpty = false;
        })().finally(() => { importing = null; });
      }
      return importing;
    };
    const afterImport = (fn) => async (...args) => { await ensureCatalog(); return fn(...args); };
    FIRE = Object.assign(Object.create(fire), {
      saveProduct: afterImport(fire.saveProduct),
      deleteProduct: afterImport(fire.deleteProduct),
      saveCategory: afterImport(fire.saveCategory),
      saveSettings: afterImport(fire.saveSettings),
      updateOrderAndStock: afterImport(fire.updateOrderAndStock),
      importCatalog: ensureCatalog,
      replaceAll: async (data, opts) => { await fire.replaceAll(data, opts); remoteEmpty = !data.products.length; }
    });
    FIRE.onAuth((u) => {
      user = u;
      authReady = true;
      if (FIRE.isAdmin(u)) startData(); else stopData();
      if (!$('#admin').hidden) render(currentPage);
    });
  });
  function phoneIntl(phone) {
    let d = String(phone || '').replace(/\D/g, '');
    const pre = String(db().settings.phonePrefix || '').replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    else if (pre && !d.startsWith(pre)) d = pre + d.replace(/^0+/, '');
    return d;
  }
  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const csvCell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const today = () => new Date().toISOString().slice(0, 10);

  /* ================= Recadrage de photo ================= */
  // Charge un fichier ou une adresse d'image
  function loadImg(source) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image'));
      if (typeof source === 'string') {
        if (!source.startsWith('data:')) img.crossOrigin = 'anonymous';
        img.src = source;
      } else {
        if (!source || !/^image\//.test(source.type)) return reject(new Error('image'));
        const fr = new FileReader();
        fr.onload = () => { img.src = fr.result; };
        fr.onerror = reject;
        fr.readAsDataURL(source);
      }
    });
  }
  /* Ouvre la fenêtre de recadrage. Renvoie l'image recadrée (JPEG) ou null si annulé.
     aspect = largeur / hauteur du cadre ; outW = largeur de l'image finale en pixels. */
  async function cropImage(source, { aspect = 1, outW = 900, title = 'Recadrer la photo' } = {}) {
    let img;
    try { img = await loadImg(source); } catch (e) { toast('Impossible de lire cette image', 'error'); return null; }
    const iw = img.naturalWidth, ih = img.naturalHeight;

    return new Promise((resolve) => {
      const back = document.createElement('div');
      back.className = 'crop-back';
      back.innerHTML = `<div class="crop-box" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="crop-head"><h3>${esc(title)}</h3><button class="icon-btn" data-x aria-label="Fermer">${ui('close')}</button></div>
        <div class="crop-stage" style="aspect-ratio:${aspect};--a:${aspect}" tabindex="0" aria-label="Zone de recadrage : glissez la photo, flèches pour déplacer">
          <img class="crop-img" src="${esc(img.src)}" alt="" draggable="false">
          <div class="crop-grid" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="crop-tools">
          <button class="icon-act" data-zoom="-1" aria-label="Dézoomer">${ui('minus')}</button>
          <input type="range" class="crop-zoom" min="0" max="1" step="0.001" aria-label="Zoom">
          <button class="icon-act" data-zoom="1" aria-label="Zoomer">${ui('plus')}</button>
          <span class="crop-sep"></span>
          <button class="btn btn-ghost btn-sm" data-fit="cover">Remplir</button>
          <button class="btn btn-ghost btn-sm" data-fit="contain">Photo entière</button>
        </div>
        <p class="crop-hint">Glissez la photo pour la placer · Molette, curseur ou deux doigts pour zoomer</p>
        <div class="crop-foot"><button class="btn btn-ghost" data-x>Annuler</button><button class="btn" data-ok>${ui('check')} Valider</button></div>
      </div>`;
      document.body.appendChild(back);
      const stage = $('.crop-stage', back);
      const el = $('.crop-img', back);
      const slider = $('.crop-zoom', back);

      let W = 0, H = 0, cover = 1, minS = 1, maxS = 1, scale = 1, x = 0, y = 0;
      const clamp = (v, a, b) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
      function bounds() {
        const dw = iw * scale, dh = ih * scale;
        // La photo couvre le cadre : on ne laisse pas de vide. Plus petite : elle reste dans le cadre.
        x = dw >= W ? clamp(x, W - dw, 0) : clamp(x, 0, W - dw);
        y = dh >= H ? clamp(y, H - dh, 0) : clamp(y, 0, H - dh);
      }
      function draw() {
        bounds();
        el.style.width = iw * scale + 'px';
        el.style.height = ih * scale + 'px';
        el.style.transform = `translate(${x}px, ${y}px)`;
        slider.value = String((Math.log(scale) - Math.log(minS)) / (Math.log(maxS) - Math.log(minS) || 1));
      }
      // Zoom en gardant fixe le point (fx, fy) du cadre
      function zoomTo(s, fx = W / 2, fy = H / 2) {
        s = Math.min(maxS, Math.max(minS, s));
        x = fx - (fx - x) * (s / scale);
        y = fy - (fy - y) * (s / scale);
        scale = s;
        draw();
      }
      function fit(mode) {
        scale = mode === 'contain' ? minS : cover;
        x = (W - iw * scale) / 2;
        y = (H - ih * scale) / 2;
        draw();
      }
      function measure(keep) {
        // Taille réelle du cadre (sans l'effet de l'animation d'ouverture)
        const w = stage.clientWidth, h = stage.clientHeight;
        if (!w || !h || (w === W && h === H)) return;
        // Garde le même zoom et le même point de la photo au centre du cadre
        const z = keep && cover ? scale / cover : 1;
        const cx = keep ? (W / 2 - x) / (iw * scale) : 0.5;
        const cy = keep ? (H / 2 - y) / (ih * scale) : 0.5;
        W = w; H = h;
        cover = Math.max(W / iw, H / ih);
        minS = Math.min(W / iw, H / ih);   // photo entière visible
        maxS = cover * 5;
        scale = Math.min(maxS, Math.max(minS, z * cover));
        x = W / 2 - cx * iw * scale;
        y = H / 2 - cy * ih * scale;
        draw();
      }
      // Mesure dès que le cadre a sa taille, puis à chaque changement de taille
      const ro = new ResizeObserver(() => measure(W > 0));
      ro.observe(stage);

      // Glisser (souris, doigt) et pincer pour zoomer
      const pts = new Map();
      let last = null, pinch = null;
      stage.addEventListener('pointerdown', (e) => {
        stage.setPointerCapture(e.pointerId);
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        stage.classList.add('dragging');
        if (pts.size === 1) last = { x: e.clientX, y: e.clientY };
        if (pts.size === 2) {
          const [a, b] = [...pts.values()];
          pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: scale };
        }
      });
      stage.addEventListener('pointermove', (e) => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 2 && pinch) {
          const [a, b] = [...pts.values()];
          const r = stage.getBoundingClientRect();
          zoomTo(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        } else if (pts.size === 1 && last) {
          x += e.clientX - last.x;
          y += e.clientY - last.y;
          last = { x: e.clientX, y: e.clientY };
          draw();
        }
      });
      const up = (e) => {
        pts.delete(e.pointerId);
        if (pts.size < 2) pinch = null;
        if (pts.size === 1) { const p = [...pts.values()][0]; last = { x: p.x, y: p.y }; }
        if (!pts.size) { last = null; stage.classList.remove('dragging'); }
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = stage.getBoundingClientRect();
        zoomTo(scale * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
      }, { passive: false });
      stage.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 20 : 4;
        const mv = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
        if (mv) { e.preventDefault(); x += mv[0]; y += mv[1]; draw(); }
        if (e.key === '+' || e.key === '=') zoomTo(scale * 1.1);
        if (e.key === '-') zoomTo(scale / 1.1);
      });
      slider.addEventListener('input', () => {
        zoomTo(Math.exp(Math.log(minS) + Number(slider.value) * (Math.log(maxS) - Math.log(minS))));
      });

      function close(result) {
        ro.disconnect();
        document.removeEventListener('keydown', onKey, true);
        back.remove();
        resolve(result);
      }
      function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(null); } }
      document.addEventListener('keydown', onKey, true);
      back.addEventListener('click', (e) => {
        const z = e.target.closest('[data-zoom]'), f = e.target.closest('[data-fit]');
        if (z) zoomTo(scale * (Number(z.dataset.zoom) > 0 ? 1.15 : 1 / 1.15));
        if (f) fit(f.dataset.fit);
        if (e.target.closest('[data-x]')) close(null);
        if (e.target.closest('[data-ok]')) {
          const outH = Math.round(outW / aspect);
          const r = outW / W;
          const c = document.createElement('canvas');
          c.width = outW; c.height = outH;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, x * r, y * r, iw * scale * r, ih * scale * r);
          try { close(c.toDataURL('image/jpeg', 0.85)); }
          catch (err) { toast("Cette image vient d'un autre site et ne peut pas être recadrée. Importez-la depuis votre appareil.", 'error'); }
        }
      });
      stage.focus();
    });
  }

  /* ================= Authentification ================= */
  function authShell(inner) {
    root.innerHTML = `<div class="auth"><div class="auth-card">
      <div class="auth-logo">${CB.logoFullHTML()}</div><div class="sub">Espace administration</div>
      ${inner}
      <a href="#/" class="link back">← Retour à la boutique</a>
    </div></div>`;
  }
  const logo = () => CB.logoHTML();
  // Pour la facture (fenêtre séparée) : adresse complète de l'image
  const logoUrl = () => new URL('images/logo.png', location.href).href;
  function renderLoading(text) {
    authShell(`<div class="empty" style="padding:24px 0">${ui('lock')}<h3>${esc(text)}</h3></div>`);
  }
  function renderLogin() {
    authShell(`<h2>Connexion</h2>
      <p class="desc">Connectez-vous avec votre compte administrateur Firebase.</p>
      <form id="loginForm" novalidate>
        <div class="field"><label for="em">E-mail</label><input class="input" type="email" id="em" autocomplete="username" required></div>
        <div class="field"><label for="pw">Mot de passe</label><input class="input" type="password" id="pw" autocomplete="current-password" required><span class="err" id="lErr"></span></div>
        <button class="btn btn-block" id="loginBtn">${ui('lock')} Se connecter</button>
      </form>
      <button class="link" id="forgotBtn" style="display:block;margin:14px auto 0">Mot de passe oublié ?</button>`);
    $('#em').focus();
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#loginBtn');
      btn.disabled = true;
      $('#lErr').textContent = '';
      try {
        await FIRE.login($('#em').value.trim(), $('#pw').value);
        // onAuth s'occupe de la suite
      } catch (err) {
        const c = err.code || '';
        $('#lErr').textContent = c.includes('too-many-requests') ? 'Trop de tentatives. Réessayez dans quelques minutes.'
          : c.includes('network') ? 'Pas de connexion internet.' : 'E-mail ou mot de passe incorrect.';
        $('#pw').classList.add('invalid');
        btn.disabled = false;
      }
    });
    $('#forgotBtn').addEventListener('click', async () => {
      const email = $('#em').value.trim();
      if (!email) { $('#lErr').textContent = "Entrez d'abord votre e-mail ci-dessus."; $('#em').focus(); return; }
      try { await FIRE.resetPassword(email); toast('E-mail de réinitialisation envoyé (si ce compte existe).'); }
      catch (err) { $('#lErr').textContent = "Impossible d'envoyer l'e-mail. Vérifiez l'adresse."; }
    });
  }
  function renderDenied() {
    authShell(`<h2>Accès refusé</h2>
      <p class="desc">Le compte <b>${esc(user.email || '')}</b> n'a pas accès à l'administration.</p>
      <button class="btn btn-block" id="outBtn">${ui('logout')} Se déconnecter</button>`);
    $('#outBtn').addEventListener('click', () => FIRE.logout());
  }

  /* ================= Mise en page ================= */
  function render(page) {
    currentPage = page || '';
    if (!FIRE || !authReady) return renderLoading('Connexion à Firebase…');
    if (!user) return renderLogin();
    if (!FIRE.isAdmin(user)) return renderDenied();
    if (!dataReady) return renderLoading('Chargement des données…');
    db().orders = ORDERS;
    const d = db();
    const def = PAGES.find((p) => p[0] === currentPage) || PAGES[0];
    const fn = { '': pageDashboard, produits: pageProducts, commandes: pageOrders, clients: pageClients, categories: pageCategories, parametres: pageSettings }[def[0]];
    const v = fn();
    const newCount = d.orders.filter((o) => o.status === 'nouvelle').length;
    root.innerHTML = `<div class="adm">
      <aside class="adm-side">
        <div class="adm-brand"><span class="logo">${logo()}</span><small>Administration</small></div>
        ${PAGES.map(([k, label, ic]) => `<a href="#admin${k ? '/' + k : ''}" class="adm-link ${k === def[0] ? 'active' : ''}">${ui(ic)}<span>${label}</span>${k === 'commandes' && newCount ? `<span class="count">${newCount}</span>` : ''}</a>`).join('')}
        <div class="spacer"></div>
        <a href="#/" class="adm-link" target="_self">${ui('store')}<span>Voir la boutique</span></a>
        <button class="adm-link" id="logoutBtn">${ui('logout')}<span>Déconnexion</span></button>
      </aside>
      <div class="adm-main">
        <header class="adm-top"><div><h1>${v.title}</h1>${v.sub ? `<p>${v.sub}</p>` : ''}</div><div class="actions">${v.actions || ''}</div></header>
        <div class="adm-content">${v.html}</div>
      </div>
    </div>`;
    $('#logoutBtn').addEventListener('click', async () => { await FIRE.logout(); toast('Déconnecté'); location.hash = '#/'; });
    if (v.mount) v.mount();
  }
  const refresh = () => render(currentPage);

  /* ================= Tableau de bord ================= */
  function pageDashboard() {
    const d = db();
    const orders = d.orders;
    const valid = validOrders();
    const revenue = sum(valid, 'total');
    const delivered = orders.filter((o) => o.status === 'livree');
    const cashed = sum(delivered, 'total');
    const pending = orders.filter((o) => o.status === 'nouvelle').length;
    const avg = valid.length ? revenue / valid.length : 0;
    const active = d.products.filter((p) => p.active !== false).length;
    const low = d.products.filter((p) => p.stock <= 3).sort((a, b) => a.stock - b.stock);
    const stockValue = sum(d.products, (p) => p.price * Math.max(0, p.stock));

    // 14 derniers jours
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const dt = new Date(); dt.setHours(0, 0, 0, 0); dt.setDate(dt.getDate() - i);
      days.push({ dt, key: dt.toDateString(), v: 0, n: 0 });
    }
    valid.forEach((o) => { const x = days.find((k) => k.key === new Date(o.date).toDateString()); if (x) { x.v += o.total; x.n++; } });
    const maxV = Math.max(1, ...days.map((x) => x.v));
    const last14 = sum(days, 'v');

    // Par catégorie
    const byCat = d.categories.map((c) => ({ c, v: sum(valid, (o) => sum(o.items.filter((i) => i.category === c.id), (i) => i.price * i.qty)) }));
    const maxC = Math.max(1, ...byCat.map((x) => x.v));

    // Meilleures ventes
    const agg = {};
    valid.forEach((o) => o.items.forEach((i) => { agg[i.id] = agg[i.id] || { name: i.name, qty: 0, v: 0, id: i.id }; agg[i.id].qty += i.qty; agg[i.id].v += i.qty * i.price; }));
    const top = Object.values(agg).sort((a, b) => b.qty - a.qty).slice(0, 5);

    const html = `
      ${remoteEmpty ? `<div class="panel import-banner">
        <div>${ui('upload')}</div>
        <div class="grow"><b>Votre base Firebase est vide</b><span>Envoyez le catalogue actuel (${d.products.length} articles, 4 catégories et vos paramètres) dans Firebase pour que tous les visiteurs le voient.</span></div>
        <button class="btn btn-sm" id="importBtn">${ui('upload')} Importer le catalogue</button>
      </div>` : ''}
      <div class="kpis">
        <div class="kpi"><span>${ui('trend')} Chiffre d'affaires</span><strong>${money(revenue)}</strong><small>${money(last14)} sur 14 jours</small></div>
        <div class="kpi"><span>${ui('receipt')} Commandes</span><strong>${orders.length}</strong><small>${pending} nouvelle${pending > 1 ? 's' : ''} à traiter</small></div>
        <div class="kpi"><span>${ui('bag')} Panier moyen</span><strong>${money(avg)}</strong><small>Encaissé (livrées) : ${money(cashed)}</small></div>
        <div class="kpi"><span>${ui('box')} Articles en ligne</span><strong>${active}</strong><small>Valeur du stock : ${money(stockValue)}</small></div>
      </div>
      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h3>Ventes des 14 derniers jours</h3><span class="muted" style="font-size:13px">${sum(days, 'n')} commande(s)</span></div>
          <div class="chart">${days.map((x) => `<div class="chart-col" title="${x.dt.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} : ${x.n} commande(s) · ${(x.v).toLocaleString('fr-FR')} ${esc(d.settings.currency)}">
            <div class="chart-bar ${x.v ? '' : 'zero'}" style="height:${x.v ? Math.max(4, (x.v / maxV) * 100) : 2}%"></div><small>${x.dt.getDate()}</small></div>`).join('')}</div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Ventes par catégorie</h3></div>
          ${byCat.map((x) => `<div class="hbar"><div class="hbar-top"><span>${esc(x.c.name)}</span><span>${money(x.v)}</span></div><div class="hbar-track"><div class="hbar-fill" style="width:${(x.v / maxC) * 100}%"></div></div></div>`).join('')}
        </div>
      </div>
      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h3>Dernières commandes</h3><a href="#admin/commandes">Tout voir →</a></div>
          ${orders.length ? `<div class="list-rows">${orders.slice(0, 6).map((o) => `<div class="list-row" style="cursor:pointer" data-order="${esc(o.id)}">
              <div class="grow"><b>${esc(o.customer.name)} · ${esc(o.id)}</b><small>${fmtDate(o.date)} · ${o.items.reduce((s, i) => s + i.qty, 0)} article(s)</small></div>
              ${pill(o.status)}<b style="min-width:90px;text-align:right">${money(o.total)}</b></div>`).join('')}</div>`
        : `<div class="empty" style="padding:30px">${ui('receipt')}<p>Aucune commande pour le moment.<br>Elles apparaîtront ici dès qu'un client commande.</p></div>`}
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Meilleures ventes</h3></div>
          ${top.length ? `<div class="list-rows">${top.map((t, i) => `<div class="list-row"><span class="muted" style="width:18px">${i + 1}</span><div class="grow"><b>${esc(t.name)}</b><small>${t.qty} vendu(s)</small></div><span>${money(t.v)}</span></div>`).join('')}</div>` : '<p class="muted" style="font-size:13.5px">Pas encore de ventes.</p>'}
          <div class="panel-head" style="margin:22px 0 10px"><h3>Stock faible</h3><a href="#admin/produits" data-lowstock>Gérer →</a></div>
          ${low.length ? `<div class="list-rows">${low.slice(0, 6).map((p) => `<div class="list-row"><div class="thumb">${visual(p)}</div><div class="grow"><b>${esc(p.name)}</b><small>${esc(CB.catName(p.category))}</small></div><span class="stock-badge ${p.stock <= 0 ? 'out' : 'low'}">${p.stock <= 0 ? 'Rupture' : p.stock + ' restant(s)'}</span></div>`).join('')}</div>` : '<p class="muted" style="font-size:13.5px">Tous les stocks sont bons.</p>'}
        </div>
      </div>`;
    return {
      title: 'Tableau de bord',
      sub: `Bonjour — ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`,
      actions: `<button class="btn btn-ghost btn-sm" data-new-product>${ui('plus')} Nouvel article</button><a class="btn btn-sm" href="#admin/commandes">${ui('receipt')} Commandes</a>`,
      html,
      mount() {
        $$('[data-order]', root).forEach((r) => r.addEventListener('click', () => orderDetail(r.dataset.order)));
        const ls = $('[data-lowstock]', root); if (ls) ls.addEventListener('click', () => { state.prodStock = 'low'; });
        $('[data-new-product]', root).addEventListener('click', () => productForm(null));
        const imp = $('#importBtn');
        if (imp) imp.addEventListener('click', async () => {
          imp.disabled = true;
          imp.textContent = 'Import en cours…';
          await write(FIRE.importCatalog(), 'Catalogue importé dans Firebase');
          refresh();
        });
      }
    };
  }

  /* ================= Articles ================= */
  function filteredProducts() {
    const q = norm(state.prodQ);
    return db().products.filter((p) => {
      if (state.prodCat && p.category !== state.prodCat) return false;
      if (state.prodStock === 'low' && !(p.stock > 0 && p.stock <= 3)) return false;
      if (state.prodStock === 'out' && p.stock > 0) return false;
      if (state.prodStock === 'hidden' && p.active !== false) return false;
      if (state.prodStock === 'promo' && !(p.oldPrice > p.price)) return false;
      if (q && !norm(p.name + ' ' + p.description).includes(q)) return false;
      return true;
    });
  }
  function productRows() {
    const list = filteredProducts();
    if (!list.length) return `<tr><td colspan="7" class="empty-cell">Aucun article ne correspond.</td></tr>`;
    return list.map((p) => `<tr>
      <td><div class="cell-prod"><div class="thumb">${visual(p)}</div><div><b>${esc(p.name)}</b><small>${p.featured ? '★ Mis en avant · ' : ''}Réf. ${esc(p.id)}</small></div></div></td>
      <td class="nowrap">${esc(CB.catName(p.category))}</td>
      <td class="num">${money(p.price)}${p.oldPrice > p.price ? `<br><small class="muted" style="text-decoration:line-through">${money(p.oldPrice)}</small>` : ''}</td>
      <td class="num"><span class="stock-badge ${p.stock <= 0 ? 'out' : p.stock <= 3 ? 'low' : ''}">${p.stock}</span></td>
      <td><label class="switch" title="Visible sur la boutique"><input type="checkbox" data-toggle="${esc(p.id)}" ${p.active !== false ? 'checked' : ''}><span></span></label></td>
      <td><div class="acts">
        <a class="icon-act" href="#/p/${esc(p.id)}" target="_blank" title="Voir sur la boutique">${ui('eye')}</a>
        <button class="icon-act" data-edit="${esc(p.id)}" title="Modifier">${ui('edit')}</button>
        <button class="icon-act" data-dup="${esc(p.id)}" title="Dupliquer">${ui('copy')}</button>
        <button class="icon-act danger" data-del="${esc(p.id)}" title="Supprimer">${ui('trash')}</button>
      </div></td></tr>`).join('');
  }
  function pageProducts() {
    const d = db();
    return {
      title: 'Articles',
      sub: `${d.products.length} articles · ${d.products.filter((p) => p.stock <= 0).length} en rupture`,
      actions: `<button class="btn btn-ghost btn-sm" id="expProd">${ui('download')} CSV</button><button class="btn btn-sm" data-new-product>${ui('plus')} Nouvel article</button>`,
      html: `
        <div class="toolbar">
          <input class="input" id="pq" placeholder="Rechercher un article…" value="${esc(state.prodQ)}">
          <select class="select" id="pcat"><option value="">Toutes les catégories</option>${d.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>
          <select class="select" id="pstock">
            <option value="">Tous les articles</option><option value="low">Stock faible (≤ 3)</option><option value="out">En rupture</option><option value="promo">En promotion</option><option value="hidden">Masqués</option>
          </select>
          <span class="grow"></span><span class="muted" id="pcount" style="font-size:13px"></span>
        </div>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>Article</th><th>Catégorie</th><th class="num">Prix</th><th class="num">Stock</th><th>En ligne</th><th></th></tr></thead>
          <tbody id="ptbody"></tbody>
        </table></div>`,
      mount() {
        const tb = $('#ptbody');
        const draw = () => { tb.innerHTML = productRows(); $('#pcount').textContent = filteredProducts().length + ' résultat(s)'; };
        $('#pcat').value = state.prodCat;
        $('#pstock').value = state.prodStock;
        draw();
        $('#pq').addEventListener('input', (e) => { state.prodQ = e.target.value; draw(); });
        $('#pcat').addEventListener('change', (e) => { state.prodCat = e.target.value; draw(); });
        $('#pstock').addEventListener('change', (e) => { state.prodStock = e.target.value; draw(); });
        $('[data-new-product]', root).addEventListener('click', () => productForm(null));
        $('#expProd').addEventListener('click', exportProductsCSV);
        tb.addEventListener('change', (e) => {
          const t = e.target.closest('[data-toggle]');
          if (!t) return;
          const p = CB.getProd(t.dataset.toggle);
          p.active = t.checked;
          write(FIRE.saveProduct(p), p.active ? 'Article visible sur la boutique' : 'Article masqué')
            .then((ok) => { if (!ok) { p.active = !t.checked; t.checked = !t.checked; } });
        });
        tb.addEventListener('click', async (e) => {
          const ed = e.target.closest('[data-edit]'), dup = e.target.closest('[data-dup]'), del = e.target.closest('[data-del]');
          if (ed) productForm(CB.getProd(ed.dataset.edit));
          if (dup) {
            const src = CB.getProd(dup.dataset.dup);
            const copy = Object.assign({}, src, { id: 'p' + CB.uid(), name: src.name + ' (copie)', createdAt: Date.now(), active: false });
            if (await write(FIRE.saveProduct(copy), 'Article dupliqué (masqué par défaut)')) {
              db().products.splice(db().products.indexOf(src) + 1, 0, copy);
              CB.save();
              draw();
              productForm(copy);
            }
          }
          if (del) {
            const p = CB.getProd(del.dataset.del);
            if (await confirmBox(`Supprimer définitivement « ${esc(p.name)} » ? Cette action est irréversible.`, { okText: 'Supprimer' })) {
              if (await write(FIRE.deleteProduct(p.id))) {
                db().products = db().products.filter((x) => x.id !== p.id);
                CB.save();
                toast('Article supprimé');
                refresh();
              }
            }
          }
        });
      }
    };
  }
  function exportProductsCSV() {
    const d = db();
    const rows = [['Référence', 'Nom', 'Catégorie', 'Prix', 'Ancien prix', 'Stock', 'En ligne', 'Mis en avant', 'Description']];
    d.products.forEach((p) => rows.push([p.id, p.name, CB.catName(p.category), p.price, p.oldPrice || '', p.stock, p.active !== false ? 'oui' : 'non', p.featured ? 'oui' : 'non', p.description]));
    download(`articles-${today()}.csv`, '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\n'), 'text/csv;charset=utf-8');
  }

  function productForm(p) {
    const d = db();
    const isNew = !p;
    const data = p ? Object.assign({}, p) : { id: '', name: '', category: state.prodCat || d.categories[0].id, price: '', oldPrice: '', stock: 10, description: '', image: '', icon: '', featured: false, active: true };
    let img = data.image || '';
    const iconOptions = Object.keys(CB.ICONS).map((k) => `<option value="${k}" ${data.icon === k ? 'selected' : ''}>${esc(CB.ICON_LABELS[k] || k)}</option>`).join('');
    const m = modal({
      title: isNew ? 'Nouvel article' : 'Modifier l’article',
      wide: true,
      body: `<form id="pf" class="form-grid" novalidate>
        <div class="field span-2"><label>Photo</label>
          <div class="img-drop">
            <div class="thumb" id="pfThumb"></div>
            <div class="img-actions">
              <div class="btns">
                <label class="btn btn-ghost btn-sm" style="cursor:pointer">${ui('upload')} Importer une photo<input type="file" accept="image/*" id="pfFile" hidden></label>
                <button type="button" class="btn btn-ghost btn-sm" id="pfCrop">${ui('crop')} Recadrer</button>
                <button type="button" class="btn btn-ghost btn-sm" id="pfRemove">${ui('trash')} Retirer</button>
              </div>
              <input class="input" id="pfUrl" placeholder="…ou collez l'adresse (URL) d'une image" value="${img.startsWith('data:') ? '' : esc(img)}">
              <span class="hint" style="font-size:12px;color:var(--muted)">Après l'import, placez et zoomez la photo dans le cadre carré. Sans photo, une illustration est affichée.</span>
            </div>
          </div>
        </div>
        <div class="field span-2"><label for="pfName">Nom de l'article *</label><input class="input" id="pfName" name="name" value="${esc(data.name)}" required><span class="err"></span></div>
        <div class="field"><label for="pfCat">Catégorie *</label><select class="select" id="pfCat" name="category">${d.categories.map((c) => `<option value="${esc(c.id)}" ${c.id === data.category ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="pfIcon">Illustration (si pas de photo)</label><select class="select" id="pfIcon" name="icon"><option value="">Par défaut de la catégorie</option>${iconOptions}</select></div>
        <div class="field"><label for="pfPrice">Prix de vente (${esc(d.settings.currency)}) *</label><input class="input" id="pfPrice" name="price" type="number" min="0" step="0.01" value="${esc(data.price)}"><span class="err"></span></div>
        <div class="field"><label for="pfOld">Ancien prix (promo)</label><input class="input" id="pfOld" name="oldPrice" type="number" min="0" step="0.01" value="${esc(data.oldPrice || '')}" placeholder="Laisser vide si pas de promo"><span class="err"></span></div>
        <div class="field"><label for="pfStock">Stock disponible *</label><input class="input" id="pfStock" name="stock" type="number" min="0" step="1" value="${esc(data.stock)}"><span class="err"></span></div>
        <div class="field" style="justify-content:flex-end;gap:12px">
          <label class="check"><input type="checkbox" name="active" ${data.active !== false ? 'checked' : ''}> Visible sur la boutique</label>
          <label class="check"><input type="checkbox" name="featured" ${data.featured ? 'checked' : ''}> Mettre en avant sur l'accueil</label>
        </div>
        <div class="field span-2"><label for="pfDesc">Description</label><textarea class="input" id="pfDesc" name="description" rows="4">${esc(data.description)}</textarea></div>
      </form>`,
      foot: `<button class="btn btn-ghost" data-close>Annuler</button><button class="btn" id="pfSave">${ui('check')} Enregistrer</button>`
    });
    const thumb = $('#pfThumb', m);
    const drawThumb = () => {
      thumb.innerHTML = visual({ name: $('#pfName', m).value, image: img, category: $('#pfCat', m).value, icon: $('#pfIcon', m).value });
    };
    const cropBtn = $('#pfCrop', m);
    const syncCrop = () => { cropBtn.disabled = !img; };
    drawThumb();
    syncCrop();
    $('#pfCat', m).addEventListener('change', drawThumb);
    $('#pfIcon', m).addEventListener('change', drawThumb);
    // Photo du produit : cadre carré (comme sur les cartes de la boutique), 900 × 900 px
    $('#pfFile', m).addEventListener('change', async (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      const out = await cropImage(f, { aspect: 1, outW: 900, title: 'Placer la photo de l’article' });
      if (out) { img = out; $('#pfUrl', m).value = ''; drawThumb(); syncCrop(); }
    });
    cropBtn.addEventListener('click', async () => {
      if (!img) return;
      const out = await cropImage(img, { aspect: 1, outW: 900, title: 'Placer la photo de l’article' });
      if (out) { img = out; $('#pfUrl', m).value = ''; drawThumb(); }
    });
    $('#pfUrl', m).addEventListener('change', (e) => { img = e.target.value.trim(); drawThumb(); syncCrop(); });
    $('#pfRemove', m).addEventListener('click', () => { img = ''; $('#pfUrl', m).value = ''; drawThumb(); syncCrop(); });
    if (isNew) $('#pfName', m).focus();

    $('#pfSave', m).addEventListener('click', async (ev) => {
      const saveBtn = ev.currentTarget;
      const f = $('#pf', m);
      const v = {
        name: f.name.value.trim(),
        category: f.category.value,
        icon: f.icon.value,
        price: parseFloat(f.price.value),
        oldPrice: parseFloat(f.oldPrice.value) || 0,
        stock: parseInt(f.stock.value, 10),
        description: f.description.value.trim(),
        active: f.active.checked,
        featured: f.featured.checked,
        image: img
      };
      const errs = {};
      if (!v.name) errs.name = 'Le nom est obligatoire.';
      if (!(v.price >= 0)) errs.price = 'Prix invalide.';
      if (v.oldPrice && v.oldPrice <= v.price) errs.oldPrice = "L'ancien prix doit être supérieur au prix de vente.";
      if (!(v.stock >= 0)) errs.stock = 'Stock invalide.';
      $$('.field', f).forEach((fl) => {
        const inp = $('input[name],select[name],textarea[name]', fl);
        const er = $('.err', fl);
        if (!inp || !er) return;
        inp.classList.toggle('invalid', !!errs[inp.name]);
        er.textContent = errs[inp.name] || '';
      });
      if (Object.keys(errs).length) return;

      saveBtn.disabled = true;
      if (isNew) {
        const np = Object.assign({ id: 'p' + CB.uid(), createdAt: Date.now() }, v);
        if (!(await write(FIRE.saveProduct(np), 'Article ajouté'))) { saveBtn.disabled = false; return; }
        db().products.unshift(np);
      } else {
        const target = CB.getProd(p.id);
        const next = Object.assign({}, target, v);
        if (!(await write(FIRE.saveProduct(next), 'Article enregistré'))) { saveBtn.disabled = false; return; }
        Object.assign(target, v);
      }
      CB.save();
      closeModal();
      if (currentPage === 'produits' || currentPage === '') refresh();
    });
  }

  /* ================= Commandes ================= */
  // Le stock est retiré quand la commande est confirmée (ou expédiée / livrée),
  // et remis en stock si elle est annulée ou repasse en « Nouvelle ».
  const TAKES_STOCK = ['confirmee', 'expediee', 'livree'];
  function stockDeltas(o, sign) {
    return o.items.filter((i) => CB.getProd(i.id)).map((i) => ({ id: i.id, delta: sign * i.qty }));
  }
  async function setStatus(o, s, extra = {}) {
    if (o.status === s && !Object.keys(extra).length) return true;
    const needs = TAKES_STOCK.includes(s);
    let deltas = [];
    let deducted = !!o.stockDeducted;
    if (needs && !deducted) { deltas = stockDeltas(o, -1); deducted = true; }
    if (!needs && deducted) { deltas = stockDeltas(o, +1); deducted = false; }
    const history = (o.history || []).concat(o.status !== s ? [{ status: s, at: new Date().toISOString() }] : []);
    const patch = Object.assign({ status: s, stockDeducted: deducted, history }, extra);
    const msg = o.status === s ? 'Commande enregistrée'
      : `Commande ${o.id} : ${statusLabel(s)}${deltas.length ? (deltas[0].delta < 0 ? ' (stock retiré)' : ' (remis en stock)') : ''}`;
    const ok = await write(FIRE.updateOrderAndStock(o.id, patch, deltas), msg);
    if (ok) {
      deltas.forEach(({ id, delta }) => { const p = CB.getProd(id); if (p) p.stock += delta; });
      Object.assign(o, patch);
      CB.save();
    }
    return ok;
  }
  function filteredOrders() {
    const q = norm(state.ordQ);
    return db().orders.filter((o) => {
      if (state.ordStatus && o.status !== state.ordStatus) return false;
      if (q && !norm(`${o.id} ${o.customer.name} ${o.customer.phone} ${o.customer.city}`).includes(q)) return false;
      return true;
    });
  }
  const statusSelect = (o) => `<select class="select status-select st-${esc(o.status)}" data-status="${esc(o.id)}">${STATUSES.map(([k, l]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  function orderRows() {
    const list = filteredOrders();
    if (!list.length) return `<tr><td colspan="7" class="empty-cell">${db().orders.length ? 'Aucune commande ne correspond.' : 'Aucune commande pour le moment.'}</td></tr>`;
    return list.map((o) => `<tr>
      <td class="nowrap"><b style="font-weight:500">${esc(o.id)}</b><br><small class="muted">${fmtDate(o.date)}</small></td>
      <td><b style="font-weight:500">${esc(o.customer.name)}</b><br><small class="muted">${esc(o.customer.city)}</small></td>
      <td class="nowrap"><a href="tel:${esc(o.customer.phone)}">${esc(o.customer.phone)}</a></td>
      <td class="num">${o.items.reduce((s, i) => s + i.qty, 0)}</td>
      <td class="num"><b style="font-weight:500">${money(o.total)}</b></td>
      <td>${statusSelect(o)}</td>
      <td><div class="acts">
        <button class="icon-act" data-view="${esc(o.id)}" title="Détails">${ui('eye')}</button>
        <button class="icon-act" data-print="${esc(o.id)}" title="Imprimer la facture">${ui('print')}</button>
        <button class="icon-act danger" data-delorder="${esc(o.id)}" title="Supprimer">${ui('trash')}</button>
      </div></td></tr>`).join('');
  }
  function pageOrders() {
    const d = db();
    const counts = Object.fromEntries(STATUSES.map(([k]) => [k, d.orders.filter((o) => o.status === k).length]));
    return {
      title: 'Commandes',
      sub: `${d.orders.length} commande(s) · ${money(sum(validOrders(), 'total'))} hors annulations`,
      actions: `<button class="btn btn-ghost btn-sm" id="expOrd">${ui('download')} Exporter CSV</button>`,
      html: `
        <div class="tabs" id="otabs">
          <button class="tab ${!state.ordStatus ? 'active' : ''}" data-tab="">Toutes<em>${d.orders.length}</em></button>
          ${STATUSES.map(([k, l]) => `<button class="tab ${state.ordStatus === k ? 'active' : ''}" data-tab="${k}">${l}<em>${counts[k]}</em></button>`).join('')}
        </div>
        <div class="toolbar"><input class="input" id="oq" placeholder="N°, nom, téléphone, ville…" value="${esc(state.ordQ)}"></div>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>Commande</th><th>Client</th><th>Téléphone</th><th class="num">Articles</th><th class="num">Total</th><th>Statut</th><th></th></tr></thead>
          <tbody id="otbody"></tbody>
        </table></div>`,
      mount() {
        const tb = $('#otbody');
        const draw = () => { tb.innerHTML = orderRows(); };
        draw();
        $('#oq').addEventListener('input', (e) => { state.ordQ = e.target.value; draw(); });
        $('#otabs').addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (!t) return; state.ordStatus = t.dataset.tab; refresh(); });
        $('#expOrd').addEventListener('click', exportOrdersCSV);
        tb.addEventListener('change', async (e) => {
          const s = e.target.closest('[data-status]');
          if (!s) return;
          const o = db().orders.find((x) => x.id === s.dataset.status);
          s.disabled = true;
          await setStatus(o, s.value);
          refresh();
        });
        tb.addEventListener('click', async (e) => {
          const v = e.target.closest('[data-view]'), pr = e.target.closest('[data-print]'), del = e.target.closest('[data-delorder]');
          if (v) orderDetail(v.dataset.view);
          if (pr) printInvoice(db().orders.find((x) => x.id === pr.dataset.print));
          if (del) deleteOrder(del.dataset.delorder);
        });
      }
    };
  }
  async function deleteOrder(id) {
    const o = db().orders.find((x) => x.id === id);
    if (!o) return;
    // Une commande confirmée/expédiée (pas livrée) a retiré du stock : on le remet
    const restock = !!o.stockDeducted && o.status !== 'livree';
    if (!(await confirmBox(`Supprimer définitivement la commande <b>${esc(o.id)}</b> de ${esc(o.customer.name)} ? Cette action est irréversible.${restock ? '<br><br><span class="muted">Les quantités seront remises en stock.</span>' : ''}`, { okText: 'Supprimer' }))) return;
    const deltas = restock ? stockDeltas(o, +1) : [];
    if (await write(FIRE.deleteOrders([id], deltas), 'Commande supprimée')) {
      deltas.forEach(({ id: pid, delta }) => { const p = CB.getProd(pid); if (p) p.stock += delta; });
      CB.save();
    }
    // la liste se met à jour toute seule (temps réel)
  }
  function exportOrdersCSV() {
    const rows = [['N°', 'Date', 'Statut', 'Client', 'Téléphone', 'Ville', 'Adresse', 'E-mail', 'Articles', 'Sous-total', 'Livraison', 'Total', 'Remarque client', 'Note interne']];
    db().orders.forEach((o) => rows.push([o.id, fmtDate(o.date), statusLabel(o.status), o.customer.name, o.customer.phone, o.customer.city, o.customer.address, o.customer.email || '', o.items.map((i) => `${i.qty} x ${i.name}`).join(' | '), o.subtotal, o.shipping, o.total, o.note || '', o.adminNote || '']));
    download(`commandes-${today()}.csv`, '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\n'), 'text/csv;charset=utf-8');
  }
  function orderDetail(id) {
    const o = db().orders.find((x) => x.id === id);
    if (!o) return;
    const c = o.customer;
    const wa = phoneIntl(c.phone);
    const m = modal({
      title: `Commande ${esc(o.id)} ${pill(o.status)}`,
      wide: true,
      body: `
        <div class="detail-grid">
          <div class="box"><h4>Client</h4><p><b style="font-weight:500">${esc(c.name)}</b><br>
            <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>${c.email ? `<br><a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}</p></div>
          <div class="box"><h4>Livraison</h4><p>${esc(c.address)}<br>${esc(c.city)}</p></div>
          <div class="box"><h4>Commande</h4><p>${fmtDate(o.date)}<br>${esc(o.payment)}</p></div>
          <div class="box"><h4>Remarque du client</h4><p>${o.note ? esc(o.note) : '<span class="muted">—</span>'}</p></div>
        </div>
        <div class="tbl-wrap" style="margin-bottom:16px"><table class="tbl">
          <thead><tr><th>Article</th><th>Catégorie</th><th class="num">Prix</th><th class="num">Qté</th><th class="num">Total</th></tr></thead>
          <tbody>${o.items.map((i) => `<tr><td>${esc(i.name)}</td><td>${esc(CB.catName(i.category))}</td><td class="num">${money(i.price)}</td><td class="num">${i.qty}</td><td class="num">${money(i.price * i.qty)}</td></tr>`).join('')}
            <tr><td colspan="4" class="num muted">Sous-total</td><td class="num">${money(o.subtotal)}</td></tr>
            <tr><td colspan="4" class="num muted">Livraison</td><td class="num">${o.shipping ? money(o.shipping) : 'Offerte'}</td></tr>
            <tr><td colspan="4" class="num"><b style="font-weight:600">Total</b></td><td class="num"><b style="font-weight:600">${money(o.total)}</b></td></tr>
          </tbody></table></div>
        <div class="form-grid">
          <div class="field"><label>Statut</label>${statusSelect(o).replace('status-select', 'status-select-lg')}</div>
          <div class="field"><label>Historique</label><div class="muted" style="font-size:13px">${(o.history || []).map((h) => `${statusLabel(h.status)} — ${fmtDate(h.at)}`).join('<br>')}</div></div>
          <div class="field span-2"><label for="adminNote">Note interne (visible seulement par vous)</label><textarea class="input" id="adminNote" rows="3">${esc(o.adminNote || '')}</textarea></div>
        </div>`,
      foot: `${wa ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}?text=${encodeURIComponent(`Bonjour ${c.name}, ici ${db().settings.shopName}. Nous vous contactons au sujet de votre commande ${o.id}.`)}">${ui('chat')} WhatsApp</a>` : ''}
        <a class="btn btn-ghost" href="tel:${esc(c.phone)}">${ui('phone')} Appeler</a>
        <button class="btn btn-ghost" id="odPrint">${ui('print')} Facture</button>
        <button class="btn" id="odSave">${ui('check')} Enregistrer</button>`
    });
    const sel = $('[data-status]', m);
    sel.classList.add('select');
    sel.style.cssText = 'height:44px;border-radius:10px;border:1px solid var(--line)';
    $('#odPrint', m).addEventListener('click', () => printInvoice(o));
    $('#odSave', m).addEventListener('click', async (ev) => {
      ev.currentTarget.disabled = true;
      const ok = await setStatus(o, sel.value, { adminNote: $('#adminNote', m).value.trim() });
      if (!ok) { ev.currentTarget.disabled = false; return; }
      closeModal();
      refresh();
    });
  }
  function printInvoice(o) {
    if (!o) return;
    const s = db().settings;
    const w = window.open('', '_blank');
    if (!w) return toast('Autorisez les fenêtres pop-up pour imprimer', 'error');
    const cur = esc(s.currency);
    const fm = (n) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' ' + cur;
    w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Facture ${esc(o.id)}</title>
      <style>body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#22201C;max-width:760px;margin:40px auto;padding:0 24px;font-size:14px}
      h1{font-weight:300;letter-spacing:.3em;font-size:20px;margin:0}h1 b{font-weight:600}.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #E7E1D7;padding-bottom:20px;margin-bottom:24px}
      .muted{color:#7B7468}table{width:100%;border-collapse:collapse;margin:24px 0}th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#7B7468;border-bottom:1px solid #E7E1D7;padding:8px}
      td{padding:10px 8px;border-bottom:1px solid #F0ECE5}.r{text-align:right}.cols{display:flex;gap:40px}.tot td{border:0;padding:4px 8px}.grand td{font-size:17px;font-weight:600;border-top:1px solid #22201C;padding-top:10px}
      .foot{margin-top:48px;text-align:center;color:#7B7468;font-size:12px}</style></head><body>
      <div class="top"><div><img src="${esc(logoUrl())}" alt="${esc(s.shopName)}" style="height:84px;display:block"><div class="muted" style="margin-top:6px">${esc(s.slogan || '')}</div>
        <div class="muted" style="margin-top:10px;font-size:12.5px">${[s.address, s.phone, s.email].filter(Boolean).map(esc).join('<br>')}</div></div>
        <div style="text-align:right"><div style="font-size:18px;font-weight:500">Facture</div><div>${esc(o.id)}</div><div class="muted">${fmtDate(o.date, false)}</div></div></div>
      <div class="cols"><div><div class="muted" style="font-size:11px;text-transform:uppercase;letter-spacing:.06em">Client</div><b>${esc(o.customer.name)}</b><br>${esc(o.customer.phone)}<br>${esc(o.customer.address)}<br>${esc(o.customer.city)}</div>
        <div><div class="muted" style="font-size:11px;text-transform:uppercase;letter-spacing:.06em">Paiement</div>${esc(o.payment)}<br>Statut : ${esc(statusLabel(o.status))}</div></div>
      <table><thead><tr><th>Article</th><th class="r">Prix unit.</th><th class="r">Qté</th><th class="r">Total</th></tr></thead><tbody>
      ${o.items.map((i) => `<tr><td>${esc(i.name)}<br><span class="muted" style="font-size:12px">${esc(CB.catName(i.category))}</span></td><td class="r">${fm(i.price)}</td><td class="r">${i.qty}</td><td class="r">${fm(i.price * i.qty)}</td></tr>`).join('')}
      </tbody></table>
      <table style="width:300px;margin-left:auto"><tbody>
        <tr class="tot"><td>Sous-total</td><td class="r">${fm(o.subtotal)}</td></tr>
        <tr class="tot"><td>Livraison</td><td class="r">${o.shipping ? fm(o.shipping) : 'Offerte'}</td></tr>
        <tr class="grand"><td>Total</td><td class="r">${fm(o.total)}</td></tr></tbody></table>
      <div class="foot">Merci pour votre confiance — ${esc(s.shopName)}</div>
      <script>window.onload=function(){window.print()}<\/script></body></html>`);
    w.document.close();
  }

  /* ================= Clients ================= */
  function clientsList() {
    const map = {};
    db().orders.forEach((o) => {
      const k = o.customer.phone.replace(/\D/g, '') || o.customer.name;
      const c = map[k] || (map[k] = { name: o.customer.name, phone: o.customer.phone, city: o.customer.city, email: o.customer.email, orders: 0, total: 0, last: o.date });
      c.orders++;
      if (o.status !== 'annulee') c.total += o.total;
      if (o.date > c.last) { c.last = o.date; c.name = o.customer.name; c.city = o.customer.city; }
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }
  function pageClients() {
    const all = clientsList();
    const rows = () => {
      const q = norm(state.cliQ);
      const list = all.filter((c) => !q || norm(`${c.name} ${c.phone} ${c.city}`).includes(q));
      if (!list.length) return `<tr><td colspan="6" class="empty-cell">${all.length ? 'Aucun client ne correspond.' : 'Vos clients apparaîtront ici après leur première commande.'}</td></tr>`;
      return list.map((c) => `<tr>
        <td><b style="font-weight:500">${esc(c.name)}</b>${c.email ? `<br><small class="muted">${esc(c.email)}</small>` : ''}</td>
        <td class="nowrap"><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></td>
        <td>${esc(c.city)}</td>
        <td class="num">${c.orders}</td>
        <td class="num"><b style="font-weight:500">${money(c.total)}</b></td>
        <td class="nowrap muted">${fmtDate(c.last, false)}</td></tr>`).join('');
    };
    return {
      title: 'Clients',
      sub: `${all.length} client(s)`,
      actions: `<button class="btn btn-ghost btn-sm" id="expCli">${ui('download')} Exporter CSV</button>`,
      html: `<div class="toolbar"><input class="input" id="cq" placeholder="Nom, téléphone, ville…" value="${esc(state.cliQ)}"></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Client</th><th>Téléphone</th><th>Ville</th><th class="num">Commandes</th><th class="num">Total dépensé</th><th>Dernière commande</th></tr></thead><tbody id="ctbody"></tbody></table></div>`,
      mount() {
        $('#ctbody').innerHTML = rows();
        $('#cq').addEventListener('input', (e) => { state.cliQ = e.target.value; $('#ctbody').innerHTML = rows(); });
        $('#expCli').addEventListener('click', () => {
          const r = [['Nom', 'Téléphone', 'Ville', 'E-mail', 'Commandes', 'Total dépensé', 'Dernière commande']];
          all.forEach((c) => r.push([c.name, c.phone, c.city, c.email || '', c.orders, c.total, fmtDate(c.last, false)]));
          download(`clients-${today()}.csv`, '﻿' + r.map((x) => x.map(csvCell).join(';')).join('\n'), 'text/csv;charset=utf-8');
        });
      }
    };
  }

  /* ================= Catégories ================= */
  function pageCategories() {
    const d = db();
    return {
      title: 'Catégories',
      sub: 'Les 4 univers affichés sur la page d’accueil',
      html: `<div class="cat-admin">${d.categories.map((c) => {
        const n = d.products.filter((p) => p.category === c.id).length;
        return `<form class="panel" data-cat="${esc(c.id)}">
          <div class="preview" style="background:${esc(c.tint)}">${icon(c.icon)}<img src="${esc(CB.catPhoto(c))}" alt=""></div>
          <div class="field"><label>Nom</label><input class="input" name="name" value="${esc(c.name)}" required></div>
          <div class="field"><label>Description courte</label><input class="input" name="tagline" value="${esc(c.tagline)}"></div>
          <div class="field"><label>Couleur de fond</label><div class="color-row"><input type="color" name="tint" value="${esc(c.tint)}"><span class="muted" style="font-size:13px">${n} article(s) dans cette catégorie</span></div></div>
          <div class="field"><label>Image de la tuile</label><div class="btns" style="display:flex;gap:8px;flex-wrap:wrap">
            <label class="btn btn-ghost btn-sm" style="cursor:pointer">${ui('upload')} Importer<input type="file" accept="image/*" name="file" hidden></label>
            <button type="button" class="btn btn-ghost btn-sm" data-rmimg>${ui('image')} Photo par défaut</button></div></div>
          <button class="btn btn-sm btn-block">${ui('check')} Enregistrer</button>
        </form>`;
      }).join('')}</div>`,
      mount() {
        $$('[data-cat]', root).forEach((f) => {
          const c = CB.getCat(f.dataset.cat);
          let img = c.image || '';
          const prev = $('.preview', f);
          const draw = () => { prev.style.background = f.tint.value; const src = img || CB.catPhoto({ id: c.id }); prev.innerHTML = icon(c.icon) + (src ? `<img src="${esc(src)}" alt="">` : ''); };
          f.tint.addEventListener('input', draw);
          // Tuile de catégorie : même format que sur l'accueil (405 × 310)
          f.file.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            e.target.value = '';
            if (!file) return;
            const out = await cropImage(file, { aspect: 405 / 310, outW: 1000, title: `Placer la photo « ${c.name} »` });
            if (out) { img = out; draw(); }
          });
          $('[data-rmimg]', f).addEventListener('click', () => { img = ''; draw(); });
          f.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!f.name.value.trim()) return toast('Le nom est obligatoire', 'error');
            const next = Object.assign({}, c, { name: f.name.value.trim(), tagline: f.tagline.value.trim(), tint: f.tint.value, image: img, order: db().categories.indexOf(c) });
            if (await write(FIRE.saveCategory(next), `Catégorie « ${next.name} » enregistrée`)) {
              Object.assign(c, next);
              CB.save();
              CB.renderChrome();
            }
          });
        });
      }
    };
  }

  /* ================= Paramètres ================= */
  function pageSettings() {
    const s = db().settings;
    const f = (name, label, opts = {}) => `<div class="field ${opts.span ? 'span-2' : ''}"><label for="set-${name}">${label}</label>
      <input class="input" id="set-${name}" name="${name}" type="${opts.type || 'text'}" ${opts.step ? `step="${opts.step}" min="0"` : ''} value="${esc(s[name])}" placeholder="${esc(opts.ph || '')}">${opts.hint ? `<span class="hint">${opts.hint}</span>` : ''}</div>`;
    return {
      title: 'Paramètres',
      sub: 'Informations de la boutique, livraison, sécurité et sauvegardes',
      html: `<div class="set-grid">
        <form class="panel" id="shopForm">
          <div class="panel-head"><h3>Boutique</h3></div>
          <div class="form-grid">
            ${f('shopName', 'Nom de la boutique', { span: true })}
            ${f('slogan', 'Slogan', { span: true })}
            ${f('phone', 'Téléphone', { ph: '+216 …' })}
            ${f('email', 'E-mail', { type: 'email' })}
            ${f('address', 'Adresse', { span: true })}
            ${f('whatsapp', 'Numéro WhatsApp (avec indicatif)', { ph: 'ex. 21620123456', hint: 'Permet au client d’envoyer sa commande sur votre WhatsApp.' })}
            ${f('phonePrefix', 'Indicatif pays des clients', { ph: '216', hint: 'Utilisé pour contacter les clients sur WhatsApp.' })}
          </div>
          <button class="btn btn-sm">${ui('check')} Enregistrer</button>
        </form>
        <form class="panel" id="salesForm">
          <div class="panel-head"><h3>Ventes & livraison</h3></div>
          <div class="form-grid">
            ${f('currency', 'Devise', { ph: 'DT' })}
            ${f('shippingFee', 'Frais de livraison', { type: 'number', step: '0.01' })}
            ${f('freeShippingFrom', 'Livraison gratuite dès', { type: 'number', step: '0.01', hint: 'Mettez 0 pour désactiver.' })}
            ${f('announcement', 'Bandeau d’annonce (haut du site)', { span: true, hint: 'Laissez vide pour masquer le bandeau.' })}
          </div>
          <button class="btn btn-sm">${ui('check')} Enregistrer</button>
        </form>
        <div class="panel">
          <div class="panel-head"><h3>Compte administrateur</h3></div>
          <p style="font-size:14px;margin-bottom:6px">Connecté avec <b style="font-weight:500">${esc((user && user.email) || '')}</b></p>
          <p class="muted" style="font-size:13.5px;margin-bottom:14px">Pour changer de mot de passe, recevez un lien de réinitialisation par e-mail.</p>
          <button class="btn btn-sm" id="pwResetBtn">${ui('lock')} Changer le mot de passe</button>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Sauvegarde des données</h3><span class="muted" style="font-size:12.5px">Firebase</span></div>
          <p class="muted" style="font-size:13.5px;margin-bottom:14px">Téléchargez régulièrement une sauvegarde complète (articles, photos, commandes, réglages).</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm" id="backupBtn">${ui('download')} Télécharger la sauvegarde</button>
            <label class="btn btn-ghost btn-sm" style="cursor:pointer">${ui('upload')} Restaurer<input type="file" accept="application/json,.json" id="restoreFile" hidden></label>
          </div>
          <div class="panel-head" style="margin:26px 0 10px"><h3 style="color:var(--danger)">Zone sensible</h3></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-ghost btn-sm" id="clearOrders">${ui('trash')} Supprimer toutes les commandes</button>
            <button class="btn btn-ghost btn-sm" id="resetAll">${ui('alert')} Réinitialiser le catalogue de démo</button>
          </div>
        </div>
      </div>`,
      mount() {
        const saveFields = (form, numeric = []) => async (e) => {
          e.preventDefault();
          const next = Object.assign({}, db().settings);
          $$('input[name]', form).forEach((i) => { next[i.name] = numeric.includes(i.name) ? Math.max(0, parseFloat(i.value) || 0) : i.value.trim(); });
          if (!next.shopName) next.shopName = 'CASA BELHADJ';
          if (await write(FIRE.saveSettings(next), 'Paramètres enregistrés')) {
            Object.assign(db().settings, next);
            CB.save();
            CB.renderChrome();
            refresh();
          }
        };
        $('#shopForm').addEventListener('submit', saveFields($('#shopForm')));
        $('#salesForm').addEventListener('submit', saveFields($('#salesForm'), ['shippingFee', 'freeShippingFrom']));
        $('#pwResetBtn').addEventListener('click', async () => {
          try { await FIRE.resetPassword(user.email); toast(`Lien envoyé à ${user.email}`); }
          catch (e) { toast(fireError(e), 'error'); }
        });
        $('#backupBtn').addEventListener('click', () => {
          const d = db();
          const backup = { version: 2, date: new Date().toISOString(), settings: d.settings, categories: d.categories, products: d.products, orders: ORDERS };
          download(`sauvegarde-casa-belhadj-${today()}.json`, JSON.stringify(backup, null, 1), 'application/json');
        });
        $('#restoreFile').addEventListener('change', async (e) => {
          const file = e.target.files[0];
          e.target.value = '';
          if (!file) return;
          let data;
          try {
            data = JSON.parse(await file.text());
            if (!data || !Array.isArray(data.products) || !Array.isArray(data.categories)) throw new Error('format');
          } catch (x) { return toast('Fichier de sauvegarde invalide', 'error'); }
          if (!(await confirmBox('Remplacer <b>toutes</b> les données Firebase (articles, catégories, paramètres et commandes) par cette sauvegarde ?', { okText: 'Restaurer' }))) return;
          const orders = Array.isArray(data.orders) ? data.orders : [];
          const maxNo = Math.max(1000, ...orders.map((o) => parseInt(String(o.id).replace(/\D/g, ''), 10) || 0));
          const settings = Object.assign({}, db().settings, data.settings);
          if (await write(FIRE.replaceAll({ settings, categories: data.categories, products: data.products, orders, nextOrder: maxNo + 1 }, { replaceOrders: true }), 'Sauvegarde restaurée')) {
            CB.setDB(Object.assign(db(), { settings, categories: data.categories, products: data.products }));
            remoteEmpty = !data.products.length;
            refresh();
          }
        });
        $('#clearOrders').addEventListener('click', async () => {
          const n = ORDERS.length;
          if (!n) return toast('Aucune commande à supprimer');
          if (!(await confirmBox(`Supprimer définitivement les <b>${n}</b> commande(s) ? Cette action est irréversible (pensez à télécharger une sauvegarde avant).`, { okText: 'Tout supprimer' }))) return;
          await write(FIRE.deleteOrders(ORDERS.map((o) => o.id)), 'Commandes supprimées');
        });
        $('#resetAll').addEventListener('click', async () => {
          if (!(await confirmBox('Remettre le catalogue de démonstration ? Vos articles et catégories actuels seront remplacés (les commandes et paramètres sont conservés).', { okText: 'Réinitialiser' }))) return;
          const fresh = CB.seed(db().settings);
          if (await write(FIRE.replaceAll({ settings: fresh.settings, categories: fresh.categories, products: fresh.products }), 'Catalogue réinitialisé')) {
            CB.setDB(Object.assign(db(), { categories: fresh.categories, products: fresh.products }));
            refresh();
          }
        });
      }
    };
  }

  CB.admin = { render };
})();
