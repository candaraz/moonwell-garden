// Moonwell Garden — shared rules and palette.
// Every number the garden plays by lives here, so crops and seasons stay easy to read.

export function defineCropCatalog() {
  return {
    dewpea: {
      name: 'Dewpea',
      plural: 'Dewpeas',
      nights: 3,
      seedCost: 3,
      baseValue: 12,
      leaf: '#9ad06a',
      leafDark: '#4f7f42',
      fruit: '#b9ef6a',
      glow: '#d8ff9a',
      note: 'Fast cash · ripe in 3 nights',
    },
    moonbell: {
      name: 'Moonbell',
      plural: 'Moonbells',
      nights: 4,
      seedCost: 6,
      baseValue: 22,
      leaf: '#7fb6a4',
      leafDark: '#3f6f68',
      fruit: '#9fd8ff',
      glow: '#d7f2ff',
      note: 'Full-moon harvest +$10',
    },
    sunmelon: {
      name: 'Sunmelon',
      plural: 'Sunmelons',
      nights: 5,
      seedCost: 9,
      baseValue: 38,
      leaf: '#84b85c',
      leafDark: '#436b3a',
      fruit: '#f2a45e',
      glow: '#ffd08d',
      note: 'Steady earner · ripe in 5 nights',
    },
    emberroot: {
      name: 'Emberroot',
      plural: 'Emberroots',
      nights: 7,
      seedCost: 14,
      baseValue: 74,
      leaf: '#c98b51',
      leafDark: '#7a4c33',
      fruit: '#f27a45',
      glow: '#ffb067',
      note: 'Early bonus +$3 per day before Day 5',
    },
  };
}

export const CROPS = defineCropCatalog();

export const SEASON = {
  days: 10,
  festivalDay: 10,
  festivalBonus: 0.4,
  fullMoonDay: 8,
  earlyCutoffDay: 5,
  earlyBonusPerDay: 3,
  fullMoonBonus: 10,
  moonlitBonus: 0.1,
  startingCoins: 40,
  moonwaterCharges: 3,
  beds: 6,
  dampDays: 2,
};

export const STARTING_SEEDS = {
  dewpea: 4,
  moonbell: 2,
  sunmelon: 2,
  emberroot: 1,
};

export const TOOLS = [
  { id: 'hand', key: '1', name: 'Hand', short: 'Hand', hint: 'Harvest a ripe bed' },
  { id: 'can', key: '2', name: 'Watering can', short: 'Can', hint: 'Water a bed · damp 2 days' },
  { id: 'seed', key: '3', name: 'Seed pouch', short: 'Seeds', hint: 'Plant the selected seed' },
];

export const STAGE_LABELS = ['Sprout', 'Young', 'Mature', 'Ready'];

export const PALETTE = {
  nightSky: '#150f2b',
  nightMid: '#251a3f',
  nightHorizon: '#3a2b4f',
  hillFar: '#2c2340',
  hillNear: '#23302f',
  ground: '#1b2d25',
  groundDeep: '#101d18',
  path: '#4a3b37',
  pathLight: '#5d4a43',
  grass: '#2f4a37',
  grassLight: '#3f6248',
  panel: '#f5ecd8',
  panelShade: '#e8dcc2',
  panelEdge: '#cbb894',
  ink: '#2a2119',
  inkSoft: '#6e5c48',
  inkFaint: '#a08c73',
  gold: '#f3b65e',
  goldDeep: '#cf8b3e',
  ember: '#f08a4f',
  moss: '#6daa5a',
  leaf: '#9ed06c',
  water: '#7ee3d8',
  waterDeep: '#2f8f8d',
  moon: '#dfe6ff',
  moonDeep: '#aab8f0',
  rose: '#e98692',
  wood: '#6a4a35',
  woodLight: '#8a6244',
  soilDry: '#4a382d',
  soilWet: '#30241f',
  danger: '#c95b5b',
};

export const LAYOUT = {
  width: 1280,
  height: 720,
  seedPanel: { x: 22, y: 150, w: 250, h: 408 },
  harvestPanel: { x: 22, y: 570, w: 250, h: 130 },
  calendarPanel: { x: 880, y: 12, w: 378, h: 164 },
  moonwellPanel: { x: 880, y: 188, w: 378, h: 196 },
  notesPanel: { x: 880, y: 396, w: 378, h: 304 },
  toolbar: { x: 288, y: 594, w: 402, h: 106 },
  can: { x: 700, y: 578, w: 150, h: 122 },
  garden: { x: 282, y: 138, w: 588, h: 442 },
};

export function bedRectangles() {
  const beds = [];
  const bedW = 180;
  const bedH = 200;
  const gapX = 16;
  const gapY = 18;
  const startX = 290;
  const startY = 150;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      beds.push({
        x: startX + col * (bedW + gapX),
        y: startY + row * (bedH + gapY),
        w: bedW,
        h: bedH,
        index: row * 3 + col,
      });
    }
  }
  return beds;
}

export function cropStage(cropId, growth) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  if (growth >= crop.nights) return 3;
  if (growth >= Math.ceil((crop.nights * 2) / 3)) return 2;
  if (growth >= Math.ceil(crop.nights / 3)) return 1;
  return 0;
}

export function cloneCropCatalog() {
  return Object.fromEntries(Object.entries(CROPS).map(([id, crop]) => [id, { ...crop }]));
}
