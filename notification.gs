/* CASA BELHADJ — e-mail et alerte ntfy à chaque nouvelle commande.
   À coller dans https://script.google.com (compte Google du gérant), puis
   Déployer → Application Web → Exécuter en tant que : moi → Accès : tout le monde.
   L'adresse « /exec » obtenue va dans data.js (NOTIFY_URL).
   L'e-mail part toujours vers le propriétaire du script, jamais vers une autre adresse. */
// Nom ntfy (téléphone). Il est public : n'y envoyer que le numéro de commande.
const SUJET_NTFY = 'casabelhadj-8feb9b92d2';
const MAX_PAR_JOUR = 80; // limite Google gratuite : 100 e-mails par jour

function doPost(e) {
  let o, mail;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    o = JSON.parse(e.postData.contents);
    if (!/^(CB-\d{1,9}|TEST-\d{1,3})$/.test(o.id)) return reponse('refus');
    // Une seule fois par commande, et pas plus de MAX_PAR_JOUR e-mails par jour
    const props = PropertiesService.getScriptProperties();
    const jour = Utilities.formatDate(new Date(), 'Africa/Tunis', 'yyyy-MM-dd');
    let etat = JSON.parse(props.getProperty('etat') || '{}');
    if (etat.jour !== jour) etat = { jour: jour, ids: [] };
    if (etat.ids.indexOf(o.id) >= 0 || etat.ids.length >= MAX_PAR_JOUR) return reponse('ignore');

    const t = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
    const c = o.customer || {};
    const lignes = (Array.isArray(o.items) ? o.items : []).slice(0, 50)
      .map((i) => '• ' + t(i.qty, 5) + ' × ' + t(i.name, 150) + ' : ' + t(i.price, 10) + ' DT');
    const texte = [
      'Client : ' + t(c.name, 120),
      'Téléphone : ' + t(c.phone, 30),
      'Ville : ' + t(c.city, 60),
      'Adresse : ' + t(c.address, 300),
      o.note ? 'Remarque : ' + t(o.note, 1000) : '',
      '',
      lignes.join('\n'),
      '',
      'Livraison : ' + t(o.shipping, 10) + ' DT',
      'TOTAL : ' + t(o.total, 10) + ' DT',
      '',
      'Vérifiez et confirmez dans l\'administration : https://casabelhadj.com/#admin/commandes'
    ].join('\n');
    mail = essayer(() => MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      subject: 'Nouvelle commande ' + o.id + ' : ' + t(o.total, 10) + ' DT, ' + t(c.name, 60),
      body: texte,
      name: 'CASA BELHADJ'
    }));
    etat.ids.push(o.id);
    props.setProperty('etat', JSON.stringify(etat));
  } catch (err) {
    console.error(err);
    return reponse('erreur');
  } finally {
    lock.releaseLock();
  }
  // Indépendant de l'e-mail : si l'un échoue, l'autre part quand même
  return reponse('mail=' + mail + ' ntfy=' + alerter(o.id));
}
// ntfy limite les envois par adresse Internet, et celles de Google sont partagées :
// on réessaie après une pause. Renvoie les réponses reçues, par exemple « 429,200 ».
function alerter(id) {
  const payload = JSON.stringify({
    topic: SUJET_NTFY,
    title: 'Nouvelle commande ' + id,
    message: 'Touchez pour voir le client et les articles.',
    click: 'https://casabelhadj.com/#admin/commandes',
    tags: ['shopping_cart'],
    priority: 5
  });
  const codes = [];
  for (const pause of [0, 3000, 8000, 20000]) {
    Utilities.sleep(pause);
    try {
      codes.push(UrlFetchApp.fetch('https://ntfy.sh/', { method: 'post', payload: payload, muteHttpExceptions: true }).getResponseCode());
    } catch (err) {
      console.error(err);
      codes.push('erreur');
    }
    if (codes[codes.length - 1] === 200) break;
  }
  return codes.join();
}
function essayer(f) {
  try { f(); return true; } catch (err) { console.error(err); return false; }
}
function reponse(s) { return ContentService.createTextOutput(s); }
