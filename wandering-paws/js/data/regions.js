// Quatre régions : relief, eau, routes, lieux, météo, couleurs. Données seules.
// Unités : 3 pour 1 mètre. Carte : x de -640 à 640, z de -545 à 545.
const P = (id, name, x, z, kind, r = 26, extra = {}) => ({ id, name, x, z, kind, r, ...extra });
export const REGIONS = {
  prairies: {
    id: 'prairies', name: 'Lacs et prairies', village: 'Dapplemere', seed: 1107, edge: 'hills', style: 'prairie',
    blurb: 'Herbe haute, lac bleu et chênes trapus',
    loop: [[-330, -60], [-300, -220], [-150, -330], [40, -350], [210, -310], [340, -200], [390, -60], [391, 100], [330, 215], [190, 290], [20, 312], [-150, 290], [-290, 190], [-350, 60]],
    base: 9, amp: 15, freq: .0052,
    hills: [[-470, -330, 120, 62], [250, -165, 80, 15], [-60, -470, 90, 40], [190, -470, 90, 46], [480, -330, 90, 20], [530, 360, 120, 34], [-500, 330, 130, 30]],
    lakes: [{ x: 45, z: -20, rx: 172, rz: 112, d: 13 }], rivers: [{ pts: [[190, 6], [300, 24], [392, 20], [500, 34], [660, 20]], w: 13, d: 8 }],
    villageAt: { x: -72, z: 208, r: 62 },
    places: [
      P('camp', 'Camp des Lucioles', -420, 46, 'camp', 30), P('pont', 'Pont couvert', 391, 20, 'bridge', 30, { noFlat: 1 }),
      P('anse', 'Anse du Héron', -150, -14, 'jetty', 20, { face: 1.57 }), P('cascade', 'Cascade aux Murmures', 60, -205, 'falls', 34),
      P('guet', 'Crête du Guet', -470, -330, 'watch', 26), P('nord', 'Col du Nord', 62, -462, 'pass', 24),
      P('chene', 'Repos du Vieux Chêne', 250, -165, 'oak', 34, { veil: 1 }), P('pierres', 'Pierres qui écoutent', 480, -330, 'stones', 30), P('levant', 'Pré du Levant', 520, 190, 'meadow', 34)],
    winds: [[-420, -250], [150, -250], [440, 150], [-240, 60]],
    weather: { clair: 62, brise: 24, brume: 6, pluie: 5, orage: 3 },
    pal: { ground: 0x86cf3c, ground2: 0x55ab3f, ground3: 0xc4dc4a, dirt: 0xc98a50, rock: 0x8f84b0, rock2: 0x6a5f94, asphalt: 0x7d7b98, road: 0xd9c3a0, roadLine: 0x8d7480, shore: 0xefd28c, water: 0x2aa7de, deep: 0x1c5fb8, blade: 0x7ccb3a, tip: 0xd7ee5c },
    tint: { shadow: [.50, .47, .86], light: [1.08, 1.02, .90], sat: 1.12 }, trail: 0x9be15d,
    trees: [['oak', .34], ['birch', .26], ['blossom', .16], ['pine', .24]], bushes: ['bush', 'fern', 'flowerbush'], density: 1
  },
  desert: {
    id: 'desert', name: 'Désert', village: 'Ocrelune', seed: 2203, edge: 'mesas', style: 'desert',
    blurb: 'Dunes peignées, roches rouges et oasis',
    loop: [[-340, -80], [-290, -230], [-130, -310], [50, -330], [230, -300], [350, -180], [380, -20], [350, 140], [240, 260], [70, 310], [-110, 300], [-260, 230], [-350, 90]],
    base: 9, amp: 17, freq: .0062, dunes: 1,
    hills: [[-470, -340, 100, 56], [470, -360, 110, 60], [500, 300, 90, 40], [-170, -60, 70, 14], [180, -430, 80, 24]],
    lakes: [{ x: 10, z: -30, rx: 84, rz: 58, d: 9 }], rivers: [],
    canyon: { pts: [[-560, -160], [-470, -150], [-420, -60], [-500, 40]], w: 17, h: 34 },
    villageAt: { x: 90, z: 205, r: 62 },
    places: [
      P('camp', 'Bivouac des Trois Ombres', -400, 150, 'camp', 30), P('oasis', 'Oasis du Miroir', 10, 44, 'oasis', 20),
      P('canyon', 'Canyon sec', -446, -112, 'canyon', 24, { noFlat: 1 }), P('arche', 'Arche rouge', 200, -150, 'arch', 32),
      P('colonnes', 'Colonnes perdues', 470, -190, 'columns', 34, { veil: 1 }), P('sel', 'Champ de sel', 470, 90, 'salt', 46),
      P('vents', 'Porte des Vents', 60, -440, 'windgate', 28), P('pyramide', 'Pyramide oubliée', -300, 400, 'pyramid', 50)],
    winds: [[120, -230], [420, 200], [-400, -220], [-60, 180]],
    weather: { clair: 48, canicule: 24, sable: 14, brise: 11, tempete: 3 },
    pal: { ground: 0xf6c263, ground2: 0xe9a24c, ground3: 0xffdb8c, dirt: 0xcf7f45, rock: 0xd8603f, rock2: 0x9d3f55, asphalt: 0x8d7690, road: 0xe8cfa6, roadLine: 0xa87462, shore: 0xffe3a0, water: 0x23c0b8, deep: 0x17809e, blade: 0xb9b84a, tip: 0xf0dd7a },
    tint: { shadow: [.58, .42, .80], light: [1.12, 1.01, .86], sat: 1.10 }, trail: 0xffd27a,
    trees: [['palm', .42], ['cactus', .42], ['drybush', .16]], bushes: ['drybush', 'cactusS', 'agave'], density: .55
  },
  neige: {
    id: 'neige', name: 'Montagnes enneigées', village: 'Givrebourg', seed: 3301, edge: 'peaks', style: 'neige',
    blurb: 'Sapins chargés, lac de verre et aurores',
    loop: [[-320, -40], [-300, -190], [-160, -300], [30, -330], [220, -300], [350, -190], [391, -60], [391, 100], [330, 220], [180, 300], [0, 318], [-170, 290], [-300, 180], [-340, 70]],
    base: 11, amp: 20, freq: .0056,
    hills: [[-500, -350, 210, 118], [470, -350, 120, 70], [80, -470, 100, 60], [510, 340, 120, 60], [-490, 340, 130, 54]],
    lakes: [{ x: 50, z: -30, rx: 160, rz: 105, d: 12 }], rivers: [{ pts: [[190, 0], [300, 24], [392, 20], [500, 30], [660, 20]], w: 13, d: 8 }], ice: 1,
    villageAt: { x: -60, z: 214, r: 62 },
    places: [
      P('camp', 'Camp du Premier Flocon', -415, 30, 'camp', 30), P('verre', 'Lac de verre', 50, 86, 'jetty', 20, { face: 0 }),
      P('stalac', 'Pont des Stalactites', 391, 20, 'bridge', 30, { noFlat: 1 }), P('belv', 'Belvédère du Renne', -500, -350, 'belvedere', 30),
      P('igloo', 'Vieil Igloo', 230, -170, 'igloo', 28), P('clairiere', 'Clairière bleue', 480, -200, 'clearing', 36, { veil: 1 }), P('col', 'Col Blanc', -60, -440, 'pass', 24),
      P('gare', 'Téléphérique', -240, 20, 'cablecar', 20)],
    winds: [[-380, -240], [160, -240], [440, 170], [-180, 100]],
    weather: { clair: 52, neige: 26, brise: 9, brume: 8, blizzard: 5 },
    pal: { ground: 0xf3f8ff, ground2: 0xd5e4fb, ground3: 0xffffff, dirt: 0xb9c9e6, rock: 0x7f8cc0, rock2: 0x565e98, asphalt: 0x7f8cb4, road: 0xc4cbe0, roadLine: 0x7d87b0, shore: 0xcfe6fb, water: 0x7fd4f2, deep: 0x3f8fce, blade: 0xcfe0f6, tip: 0xffffff },
    tint: { shadow: [.52, .60, .98], light: [1.06, 1.02, .97], sat: 1.10 }, trail: 0xd8f1ff,
    trees: [['snowpine', .72], ['snowbirch', .28]], bushes: ['snowbush', 'berrybush'], density: 1
  },
  tropiques: {
    id: 'tropiques', name: 'Plages tropicales', village: 'Port-Mangue', seed: 4409, edge: 'sea', style: 'tropiques',
    blurb: 'Lagon turquoise, jungle et cases sur pilotis',
    loop: [[-330, -50], [-290, -190], [-150, -275], [30, -300], [200, -270], [320, -170], [345, -30], [330, 100], [250, 200], [110, 255], [-60, 265], [-210, 215], [-310, 100]],
    base: 8, amp: 9, freq: .006, island: 1,
    hills: [[60, -120, 130, 84], [-240, -100, 60, 12]],
    lakes: [{ x: -90, z: 60, rx: 95, rz: 62, d: 12 }], rivers: [{ pts: [[-10, 62], [120, 88], [230, 96], [332, 82], [470, 90], [660, 90]], w: 13, d: 9 }],
    villageAt: { x: -80, z: 326, r: 56 },
    places: [
      P('camp', 'Camp des Marées', -400, -30, 'camp', 30), P('lagon', 'Lagon clair', -90, 128, 'jetty', 20, { face: 0 }), P('passe', 'Pont de la Passe', 331, 82, 'bridge', 30, { noFlat: 1 }),
      P('papaye', 'Mont Papaye', 60, -120, 'summit', 24), P('epave', 'Épave bavarde', 250, 330, 'wreck', 30), P('soir', 'Plage du Soir', 425, -90, 'eveningbeach', 34, { veil: 1 }), P('emb', 'Embarcadère', -270, 330, 'jetty', 20, { face: 3.14 })],
    winds: [[170, -200], [-210, 10], [300, 20], [30, 200]],
    weather: { clair: 66, brise: 24, pluie: 7, orage: 3 },
    pal: { ground: 0x5fc944, ground2: 0x2f9f57, ground3: 0xa6dd4b, dirt: 0xd9a362, rock: 0x77709c, rock2: 0x4d4a7c, asphalt: 0x74809e, road: 0xf0d9a8, roadLine: 0xb58a68, shore: 0xffe7a8, water: 0x1fc9d0, deep: 0x1677c4, blade: 0x57c23f, tip: 0xc6ec5a },
    tint: { shadow: [.42, .50, .90], light: [1.10, 1.02, .90], sat: 1.16 }, trail: 0xff9ec4,
    trees: [['palm', .56], ['jungle', .30], ['banana', .14]], bushes: ['bush', 'fern', 'hibiscusbush'], density: 1.1
  }
};
export const REGION_IDS = Object.keys(REGIONS);
export const WEATHERS = {
  clair: { name: 'Temps clair', wind: .35, cloud: .25, fog: 1 }, brise: { name: 'Grand vent', wind: 1, cloud: .4, fog: 1 }, brume: { name: 'Brume', wind: .15, cloud: .6, fog: 2.6 },
  pluie: { name: 'Pluie', wind: .6, cloud: .9, fog: 1.6, wet: 1, rare: 1 }, orage: { name: 'Orage', wind: 1.1, cloud: 1, fog: 1.8, wet: 1, rare: 1, bolt: 1 },
  neige: { name: 'Neige', wind: .4, cloud: .75, fog: 1.7, snow: 1 }, blizzard: { name: 'Blizzard', wind: 1.5, cloud: 1, fog: 4.2, snow: 2, rare: 1 },
  canicule: { name: 'Canicule', wind: .12, cloud: .05, fog: 1.1, heat: 1 }, sable: { name: 'Vent de sable', wind: 1.1, cloud: .3, fog: 2.2, sand: 1 }, tempete: { name: 'Tempête de sable', wind: 1.7, cloud: .7, fog: 4.4, sand: 2, rare: 1 }
};
