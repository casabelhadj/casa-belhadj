/* CASA BELHADJ — connexion Firebase (Firestore + Authentication)
   Ce fichier est un module : il charge Firebase puis expose window.CBFire
   et déclenche l'événement "cb-fire-ready" pour app.js et admin.js. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  writeBatch, runTransaction, onSnapshot, query, orderBy, increment
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';

// Configuration publique de l'application web (pas un secret)
const firebaseConfig = {
  apiKey: 'AIzaSyCVfsVM9hyNxoxtIIfopjli0x3Z1m3ukqQ',
  authDomain: 'casa-belhadj.firebaseapp.com',
  projectId: 'casa-belhadj',
  storageBucket: 'casa-belhadj.firebasestorage.app',
  messagingSenderId: '1063374003563',
  appId: '1:1063374003563:web:dae2f0cdd52eba1995c02e'
};

// Seuls ces comptes peuvent ouvrir l'administration (mêmes valeurs que dans firestore.rules)
const ADMIN_UIDS = [
  'fhAyzNXl2pf8ulJ9bcy99XgYLhj2',
  'z3G3Go7EbsNpQucKJPGvmGEnpDT2'
];

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const SETTINGS_DOC = doc(db, 'settings', 'shop');
const COUNTER_DOC = doc(db, 'counters', 'orders');
const clean = (o) => JSON.parse(JSON.stringify(o)); // retire les undefined

/* ---------- Catalogue (lecture publique) ---------- */
async function loadCatalog() {
  const [s, cats, prods] = await Promise.all([
    getDoc(SETTINGS_DOC),
    getDocs(collection(db, 'categories')),
    getDocs(collection(db, 'products'))
  ]);
  return {
    settings: s.exists() ? s.data() : null,
    categories: cats.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    products: prods.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  };
}

/* ---------- Écritures admin ---------- */
const saveProduct = (p) => { const { id, ...data } = p; return setDoc(doc(db, 'products', id), clean(data)); };
const deleteProduct = (id) => deleteDoc(doc(db, 'products', id));
const saveCategory = (c) => { const { id, ...data } = c; return setDoc(doc(db, 'categories', id), clean(data)); };
const saveSettings = (s) => { const { adminHash, ...data } = s; return setDoc(SETTINGS_DOC, clean(data)); };

/* ---------- Commandes ---------- */
// Client : numéro de commande séquentiel (CB-1001, CB-1002…) attribué dans une transaction
async function placeOrder(order) {
  return runTransaction(db, async (tx) => {
    const c = await tx.get(COUNTER_DOC);
    const n = c.exists() ? c.data().next : 1001;
    const id = 'CB-' + n;
    tx.set(COUNTER_DOC, { next: n + 1 });
    tx.set(doc(db, 'orders', id), clean({ ...order, id }));
    return id;
  });
}
// Admin : commandes en temps réel, les plus récentes d'abord
function watchOrders(onChange, onError) {
  return onSnapshot(query(collection(db, 'orders'), orderBy('date', 'desc')),
    (snap) => onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() })), snap),
    onError);
}
const updateOrder = (id, patch) => updateDoc(doc(db, 'orders', id), clean(patch));
// Met à jour une commande et ajuste les stocks dans la même opération
async function updateOrderAndStock(id, patch, stockDeltas) {
  const b = writeBatch(db);
  b.update(doc(db, 'orders', id), clean(patch));
  stockDeltas.forEach(({ id: pid, delta }) => b.update(doc(db, 'products', pid), { stock: increment(delta) }));
  return b.commit();
}
async function deleteOrders(ids, stockDeltas = []) {
  const ops = [...ids.map((id) => ['del', id]), ...stockDeltas.map((s) => ['stock', s])];
  for (let i = 0; i < ops.length; i += 450) {
    const b = writeBatch(db);
    ops.slice(i, i + 450).forEach(([t, v]) => {
      if (t === 'del') b.delete(doc(db, 'orders', v));
      else b.update(doc(db, 'products', v.id), { stock: increment(v.delta) });
    });
    await b.commit();
  }
}

/* ---------- Import / remplacement complet (admin) ---------- */
// Remplace le catalogue (et éventuellement les commandes) par les données fournies
async function replaceAll({ settings, categories, products, orders, nextOrder }, { replaceOrders = false } = {}) {
  const ops = [];
  const [oldProds, oldCats, oldOrders] = await Promise.all([
    getDocs(collection(db, 'products')),
    getDocs(collection(db, 'categories')),
    replaceOrders ? getDocs(collection(db, 'orders')) : Promise.resolve({ docs: [] })
  ]);
  const keepP = new Set(products.map((p) => p.id));
  const keepC = new Set(categories.map((c) => c.id));
  const keepO = new Set((orders || []).map((o) => o.id));
  oldProds.docs.forEach((d) => { if (!keepP.has(d.id)) ops.push((b) => b.delete(d.ref)); });
  oldCats.docs.forEach((d) => { if (!keepC.has(d.id)) ops.push((b) => b.delete(d.ref)); });
  oldOrders.docs.forEach((d) => { if (!keepO.has(d.id)) ops.push((b) => b.delete(d.ref)); });
  if (settings) { const { adminHash, ...s } = settings; ops.push((b) => b.set(SETTINGS_DOC, clean(s))); }
  categories.forEach((c, i) => { const { id, ...data } = c; ops.push((b) => b.set(doc(db, 'categories', id), clean({ ...data, order: i }))); });
  products.forEach((p) => { const { id, ...data } = p; ops.push((b) => b.set(doc(db, 'products', id), clean(data))); });
  if (replaceOrders) (orders || []).forEach((o) => { const { id, ...data } = o; ops.push((b) => b.set(doc(db, 'orders', id), clean(data))); });
  const counter = await getDoc(COUNTER_DOC);
  const next = Math.max(counter.exists() ? counter.data().next : 1001, Number(nextOrder) || 1001);
  ops.push((b) => b.set(COUNTER_DOC, { next }));
  for (let i = 0; i < ops.length; i += 450) {
    const b = writeBatch(db);
    ops.slice(i, i + 450).forEach((op) => op(b));
    await b.commit();
  }
}

/* ---------- Authentification ---------- */
const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
const logout = () => signOut(auth);
const onAuth = (cb) => onAuthStateChanged(auth, cb);
const resetPassword = (email) => sendPasswordResetEmail(auth, email);
const isAdmin = (user) => !!user && ADMIN_UIDS.includes(user.uid);

window.CBFire = {
  loadCatalog, saveProduct, deleteProduct, saveCategory, saveSettings,
  placeOrder, watchOrders, updateOrder, updateOrderAndStock, deleteOrders, replaceAll,
  login, logout, onAuth, resetPassword, isAdmin,
  get user() { return auth.currentUser; }
};
window.dispatchEvent(new Event('cb-fire-ready'));
