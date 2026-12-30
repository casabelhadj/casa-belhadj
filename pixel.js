/* CASA BELHADJ — Meta Pixel (compte publicitaire « boss »)
   Expose window.CBPixel, utilisé par app.js. Le pixel n'est chargé que sur la
   boutique, jamais dans l'administration. Aucune donnée client n'est envoyée. */
(function () {
  'use strict';
  const PIXEL_ID = '1651055219584817';
  // Le pixel attend un code ISO : « DT » s'écrit TND
  const CURRENCY = 'TND';
  let started = false;

  function start() {
    if (started) return;
    started = true;
    /* Code de base Meta */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq.disablePushState = true; // les pages vues sont envoyées par le routeur
    window.fbq('set', 'autoConfig', false, PIXEL_ID); // pas de collecte automatique des boutons et formulaires
    window.fbq('init', PIXEL_ID);
  }
  // Une erreur du pixel ne doit jamais bloquer une commande
  function track(name, params, options) {
    try {
      start();
      window.fbq('track', name, params || {}, options || {});
    } catch (e) { console.error(e); }
  }
  // items : [{ id, price, qty }]
  function trackItems(name, items, value, options) {
    track(name, {
      content_type: 'product',
      content_ids: items.map((i) => i.id),
      contents: items.map((i) => ({ id: i.id, quantity: i.qty, item_price: Number(i.price) || 0 })),
      num_items: items.reduce((s, i) => s + i.qty, 0),
      value: Number(value) || 0,
      currency: CURRENCY
    }, options);
  }
  window.CBPixel = { track, trackItems };
})();
