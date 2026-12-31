/* CASA BELHADJ — données de départ (modifiables ensuite dans #admin) */
window.CB_DATA = (function () {
  'use strict';

  // Illustrations au trait (viewBox 0 0 100 100) utilisées quand un article n'a pas encore de photo
  const ICONS = {
    sofa: '<path d="M18 52V42a6 6 0 0 1 6-6h52a6 6 0 0 1 6 6v10"/><path d="M14 52a5 5 0 0 1 10 0v8h52v-8a5 5 0 0 1 10 0v14a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z"/><path d="M24 70v6M76 70v6"/>',
    armchair: '<path d="M30 50V34a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v16"/><path d="M24 52a5 5 0 0 1 10 0v8h32v-8a5 5 0 0 1 10 0v14a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4z"/><path d="M32 70v8M68 70v8"/>',
    chair: '<path d="M36 18h28v32H36z"/><path d="M30 50h40v8H30z"/><path d="M33 58v24M67 58v24"/>',
    table: '<path d="M12 40h76v6H12z"/><path d="M22 46v34M78 46v34"/><path d="M44 40v-8h12v8"/>',
    coffeetable: '<ellipse cx="50" cy="50" rx="36" ry="9"/><path d="M14 50v6c0 5 16 9 36 9s36-4 36-9v-6"/><path d="M30 63l-4 16M70 63l4 16"/>',
    bed: '<path d="M16 28v50M84 54v24"/><path d="M16 54h68M16 66h68"/><rect x="22" y="42" width="22" height="12" rx="4"/>',
    wardrobe: '<rect x="26" y="14" width="48" height="66" rx="2"/><path d="M50 14v66M45 44v7M55 44v7M30 80v6M70 80v6"/>',
    dresser: '<rect x="20" y="26" width="60" height="50" rx="2"/><path d="M20 42h60M20 58h60M45 34h10M45 50h10M45 66h10M26 76v6M74 76v6"/>',
    shelf: '<rect x="24" y="14" width="52" height="72"/><path d="M24 38h52M24 62h52"/><path d="M32 38V24h5v14M40 38V26h5v12M60 62V48l7-2 3 16"/>',
    fridge: '<rect x="30" y="10" width="40" height="80" rx="4"/><path d="M30 38h40M36 22v8M36 46v12"/>',
    washer: '<rect x="24" y="16" width="52" height="68" rx="4"/><path d="M24 30h52M32 23h8M64 23h3"/><circle cx="50" cy="56" r="17"/><circle cx="50" cy="56" r="10"/>',
    dishwasher: '<rect x="24" y="14" width="52" height="72" rx="3"/><path d="M24 28h52M32 21h10M64 21h4"/><path d="M42 36h16"/>',
    oven: '<rect x="20" y="20" width="60" height="60" rx="3"/><path d="M20 34h60M28 27h4M40 27h4M52 27h4M66 27h6"/><rect x="30" y="44" width="40" height="26" rx="2"/>',
    stove: '<rect x="20" y="30" width="60" height="54" rx="3"/><path d="M20 44h60"/><rect x="30" y="52" width="40" height="22" rx="2"/><ellipse cx="36" cy="24" rx="9" ry="3"/><ellipse cx="64" cy="24" rx="9" ry="3"/>',
    microwave: '<rect x="14" y="28" width="72" height="44" rx="4"/><rect x="22" y="36" width="42" height="28" rx="2"/><path d="M72 38h6M72 46h6M72 54h6"/>',
    tv: '<rect x="12" y="20" width="76" height="46" rx="3"/><path d="M38 80h24M50 66v14"/>',
    aircon: '<rect x="12" y="26" width="76" height="26" rx="6"/><path d="M20 44h60"/><path d="M32 60c0 6-4 6-4 12M50 60c0 6-4 6-4 12M68 60c0 6-4 6-4 12"/>',
    pot: '<path d="M22 44h56v24a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10z"/><path d="M16 44h68M40 36h20M50 36v-4M78 52h8M14 52h8"/>',
    pan: '<circle cx="40" cy="56" r="24"/><circle cx="40" cy="56" r="17"/><path d="M62 46l26-14"/>',
    knives: '<path d="M28 44h44l6 40H22z"/><path d="M36 44V18l4 6v20M50 44V14l4 8v22M64 44V20l4 6v18"/>',
    plates: '<circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="22"/>',
    glasses: '<path d="M26 22h18l-2 52H28z"/><path d="M56 22h18l-2 52H58z"/><path d="M28 40h14M58 40h14"/>',
    blender: '<path d="M36 18h28l-4 40H40z"/><path d="M34 58h32v24H34z"/><circle cx="50" cy="70" r="4"/><path d="M44 18v-6h12v6"/>',
    coffee: '<path d="M28 14h44v12H28zM28 26v54h44V26"/><path d="M40 50h20v18H40z"/><path d="M60 54h4a4 4 0 0 1 0 8h-4M44 32h12"/>',
    kettle: '<path d="M30 76h40l-4-40H34z"/><path d="M42 36v-6h16v6M66 44c10 0 10 20 0 20M34 44 22 34"/>',
    mug: '<path d="M28 30h36v40a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8z"/><path d="M64 40h6a8 8 0 0 1 0 16h-6M38 14c0 6 6 6 6 12M50 14c0 6 6 6 6 12"/>',
    vase: '<path d="M40 14h20M42 14c0 12-14 18-14 38 0 18 10 34 22 34s22-16 22-34c0-20-14-26-14-38"/>',
    lamp: '<path d="M34 16h32l10 30H24z"/><path d="M50 46v34M36 84h28"/>',
    mirror: '<ellipse cx="50" cy="46" rx="24" ry="32"/><ellipse cx="50" cy="46" rx="18" ry="26"/><path d="M40 78l-6 10M60 78l6 10"/>',
    cushion: '<path d="M20 26c10 4 50 4 60 0-4 10-4 38 0 48-10-4-50-4-60 0 4-10 4-38 0-48z"/>',
    frame: '<rect x="20" y="18" width="60" height="64"/><rect x="28" y="26" width="44" height="48"/><path d="M28 66l14-16 10 10 8-8 12 14"/><circle cx="60" cy="38" r="4"/>',
    candle: '<rect x="38" y="40" width="24" height="44" rx="2"/><path d="M50 40v-8M50 32c-5-6 0-14 0-18 0 4 5 12 0 18z"/>',
    rug: '<rect x="18" y="26" width="64" height="48" rx="2"/><rect x="26" y="34" width="48" height="32"/><path d="M18 30h-6M18 40h-6M18 50h-6M18 60h-6M18 70h-6M82 30h6M82 40h6M82 50h6M82 60h6M82 70h6"/>',
    clock: '<circle cx="50" cy="50" r="32"/><path d="M50 30v20l12 8"/>',
    plant: '<path d="M34 62h32l-4 24H38z"/><path d="M50 62V36M50 46c-14 0-18-12-18-20 10 0 18 6 18 20zM50 40c0-14 8-22 18-22 0 10-6 22-18 22z"/>',
    box: '<path d="M20 34l30-14 30 14v34L50 82 20 68z"/><path d="M20 34l30 14 30-14M50 48v34"/>'
  };

  const ICON_LABELS = {
    sofa: 'Canapé', armchair: 'Fauteuil', chair: 'Chaise', table: 'Table', coffeetable: 'Table basse', bed: 'Lit',
    wardrobe: 'Armoire', dresser: 'Commode', shelf: 'Bibliothèque', fridge: 'Réfrigérateur', washer: 'Lave-linge',
    dishwasher: 'Lave-vaisselle', oven: 'Four', stove: 'Cuisinière', microwave: 'Micro-ondes', tv: 'Téléviseur',
    aircon: 'Climatiseur', pot: 'Casserole', pan: 'Poêle', knives: 'Couteaux', plates: 'Assiettes', glasses: 'Verres',
    blender: 'Blender', coffee: 'Machine à café', kettle: 'Bouilloire', mug: 'Mug', vase: 'Vase', lamp: 'Lampe',
    mirror: 'Miroir', cushion: 'Coussin', frame: 'Cadre', candle: 'Bougie', rug: 'Tapis', clock: 'Horloge',
    plant: 'Plante', box: 'Colis'
  };

  const categories = [
    { id: 'mobilier', name: 'Mobilier', tagline: 'Tables à manger, chaises et tables basses', tint: '#EFE8DD', icon: 'sofa', image: '' },
    { id: 'electromenager', name: 'Électroménager', tagline: 'Gros et petit électroménager', tint: '#E5EBE6', icon: 'fridge', image: '' },
    { id: 'cuisine', name: 'Cuisine', tagline: 'Étagères et rangements pour la cuisine', tint: '#F2E7E1', icon: 'pot', image: '' },
    { id: 'decoration', name: 'Décoration', tagline: 'Luminaires, textiles et objets', tint: '#E9E7EF', icon: 'vase', image: '' }
  ];

  // Photos par défaut des 4 tuiles (dossier images/). Remplaçables dans #admin → Catégories.
  const CATEGORY_PHOTOS = {
    mobilier: 'images/table-ovale-bois-marron-2027.jpg',
    electromenager: 'images/cat-electromenager.jpg',
    cuisine: 'images/element-cuisine-blanc-decore-2027.jpg',
    decoration: 'images/cat-decoration.jpg'
  };

  // Diaporama de la page d'accueil : seulement de vraies photos d'articles vendus.
  // « product » (facultatif) : le bouton ouvre cet article au lieu de la catégorie.
  const SLIDES = [
    { cat: 'mobilier', title: 'Une table pour toute la famille', text: 'Tables pliantes avec 4 ou 6 chaises, en bois ou capitonnées. Quatre couleurs au choix.', image: 'images/table-ovale-bois-marron-2027.jpg' },
    { cat: 'cuisine', product: 'element-cuisine', title: 'Une cuisine bien rangée', text: 'Un élément à 3 étagères pour la vaisselle, les casseroles et les petits appareils.', image: 'images/element-cuisine-blanc-decore-2027.jpg' },
    { cat: 'mobilier', product: 'table-basse-marron', title: 'Un salon chaleureux', text: 'Table basse de 120 × 70 cm, plateau effet bois marron et pieds en métal.', image: 'images/table-basse-marron-salon-2027.jpg' },
    { cat: 'mobilier', product: 'table-ronde-capitonne', title: 'Idéale pour les petits espaces', text: 'Table ronde pliante de 90 cm avec 4 chaises capitonnées.', image: 'images/table-ronde-capitonne-beige-2027.jpg' }
  ];

  // Articles de départ : affichés en attendant Firestore, à garder identiques au catalogue de l'admin.
  const HEX = { Noir: '#3A3A3C', Marron: '#6B4A38', Beige: '#D8C6A8', Blanc: '#F1F2EF' };
  const color = (name, image) => ({ name, hex: HEX[name], image });
  const photo = (id, name) => `images/${id}-${name.toLowerCase()}-2027.jpg`;
  const colors = (id, names) => names.map((name) => color(name, photo(id, name)));
  const item = (o) => Object.assign({ category: 'mobilier', stock: 50, icon: 'table', featured: true, image: o.colors ? o.colors[0].image : '' }, o);

  const products = [
    item({
      id: 'table-basse-marron', name: 'Table basse 120 × 70 cm marron', price: 108, icon: 'coffeetable',
      image: 'images/table-basse-marron-2027.jpg',
      gallery: ['images/table-basse-marron-dessus-2027.jpg', 'images/table-basse-marron-salon-2027.jpg'],
      description: 'Table basse rectangulaire, plateau effet bois marron et pieds en métal. Longueur 120 cm, largeur 70 cm, hauteur 29 cm.'
    }),
    item({
      id: 'element-cuisine', name: 'Élément de cuisine 3 étagères 60 × 40 × 80 cm', price: 189, category: 'cuisine', icon: 'shelf',
      colors: colors('element-cuisine', ['Blanc', 'Marron', 'Beige']),
      gallery: ['images/element-cuisine-blanc-decore-2027.jpg', 'images/element-cuisine-marron-decore-2027.jpg', 'images/element-cuisine-beige-decore-2027.jpg'],
      description: 'Élément de cuisine à 3 étagères, structure noire. Hauteur 80 cm, largeur 60 cm, profondeur 40 cm. Pratique pour ranger la vaisselle, les casseroles et les petits appareils. Les objets de décoration ne sont pas inclus.'
    }),
    item({
      id: 'table-ovale-bois', name: 'Table à manger pliante 140 × 80 cm + 6 chaises en bois', price: 400,
      colors: colors('table-ovale-bois', ['Noir', 'Blanc', 'Marron', 'Beige']).map((c) => (c.name === 'Blanc' ? color('Blanc', 'images/table-ovale-bois-blanc.jpg') : c)),
      gallery: ['images/chaise-bois.jpg'],
      description: 'Table à manger ovale pliante de 140 × 80 cm avec 6 chaises à assise en bois. Plateau et assises en MDF stratifié effet marbre (noir et blanc) ou effet bois (marron et beige), structure en métal. La table se plie pour gagner de la place.'
    }),
    item({
      id: 'table-ovale-capitonne', name: 'Table à manger pliante 140 × 80 cm + 6 chaises capitonnées', price: 460,
      colors: colors('table-ovale-capitonne', ['Blanc', 'Noir', 'Marron', 'Beige']),
      gallery: ['images/table-ovale-plateau.jpg', 'images/chaise-capitonnee-2.jpg', 'images/chaise-capitonnee.jpg'],
      description: 'Table à manger ovale pliante de 140 × 80 cm avec 6 chaises à assise capitonnée. Plateau en MDF stratifié effet marbre (noir et blanc) ou effet bois (marron et beige), structure en métal. La table se plie pour gagner de la place.'
    }),
    item({
      id: 'table-ronde-bois', name: 'Table à manger pliante ronde 90 cm + 4 chaises en bois', price: 310,
      colors: colors('table-ronde-bois', ['Blanc', 'Noir', 'Marron', 'Beige']),
      gallery: ['images/chaise-bois.jpg', 'images/table-ronde-pliee.jpg'],
      description: 'Table à manger ronde pliante de 90 cm de diamètre avec 4 chaises à assise en bois. Plateau et assises en MDF stratifié effet marbre (noir et blanc) ou effet bois (marron et beige), structure en métal. La table se plie pour gagner de la place.'
    }),
    item({
      id: 'table-ronde-capitonne', name: 'Table à manger pliante ronde 90 cm + 4 chaises capitonnées', price: 340,
      colors: colors('table-ronde-capitonne', ['Blanc', 'Noir', 'Marron', 'Beige']),
      gallery: ['images/chaise-capitonnee.jpg', 'images/table-ronde-pliee.jpg'],
      description: 'Table à manger ronde pliante de 90 cm de diamètre avec 4 chaises à assise capitonnée. Plateau en MDF stratifié effet marbre (noir et blanc) ou effet bois (marron et beige), structure en métal. La table se plie pour gagner de la place.'
    })
  ];

  const DEFAULT_SETTINGS = {
    shopName: 'CASA BELHADJ',
    slogan: 'Maison & Intérieur',
    phone: '',
    email: '',
    address: '',
    whatsapp: '',
    phonePrefix: '216',
    currency: 'DT',
    shippingFee: 7,
    freeShippingFrom: 300,
    announcement: 'Paiement à la livraison · Livraison partout dans le pays',
    adminHash: ''
  };

  // E-mail au gérant à chaque commande : adresse du script Google (voir notification.gs). Vide = désactivé.
  const NOTIFY_URL = 'https://script.google.com/macros/s/AKfycbyFoFAwnQmP8S8b9RCcWXjH6TsANPWSQYEtjqAaIs1iHI3WWeCQgFTu-KIJRmE9XtbU/exec';

  return { NOTIFY_URL, ICONS, ICON_LABELS, CATEGORY_PHOTOS, SLIDES, SEED: { categories, products }, DEFAULT_SETTINGS };
})();
