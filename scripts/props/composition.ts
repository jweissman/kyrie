import type { Trace } from 'kyr-cartographer';
import type { Item } from './inventory';

// The first read at room scale. A row of pews, for instance, draws a line towards an altar.
// Use the most visible surface for matching pieces, even where a frame uses several materials.
const roles = {
  focus: [
    'quaygate fellgate courtarch boughgate statearch sailgate',
    'streetshrine wellhouse',
    'rosebower audiencechair throne greatthrone sunthrone fountain oldtree willow quadrant bellframe telescope orrery',
    'equator great-orrery eclipse-engine tidal-clock celestial-reckoner meridian harmonic-array turbine machine',
    'smithforge millstone waterwheel alembic printingpress charcoal-kiln greatbed reliquary altar highaltar font idol bell sun-font',
    'emptybarge ladenbarge breadoven well tomb obelisk statue figure twin-wardens winged-victory seated-colossus',
    'gate-of-giants hearth greatfire tor hoodoo serac flowstone iceform piano billiard crystal ancient-oak bank-willow',
  ],
  rhythm: [
    'flowerbox hitchrail vinewall wicket shutterbox',
    'bookstall potstall flowerstall cheesestall breadstall fishstall fruitstall silkstall spicestall bench pew',
    'topiary cypress bamboo hedge carrel pipe pilgrimcot bed kneeler mooringpost bracketlamp pillar handrail graveslab',
    'shelf barrel tree fir palm spike nestboxes cedar ladder-back blue-fan folding-seat cane-chair brazier',
  ],
  support: [
    'gabledchair pegchair latticechair bentchair bronzechair sailchair',
    'noticeboard rainbarrel oakdoor windowseat dropcounter',
    'counter settle foldingbench stool sofa herbbed slates lectern writingdesk scrollrack handpump capstan windlass',
    'console tank washboard cedartub laver washstand cobbler washingline netrack table anvil sawbench dryingrack',
    'crossed-oak round-foot high-board walnut-inlay wheelbench spinningwheel bellows grindstone daybed vestments',
    'foldingscreen handcart wood-sledge coldoven kneadingboard waterbutt basin bier coffin crate rack chest logs',
    'quintain shields cage red-plume sun-scales gull-helm grey-mail manger trough sentinel',
  ],
  accent: [
    'mountingblock bootscraper milestone',
    'fishsign anchorsign innsign eel-pot rope-bollard birdbath plant blossom pricklypear glowcaps iris flowers koi',
    'bay-tree potted-aloe copper-beech pear-tree white-thorn juniper books balance sundial moon-wheel panel ewer',
    'toolrail phials axe-block votive-brazier hanging-bell seven-lights incense-boat libation pilgrim-wheel fishbasket',
    'candlestand oillamp litlamp candles lantern pit-lantern snow-cairn figurine poet-bust urn sacks striped-jar fire',
    'mushroom skep gem blue-spar jar',
  ],
  ground: [
    'runnel cellarhatch',
    'bracken heather fireweed bulrush lily drain rubble web bones rathole spilt fallen roots basalt tidepool rock',
    'basalt-needles hay',
  ],
};

const materials = {
  timber: [
    'gabledchair latticechair bentchair quaygate boughgate',
    'hitchrail noticeboard wicket shutterbox cellarhatch oakdoor rainbarrel',
    'dropcounter counter rope-bollard rosebower settle foldingbench bench stool pew ladder-back folding-seat cane-chair',
    'carrel lectern writingdesk scrollrack capstan windlass washboard cedartub washstand cobbler netrack table',
    'sawbench dryingrack crossed-oak round-foot high-board walnut-inlay axe-block wheelbench spinningwheel bellows',
    'printingpress kneeler pilgrim-wheel emptybarge ladenbarge mooringpost handcart wood-sledge kneadingboard',
    'waterbutt handrail bier coffin shelf crate barrel rack chest logs fallen quintain shields piano billiard',
    'manger nestboxes fishsign anchorsign innsign toolrail waterwheel',
  ],
  textile: [
    'bookstall potstall flowerstall cheesestall breadstall fishstall fruitstall silkstall spicestall audiencechair',
    'pegchair sailchair sailgate',
    'windowseat sofa blue-fan washingline pilgrimcot daybed bed greatbed vestments foldingscreen sacks',
  ],
  metal: [
    'bronzechair',
    'bootscraper',
    'throne greatthrone sunthrone quadrant bellframe balance telescope orrery equator moon-wheel great-orrery',
    'eclipse-engine tidal-clock celestial-reckoner meridian harmonic-array handpump panel console tank turbine machine',
    'pipe ewer smithforge anvil reliquary bell votive-brazier hanging-bell seven-lights incense-boat libation',
    'bracketlamp brazier candlestand oillamp litlamp lantern pit-lantern drain spike cage red-plume sun-scales',
    'gull-helm grey-mail sentinel',
  ],
  stone: [
    'fellgate courtarch statearch',
    'streetshrine mountingblock wellhouse milestone vinewall runnel',
    'birdbath fountain slates sundial laver millstone grindstone charcoal-kiln altar highaltar font idol sun-font',
    'coldoven breadoven well basin pillar tomb graveslab obelisk snow-cairn statue figure figurine poet-bust',
    'twin-wardens winged-victory seated-colossus gate-of-giants hearth greatfire rubble tor hoodoo basalt flowstone',
    'rock basalt-needles trough',
  ],
  foliage: [
    'flowerbox',
    'topiary cypress plant blossom bracken pricklypear heather fireweed bulrush glowcaps iris bamboo hedge flowers',
    'lily herbbed bay-tree potted-aloe bank-willow copper-beech pear-tree cedar white-thorn ancient-oak juniper',
    'roots mushroom tree fir palm willow oldtree',
  ],
  glass: ['phials alembic'],
  crystal: ['crystal gem blue-spar'],
  ice: ['iceform serac'],
  straw: ['skep hay'],
  wicker: ['fishbasket eel-pot'],
  pottery: ['urn striped-jar jar'],
  paper: ['books'],
  water: ['koi tidepool'],
  wax: ['candles'],
  flame: ['fire'],
  debris: ['web bones rathole spilt'],
};

export interface Composition {
  role: keyof typeof roles | 'component';
  material?: keyof typeof materials | 'ink' | 'chalk' | 'feather' | 'shell' | 'soot';
}

const residue: Record<Trace, Composition['material']> = {
  inkpaws: 'ink', unravelling: 'textile', clippings: 'foliage', moonstudy: 'chalk', petals: 'foliage',
  pinions: 'feather', silvertrail: 'shell', hobnails: 'soot', hopscotch: 'chalk', shavings: 'timber',
};

export class CompositionTags {
  private static readonly role = this.index(roles);
  private static readonly surface = this.index(materials);
  private static index<T extends string>(groups: Record<T, string[]>): Map<string, T> {
    const byId = new Map<string, T>();
    for (const key of Object.keys(groups) as T[]) {
      for (const id of groups[key].join(' ').split(' ')) {
        if (byId.has(id)) { throw new Error(`Two groups for ${id}`); }
        byId.set(id, key);
      }
    }
    return byId;
  }

  // Recipes and their components can share a name (a root, a bell, a letter).
  static of({ group, id }: Item): Composition {
    switch (group) {
      case 'trace': return { role: 'ground', material: residue[id as Trace] };
      case 'fixture': case 'pattern': {
        const weight = this.role.get(id), material = this.surface.get(id);
        if (!weight || !material) { throw new Error(`Missing composition tags for ${group}/${id}`); }
        return { role: weight, material };
      }
      case 'cut': return { role: 'accent', material: 'crystal' };
      case 'profession': return { role: 'support', material: 'timber' };
      case 'ancestry': return { role: 'accent', material: 'stone' };
      case 'hanging': return { role: 'accent', material: 'textile' };
      case 'window': return { role: 'rhythm', material: id === 'shutters' ? 'timber' : 'glass' };
      case 'setting': {
        if (['chart', 'letter', 'volumes', 'proofs'].includes(id)) { return { role: 'support', material: 'paper' }; }
        if (id === 'stitching') { return { role: 'support', material: 'textile' }; }
        if (id === 'remedies') { return { role: 'support', material: 'glass' }; }
        return { role: 'support', material: id === 'cups' || id === 'crocks' ? 'pottery' : 'timber' };
      }
      case 'part': case 'motif': return { role: 'component' };
    }
  }
}
