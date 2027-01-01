import type { ShapeName, SubstanceName } from './parts';

// What of a spell tells its parts (DR-714), a line to each cue, the first that is so being the one that counts. None of
// them is a spell's name.

// The book's descriptors, and the kinds of harm.
export const descriptorCues: Readonly<Record<string, SubstanceName>> = {
  fire: 'fire', cold: 'cold', electricity: 'lightning', acid: 'acid', force: 'force', sonic: 'air', water: 'water',
  earth: 'earth', air: 'air', light: 'light', darkness: 'shadow', death: 'death', fear: 'shadow',
  'mind-affecting': 'mind', good: 'light', evil: 'death', lawful: 'force', chaotic: 'mind', 'fire or cold': 'fire' };
export const harmCues: Readonly<Record<string, SubstanceName>> = {
  fire: 'fire', cold: 'cold', electricity: 'lightning', electric: 'lightning', lightning: 'lightning', acid: 'acid',
  force: 'force', sonic: 'air', thunder: 'air', radiant: 'light', necrotic: 'death', negative: 'death',
  poison: 'acid', psychic: 'mind' };

// Words of what it falls on, or of what it leaves there, in the book's own line of targets.
export const targetCues: readonly (readonly [RegExp, SubstanceName])[] = [
  [/\b(undead|corpses?|dead|bones?|skeletons?)\b/, 'death'], [/\b(plants?|wood\w*|trees?|vines?|thorn\w*|animals?|vermin|berries|oak|web\w*|insects?|centipedes?)\b/, 'growth'],
  [/\b(stone|rock|earth|mud|metal|ground|iron|stones|clay|sand)\b/, 'earth'], [/\b(water|rain|liquid|drinks?|potions?)\b/, 'water'],
  [/\b(fog|cloud|wind|gas|mist|vapou?r|air|breath|sound)\b/, 'air'], [/\b(shadow\w*|darkness|shade|tentacles?)\b/, 'shadow'],
  [/\b(flames?|fires?|torch)\b/, 'fire'], [/\b(light|lights|glow\w*)\b/, 'light'], [/\b(ice|snow|sleet|hail|frost|cold)\b/, 'cold'],
  [/\b(lightning|thunderbolt)\b/, 'lightning'], [/\b(minds?|thoughts?|psychic)\b/, 'mind'],
  [/\b(weapons?|swords?|blades?|armou?r|shields?|projectiles?|sheath)\b/, 'force'] ];

// What it lays on anybody, in the catalogue's words: by what is done to them.
export const doesCues: readonly (readonly [RegExp, SubstanceName])[] = [
  [/sight|vision|sense|seeing/, 'light'],
  [/burn|ignit|fire|kindl/, 'fire'], [/froz|frost|chill|cold/, 'cold'], [/drench|water|swim|drown/, 'water'],
  [/flight|fly|haste|quick|gaseous|silen|deaf|feather|levit|wind|ethereal|blink/, 'air'],
  [/petrif|stone|iron|bark|sanded|ground/, 'earth'], [/entangl|web|grown|form|shape|bull|bear|owl|cat|fox|eagle|regenerat|vigou?r|animal|beast/, 'growth'],
  [/poison|corro|acid|sicken|nause/, 'acid'], [/diseas|curse|weak|fatigue|exhaust|doom|drain|enervate|wound|kill|undead|dead/, 'death'],
  [/charm|dominat|confus|insan|daz|stun|sleep|asleep|fascinat|calm|paraly|distract|maze|madness|mind|compel|laugh|suggest|hold|held|agony|insight/, 'mind'],
  [/fear|fright|panic|despair|invisib|conceal|dark|blur|displac|veil|hidden|false|double|image|tentacle/, 'shadow'],
  [/ward|shield|armou?r|guard|protect|resist|spellturn|immun|globe|dispel|invert|weapon|blade|parry|defend/, 'force'],
  [/bless|heal|revive|lit|sun|holy|blind|divine|prayer|sight|sense|seeing|detect|aura/, 'light'] ];

// The catalogue's own kinds of working that are named for what they are of.
export const elementCues: Readonly<Record<string, SubstanceName>> = { fire: 'fire', frost: 'cold', lightning: 'lightning',
  storm: 'lightning', acid: 'acid', venom: 'acid', water: 'water', earth: 'earth', sound: 'air', light: 'light',
  death: 'death', pestilence: 'death', curse: 'death', force: 'force' };

// A kind of working, and last of all a school, where nothing nearer is said. strong: that a school is as good as said.
export const subschoolCues: Readonly<Record<string, SubstanceName>> = {
  healing: 'light', shadow: 'shadow', scrying: 'light', phantasm: 'mind', pattern: 'light', charm: 'mind',
  compulsion: 'mind', teleportation: 'force', figment: 'shadow', glamer: 'shadow', calling: 'force', summoning: 'force',
  warding: 'force', binding: 'force', reflection: 'force', dispelling: 'force', motion: 'air', fear: 'shadow', dream: 'mind',
  drain: 'death', detection: 'light', foresight: 'light', lore: 'light', vitality: 'light', enhancement: 'growth',
  transformation: 'growth' };
export const schoolCues: Readonly<Record<string, { of: SubstanceName; strong: boolean }>> = {
  enchantment: { of: 'mind', strong: true }, necromancy: { of: 'death', strong: true },
  abjuration: { of: 'force', strong: true }, illusion: { of: 'shadow', strong: true },
  divination: { of: 'light', strong: true }, evocation: { of: 'force', strong: false },
  conjuration: { of: 'force', strong: false }, transmutation: { of: 'growth', strong: false },
  universal: { of: 'force', strong: false } };
// And a school that has done harm with nothing said of what: a change that breaks a body is no growth of it.
export const harmsBy: Readonly<Record<string, SubstanceName>> = { transmutation: 'force', conjuration: 'earth' };

// Words of how it goes, in the book's lines of targets and range. Before them: a thing that is called or created comes
// by a calling; and after them, whoever it falls on.
export const shapeCues: readonly (readonly [RegExp, ShapeName])[] = [
  [/\brays?\b/, 'ray'], [/\bcone\b/, 'cone'], [/\bwall\b|\bcurtain\b|\bbarrier\b|\bsheet\b|\banchored plane\b/, 'wall'],
  [/\blines?\b|\bbolt of lightning\b/, 'line'], [/\barrows?\b|\bmissiles?\b|\borbs?\b|\bbullets?\b|\bdarts?\b/, 'bolt'],
  [/\bburst\b/, 'burst'], [/centered on (you|creature|the creature|a creature|the point|object)|emanat|\baround you\b|radius.*(from|of) (you|the)|\baura\b|\bcircle, centered\b/, 'aura'],
  [/spread|cloud|fog|cylinder|cubes?\b|squares?\b|radius|sphere|hemisphere|area|\bft\. by\b|\bterrain\b|cu\. ft|volume|gallons|structure|mansion|\d+ ft\. wide/, 'spread'],
  [/\b(sensor|eyes?|symbol|runes?|marks?|mounds?|servants?|watchdog|steed|horse\w*|hand|sword|beam|blade|disk|door|feast|guards?)\b/, 'calling'] ];
