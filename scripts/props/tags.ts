import type { StructureThing } from 'kyr-cartographer';

// A single primary use keeps a stool beside a throne and prevents double counting in the census.
// A second word is the subject a builder might ask for. These are visual roles, never game actions.
export const subjects = {
  functional: ['light', 'storage', 'study', 'food', 'water', 'workshop', 'husbandry', 'ritual', 'defence', 'trade'],
  comfort: ['seating', 'rest', 'warmth', 'bathing', 'leisure'],
  mechanical: ['machinery', 'instruments', 'transport', 'production'],
  decoration: ['traces', 'garden', 'landscape', 'ruin', 'sculpture', 'architecture', 'heraldry', 'jewels', 'memorial', 'glass'],
} as const;
export type Use = keyof typeof subjects;
export type Subject = typeof subjects[Use][number];

type Patterned = 'chair' | 'armour' | 'wayside' | 'worktable' | 'inlay' | 'effigy' | 'canopy' | 'instrument'
  | 'shrinework' | 'find';

export const fittings = {
  gabledchair: 'seating', pegchair: 'seating', latticechair: 'seating', bentchair: 'seating',
  bronzechair: 'seating', sailchair: 'seating', quaygate: 'architecture', fellgate: 'architecture',
  courtarch: 'architecture', boughgate: 'architecture', statearch: 'architecture', sailgate: 'architecture',
  oakdoor: 'architecture', rainbarrel: 'water', runnel: 'water', cellarhatch: 'storage',
  shutterbox: 'architecture', vinewall: 'garden', wicket: 'garden', milestone: 'transport',
  noticeboard: 'architecture', hitchrail: 'transport', mountingblock: 'transport', flowerbox: 'garden',
  bootscraper: 'architecture', streetshrine: 'ritual', wellhouse: 'water',
  bookstall: 'trade', potstall: 'trade', flowerstall: 'trade', cheesestall: 'trade', breadstall: 'trade',
  rosebower: 'seating', topiary: 'garden', birdbath: 'garden', slates: 'study', quadrant: 'instruments',
  carrel: 'study', handpump: 'machinery', washboard: 'bathing', cobbler: 'workshop',
  smithforge: 'workshop', bellframe: 'instruments', wheelbench: 'production', toolrail: 'workshop',
  windowseat: 'seating', dropcounter: 'trade',
  counter: 'trade', pilgrimcot: 'rest', reliquary: 'ritual', foldingscreen: 'heraldry', audiencechair: 'seating',
  emptybarge: 'transport', ladenbarge: 'transport', mooringpost: 'transport', fishstall: 'trade', fishbasket: 'food',
  bracketlamp: 'light', fishsign: 'trade', anchorsign: 'trade', innsign: 'trade', washingline: 'workshop',
  waterbutt: 'water', netrack: 'workshop', capstan: 'machinery',
  fruitstall: 'trade', silkstall: 'trade', spicestall: 'trade',
  balance: 'instruments', spinningwheel: 'production', windlass: 'machinery',
  settle: 'seating', daybed: 'rest', foldingbench: 'seating', cedartub: 'bathing', laver: 'bathing', ewer: 'bathing',
  pillar: 'architecture', tomb: 'memorial', bier: 'memorial', altar: 'ritual', statue: 'sculpture',
  brazier: 'light', bench: 'seating', table: 'workshop', stool: 'seating', bed: 'rest', shelf: 'storage',
  crate: 'storage', barrel: 'storage', jar: 'storage', urn: 'storage', fire: 'warmth', throne: 'seating', rack: 'storage',
  anvil: 'workshop', hearth: 'warmth', rubble: 'ruin', web: 'ruin', roots: 'landscape', spike: 'defence',
  mushroom: 'landscape', bones: 'ruin', chest: 'storage', pew: 'seating', highaltar: 'ritual', kneeler: 'ritual',
  graveslab: 'memorial', candlestand: 'light', oillamp: 'light', litlamp: 'light', coldoven: 'food',
  rathole: 'ruin', spilt: 'ruin', drain: 'water', tree: 'landscape', cypress: 'garden', plant: 'garden',
  fir: 'landscape', palm: 'landscape', blossom: 'garden', willow: 'landscape', oldtree: 'landscape',
  handrail: 'architecture', tor: 'landscape', hoodoo: 'landscape', serac: 'landscape', basalt: 'landscape',
  tidepool: 'landscape',
  flowstone: 'landscape', bracken: 'garden', pricklypear: 'garden', heather: 'garden', fireweed: 'garden',
  bulrush: 'garden', glowcaps: 'garden', iris: 'garden', bamboo: 'garden',
  hedge: 'garden', flowers: 'garden', lily: 'garden', koi: 'garden', rock: 'landscape', fountain: 'garden',
  piano: 'leisure', billiard: 'leisure', sofa: 'seating', greatbed: 'rest', books: 'study', candles: 'light',
  lantern: 'light', panel: 'machinery', console: 'machinery', tank: 'machinery', millstone: 'production',
  sacks: 'storage', hay: 'husbandry', manger: 'husbandry', trough: 'husbandry', nestboxes: 'husbandry',
  handcart: 'transport', waterwheel: 'production', logs: 'storage', sawbench: 'workshop', bellows: 'production', grindstone: 'production',
  quintain: 'defence', shields: 'defence', well: 'water', breadoven: 'food', kneadingboard: 'food',
  washstand: 'bathing', skep: 'husbandry', herbbed: 'garden', dryingrack: 'workshop', alembic: 'production',
  phials: 'workshop', lectern: 'study', writingdesk: 'study', scrollrack: 'study', printingpress: 'production',
  telescope: 'instruments', sundial: 'instruments', font: 'ritual', vestments: 'ritual', turbine: 'machinery',
  machine: 'machinery', pipe: 'machinery', cage: 'defence', coffin: 'memorial', greatthrone: 'seating',
  sunthrone: 'seating', idol: 'ritual', figure: 'sculpture', obelisk: 'memorial', crystal: 'jewels',
  iceform: 'landscape', fallen: 'ruin', bell: 'ritual', orrery: 'instruments', greatfire: 'warmth',
  gem: 'jewels', basin: 'water',
} satisfies Record<Exclude<StructureThing, Patterned>, Subject>;

export const cycles: Record<string, [StructureThing, Subject]> = {
  chairs: ['chair', 'seating'], tables: ['table', 'workshop'], armours: ['armour', 'defence'],
  monuments: ['effigy', 'sculpture'], small: ['effigy', 'sculpture'], trees: ['canopy', 'garden'],
  shrine: ['shrinework', 'ritual'], instruments: ['instrument', 'instruments'],
};

export const wayside: Record<string, Subject> = {
  'axe-block': 'workshop', 'bay-tree': 'garden', 'striped-jar': 'storage', 'potted-aloe': 'garden',
  'snow-cairn': 'memorial', 'wood-sledge': 'transport', 'basalt-needles': 'landscape', 'charcoal-kiln': 'production',
  'eel-pot': 'trade', 'rope-bollard': 'trade', 'blue-spar': 'jewels', 'pit-lantern': 'light',
};

// The drawings shared by tools, inlays and free objects, grouped by their subject in isolation.
export const drawings: Record<string, Subject> = {
  candle: 'light', sun: 'light', torch: 'light', oil: 'light', flame: 'light', lamp: 'light', fire: 'light',
  candelabrum: 'light', coals: 'light', vase: 'storage', flask: 'storage', basket: 'storage', barrel: 'storage',
  pot: 'storage', sack: 'storage', jar: 'storage', abacus: 'study', quill: 'study', scroll: 'study',
  slate: 'study', seal: 'study', plan: 'study', palette: 'study', brush: 'study', ledger: 'study', ink: 'study',
  notes: 'study', letter: 'study', tablet: 'study', chart: 'study', cup: 'food', fish: 'food', mortar: 'food',
  wine: 'food', bowl: 'food', loaf: 'food', grain: 'food', cleaver: 'food', knife: 'food', spoon: 'food',
  apple: 'food', plate: 'food', grape: 'food', pear: 'food', pail: 'water', rule: 'workshop',
  hammer: 'workshop', saw: 'workshop', square: 'workshop', chisel: 'workshop', shears: 'workshop',
  axe: 'workshop', anvil: 'workshop', brick: 'workshop', trowel: 'workshop', rag: 'workshop', spool: 'workshop',
  broom: 'workshop', pick: 'workshop', needle: 'workshop', file: 'workshop', ingot: 'workshop',
  tongs: 'workshop', bench: 'workshop', tripod: 'workshop', spade: 'husbandry', sickle: 'husbandry',
  net: 'husbandry', rod: 'husbandry', hoe: 'husbandry', wool: 'husbandry', crook: 'ritual', bell: 'ritual',
  orb: 'ritual', cross: 'ritual', bow: 'defence', arrows: 'defence', sword: 'defence', dagger: 'defence',
  manacle: 'defence', shield: 'defence', spear: 'defence', blade: 'defence', club: 'defence', stake: 'defence',
  cage: 'defence', scales: 'trade', key: 'trade', purse: 'trade', scale: 'trade', keys: 'trade', tally: 'trade',
  coins: 'trade', boots: 'rest', cloth: 'rest', sandals: 'rest', slippers: 'rest', fur: 'rest', cap: 'rest',
  shoe: 'rest', tent: 'rest', hat: 'rest', glove: 'rest', cane: 'rest', mirror: 'bathing', bandage: 'bathing',
  mask: 'leisure', puppet: 'leisure', horn: 'leisure', lute: 'leisure', dice: 'leisure', cards: 'leisure',
  fan: 'leisure', baton: 'leisure', drum: 'leisure', hoop: 'leisure', fiddle: 'leisure', flute: 'leisure',
  balls: 'leisure', pipes: 'leisure', cog: 'machinery', wheel: 'machinery', roller: 'machinery',
  chain: 'machinery', bar: 'machinery', compass: 'instruments', lens: 'instruments', hourglass: 'instruments',
  dial: 'instruments', globe: 'instruments', pendulum: 'instruments', orbit: 'instruments', arm: 'instruments',
  globeBlue: 'instruments', globeGold: 'instruments', globeRed: 'instruments', anchor: 'transport',
  hook: 'transport', rope: 'transport', paddle: 'transport', oar: 'transport', cart: 'transport',
  shuttle: 'production', rose: 'garden', leaf: 'garden', wreath: 'garden', poppy: 'garden', dove: 'landscape',
  paw: 'landscape', stone: 'landscape', moon: 'landscape', stars: 'landscape', feather: 'landscape',
  shell: 'landscape', stump: 'landscape', wing: 'landscape', snow: 'landscape', star: 'landscape',
  snake: 'landscape', frame: 'sculpture', column: 'architecture', dais: 'architecture', rail: 'architecture',
  step: 'architecture', arch: 'architecture', block: 'architecture', flag: 'heraldry', crown: 'heraldry',
  ear: 'heraldry', knot: 'heraldry', wand: 'heraldry', ribbon: 'heraldry', eye: 'heraldry', hand: 'heraldry',
  brasswork: 'heraldry', folded: 'heraldry', ring: 'jewels', jewel: 'jewels', necklace: 'jewels',
  sapphire: 'jewels', ruby: 'jewels',
};
