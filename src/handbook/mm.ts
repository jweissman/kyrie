import { Amounts } from '../rules/amounts';
import type { Species } from '../rules/catalog-schema';
import { Canon } from '../canon/canon';
import { CanonValidation } from '../canon/canon-validation';
import { Advancement } from '../rules/advancement';
import { HandbookStatus, type Book, type Entry, type Problem, type Section } from './model';
import { HandbookText } from './text';
import { CompanyChapters } from './phb-company';
import type { OrsinoAppendix } from './orsino-appendix';
import { MonsterDescribers } from './mm-describers';
import { CreatureKin } from './mm-kin';
import { CreatureVariants } from '../creature-variants';
import { CreaturePortraits } from '../paintings/creature-portraits';
import type { CanonItemReader } from './catalog';
import geology from '../../data/catalog/geology.json';


// The Monster Manual: every creature Kyr can put in front of a company, from the species catalog and the creature
// generator's tables, and Orsino's bestiary with how much of it Kyr holds.
export class MonsterManual {
  readonly problems: Problem[] = [];
  constructor(readonly appendix: OrsinoAppendix, readonly items: CanonItemReader) {}
  book(): Book {
    return { id: 'mm', title: 'Monster Manual', intro: [
      'The creatures of Kyr. A species is a kind of creature statted by its own nature: a natural weapon and hide, a hit '
        + 'die, rolled or fixed qualities, the abilities it fights with and the traits it is born with. People are '
        + 'statted by ancestry and calling instead, and are in the Player\'s Handbook.',
      'Defeating a creature is worth its kind\'s experience for each of its levels: '
        + `${Object.entries(Advancement.table.species).map(([k, v]) => `${k} ${v}`).join(', ')}; a person `
        + `${Advancement.table.person}, or by ancestry (${Object.entries(Advancement.table.ancestry).map(([k, v]) => `${k} `
        + `${v}`).join(', ')}). A fight won is worth what its foes were, ten for the square of their number and 25 `
        + 'more, shared among the company members still standing at its end.',
      'A species acts as many times a turn as its kind does: most once, an owlbear or an angel twice, a dragon three '
        + 'times. Most of the bestiary is composed from Orsino\'s monster template and grows with level as the template '
        + 'does: every quality rises by one at levels 4, 12 and 20, and hit points by three a level.'],
    sections: [this.species(), this.devices(), this.variations(), this.natural(), this.traits(), this.plants(),
      this.orsino()] };
  }
  species(): Section {
    const types = [...new Set(Canon.catalogued.map(id => Canon.creature(id).type ?? 'monster'))].sort();
    const sections = types.map((type): Section => ({ id: `species-${type}`, title: /^(undead|fey)$/.test(type) ? HandbookText.capital(type) : `${HandbookText.capital(type)}s`,
      entries: Canon.catalogued.filter(id => (Canon.creature(id).type ?? 'monster') === type)
        .sort((a, b) => Canon.creature(a).name.localeCompare(Canon.creature(b).name)).map(id => this.creature(id)) }));
    return { id: 'species', title: 'Creatures', intro: ['Each kind, with what it fights with, by type. Habitat says where '
      + 'it is met. Temperament says how it meets a company that comes where it lives (the inhabitants rules in the '
      + 'Dungeon Master\'s Guide): it warns, bargains, keeps its post, strikes from hiding, falls on you at once, or '
      + 'slinks away, in the words the place gives it.', CreatureKin.common()], sections };
  }
  // What fights without being a creature (data/catalog/devices.json).
  devices(): Section {
    return { id: 'devices', title: 'Devices', intro: ['Engines, wards, barriers, charges and vessels: things that take part '
      + 'in a fight without being creatures. Each is set where it stands (Device turret.) and does what it was made to do '
      + 'whenever it can; nothing summons one, and none is met in a den.'],
    entries: Object.keys(Canon.devices).sort().map(id => this.creature(id)) };
  }
  static hitPoints(st: NonNullable<ReturnType<typeof Canon.creature>['statistics']>): string {
    if (st.hitDice) {
      return `${st.listedHp ?? Amounts.listed(st.hitDice)} (${st.hitDice}), whatever level it is met at`;
    }
    if (st.hitPoints) { return `${st.hitPoints}`; }
    const g = st.growth?.hitPoints;
    return g ? `${g.base} + Constitution modifier + ${g.perLevel} a level` : `d${st.hitDie ?? 0} a level`;
  }
  creature(id: string): Entry {
    const s = Canon.creature(id), st = s.statistics, kin = CreatureKin.parts(s);
    const armor = st?.armor ? this.items.definition(st.armor) : undefined;
    const worth = s.worth ? `${s.worth.base ? `${s.worth.base} + ` : ''}${s.worth.perLevel} experience a level`
      : `${Advancement.table.species[s.type ?? ''] ?? Advancement.table.species.monster!} experience a level`;
    const saves: [string, string][] = st?.saves ? [['Saves', Object.entries(st.saves).map(([kind, bonus]) =>
      `${HandbookText.capital(kind)} ${MonsterManual.signed(bonus)}`).join(', ')]] : [];
    const tongues: [string, string][] = s.tongues?.length
      ? [['Tongues', s.tongues.map(t => HandbookText.capital(t.replaceAll('_', ' '))).join(', ')]] : [];
    const facts: [string, string][] = [['Type', `${s.type ?? '—'} (${s.kind ?? 'monster'})`],
      ...armor?.armor ? [['Wears', `${armor.name}, armour ${armor.armor.ac}`] as [string, string]] : [],
      ...st?.hide ? [['Natural armour', MonsterManual.signed(st.hide)] as [string, string]] : [],
      ...st ? [['Hit points', MonsterManual.hitPoints(st)] as [string, string],
        ...st.actions && st.actions > 1 ? [['Actions a turn', String(st.actions)] as [string, string]] : [],
        ['Qualities', st.attributes === 'rolled' ? 'rolled (3d6 each)' : MonsterManual.scores(st.attributes)] as [string, string],
        ['Attack', this.attacks(st.attacks?.length ? st.attacks : [st.weapon])] as [string, string],
        ...saves] : [],
      ...Object.keys(CreatureKin.borne(s)).length ? [['Resists',
        MonsterManual.resistances(CreatureKin.borne(s))] as [string, string]] : [],
      ...MonsterManual.defenses(s.defenses).length ? [['Defenses', MonsterManual.defenses(s.defenses)] as
        [string, string]] : [],
      ...(s.abilities ?? []).some(a => Canon.abilities[a]?.spell) ? [['Spells a day', MonsterManual.castings()] as
        [string, string]] : [],
      ...s.material ? [['Made of', HandbookText.capital(s.material.replaceAll('_', ' '))] as [string, string]] : [],
      ...tongues,
      ...s.temperament ? [['Temperament', s.temperament] as [string, string]] : [],
      ...s.habitats?.length ? [['Found in', s.habitats.map(h => h.replace(/_/g, ' ')).join(', ')] as [string, string]] : [],
      ['Worth', worth]];
    return { id: `species:${id}`, title: s.name, status: HandbookStatus.of(s),
      kind: s.variantOf ? `a ${Canon.creature(s.variantOf).name.toLowerCase()}, altered` : s.type, facts,
      rules: [...(s.abilities ?? []).map(a => `${HandbookText.ability(a)}: ${HandbookText.mechanics(a) ?? 'no mechanics'}`),
        ...(s.traits ?? []).flatMap(t => HandbookText.trait(t).map(line => `${Canon.traits[t]?.name ?? t}: ${line}`))],
      rulesOf: [...(s.abilities ?? []).map(a => `ability:${a}`),
        ...(s.traits ?? []).flatMap(t => HandbookText.trait(t).map(() => `trait:${t}`))],
      ...MonsterManual.told(s.description, s.looks),
      ...kin.length ? { parts: kin } : {},
      notes: HandbookStatus.notes(s as Parameters<typeof HandbookStatus.notes>[0]),
      refs: [...(s.abilities ?? []).map(a => `ability:${a}`), ...(s.traits ?? []).filter(t => MonsterManual.natured(t))
        .map(t => `trait:${t}`), ...s.variantOf ? [`species:${Canon.resolve('species', s.variantOf).split('/')[0]}`] : [],
        ...CreatureKin.refs(id)],
      ...this.painted(id) };
  }
  // How many of its own spells a creature with no calling casts a day, until it rests (see DailyUses).
  static castings(): string {
    const { base, perLevel } = Canon.rules.combat.castings;
    return `${base} + ${perLevel === 1 ? '' : `${perLevel} × `}its level, its own powers drawing on them, back after a night's rest`;
  }
  // Its blow, or each of the blows of its round, one roll each (a dragon's claws, claws and bite: see AttackRoutine).
  attacks(weapons: string[]): string {
    const said = weapons.map(id => {
      const w = this.items.definition(id);
      return `${w?.name ?? id}${w?.weapon ? `, ${w.weapon.damage} ${w.weapon.type}` : ''}`;
    });
    return said.length > 1 ? `${said.join('; ')}, in one round` : said[0]!;
  }
  // A kind's painting, as play shows it (see CreaturePortraits); a device has none.
  private painted(id: string): Pick<Entry, 'painting'> {
    const painting = CreaturePortraits.canonicalPainting(id);
    return painting ? { painting } : {};
  }
  // What can make a creature other than its kind, one of each axis (data/catalog/variations.json).
  variations(): Section {
    const rows = Object.entries(CreatureVariants.variations);
    return { id: 'variations', title: 'Variations', intro: ['A creature is its kind with any of these laid over it, one '
      + 'of each axis: an old great rat, a frost wolf, a great brood-mother of the cave spiders. An author gives them in a '
      + 'Person (Variant elder.); a generated country lays them on what dens where the hint holds.'],
    table: { head: ['Variation', 'Axis', 'Called', 'What is seen', 'Adds', 'Laid on where'],
      // Spells on two lists share a title. Link to the version the creature actually uses.
      refs: rows.map(([, v]) => (v.abilities ?? []).map(a => 'ability:' + a)),
      rows: rows.map(([id, v]) => [id, v.axis, v.word, v.says,
        MonsterManual.adds(v) || '—', v.hint ?? 'never by chance: a story gives it']) } };
  }
  static adds(v: (typeof CreatureVariants.variations)[string]): string {
    return [...Object.entries(v.attributes ?? {}).map(([k, n]) => `${HandbookText.capital(k)} ${MonsterManual.signed(n)}`),
      ...v.health ? [`health ${MonsterManual.signed(v.health)} a level`] : [], ...(v.traits ?? []).map(t => Canon.traits[t]?.name ?? t),
      ...(v.abilities ?? []).map(a => HandbookText.ability(a))].join(', ');
  }
  // A creature's qualities are its scores, not a people's or a calling's bonuses: "strength 11", never "+11 strength"
  // (journey 6 of Mission 19, 7 November, found the ghoul's entry giving it eleven strength over and above a man's).
  static scores(a: Partial<Record<string, number>>): string {
    return Object.entries(a).filter(([, v]) => v !== undefined).map(([k, v]) => `${k} ${v}`).join(', ') || '—';
  }
  // A plant's grounds as a reader says them: a formation by its name ("clay vale", not clay_vale), a soil as written.
  // Journey 6 of Mission 19 (7 November) found the Encyclopedia giving a new plant's grounds as ids.
  static grounds(ids: string[]): string {
    const named = geology.formations as Record<string, { name: string }>;
    return ids.map(g => named[g]?.name.toLowerCase() ?? g.replace(/_/g, ' ')).join(', ');
  }
  static signed(n: number): string { return `${n > 0 ? '+' : ''}${n}`; }
  // Its typed defenses beside its fractions: what it is immune to, turns, reduces unless passed, and mends.
  static defenses(defenses: Species['defenses']): string {
    return (defenses ?? []).flatMap(d => d.kind === 'immunity' ? [`immune to ${d.to.join(', ')}`]
      : d.kind === 'resistance' ? d.mode === 'flat' ? [`${d.to.join(', ')} ${d.amount} off each blow`] : []
        : d.kind === 'reduction' ? [`turns ${d.amount} of a blow${d.unless?.length ? ` unless ${d.unless.join(d.all ? ' and ' : ' or ')}` : ''}`]
          : d.kind === 'fastHealing' ? [`heals ${d.amount} at the start of each turn`]
          : d.kind === 'spellResistance' ? [`resists spells (${d.amount})`] : [`mends ${d.amount} a turn${d.stoppedBy?.length ? ` unless struck by ${d.stoppedBy.join(' or ')}` : ''}`])
      .join('; ');
  }
  static resistances(r: Record<string, number>): string {
    return Object.entries(r).map(([k, v]) => v >= 1 ? `immune to ${k}` : v > 0 ? `${k} ${Math.round(v * 100)}%`
      : `${k} takes ${Math.round(-v * 100)}% more`).join(', ');
  }
  // What grows wild (data/catalog/plants.json): where, on what ground, what it gives and what it is good for, by its
  // plate (the owner's plants, 6 November: flavour, gathered where they grow; nothing yet made of them).
  plants(): Section {
    const entries = Object.entries(Canon.plants).sort(([, a], [, b]) => a.name.localeCompare(b.name))
      .map(([id, p]): Entry => {
        const gives = p.yields ? this.items.definition(p.yields) : undefined;
        const facts: [string, string][] = [['Grows in', p.habitats.map(h => Canon.habitats[h]?.name.toLowerCase() ?? h)
          .join(', ')], ...p.grounds?.length ? [['Does best on', MonsterManual.grounds(p.grounds)] as [string, string]] : [],
          ...gives ? [['Gathered', p.gathered ?? gives.name.toLowerCase()] as [string, string]] : [],
          ...p.uses?.length ? [['Good for', p.uses.join(', ')] as [string, string]] : [],
          ['Found', !p.abundance ? 'wherever it can grow' : p.abundance >= 5 ? 'often' : p.abundance >= 3 ? 'here and there'
            : 'seldom']];
        return { id: `plant:${id}`, title: p.name, status: HandbookStatus.of(p), kind: 'plant', facts,
          seen: [p.looks], ...p.stand && !p.stand.includes(p.looks) ? { text: [p.stand] } : {},
          ...p.portrait && CanonValidation.paintings.has(p.portrait) ? { painting: p.portrait } : {},
          ...p.yields && gives?.use ? { rules: [`${gives.name}: ${HandbookText.mechanics(`item:${p.yields}`) ?? gives.use}`] }
            : {} };
      });
    return { id: 'plants', title: 'Plants', intro: ['What grows wild in Imbar, and where: each is met where its country is, '
      + 'and more often on the rock it likes; what is gathered from it is carried away.'], entries };
  }
  // A trait of a creature's nature or affinity, which this book has an entry for.
  // A creature's look as one meeting it sees it, and its account apart; its description alone is what is seen, where no
  // look is written or the description holds it.
  private static told(description: string | undefined, looks: string | undefined): Pick<Entry, 'seen' | 'text'> {
    if (!looks || description?.includes(looks)) { return description ? { seen: [description] } : {}; }
    return { seen: [looks], ...description ? { text: [description] } : {} };
  }
  static natured(id: string): boolean { return ['nature', 'affinity'].includes(Canon.traits[id]?.category ?? ''); }
  traits(): Section {
    const entries = Object.entries(Canon.traits).filter(([id]) => MonsterManual.natured(id))
      .map(([id, t]) => CompanyChapters.trait(id, t.name, `${t.category} trait`));
    return { id: 'creature-traits', title: 'Creature traits', intro: ['What a creature\'s nature gives it: flight, size, an '
      + 'element it draws on or fears.'], entries };
  }
  natural(): Section {
    const entries = Object.entries(Canon.abilities).filter(([, a]) => a.kind === 'natural')
      .sort(([, a], [, b]) => a.name.localeCompare(b.name)).map(([id, a]): Entry => {
        const rules = HandbookText.mechanics(id);
        return { id: `ability:${id}`, title: a.name, status: HandbookStatus.of(a), kind: 'natural ability',
          ...rules ? { rules: [rules] } : {}, ...a.windup ? { facts: [['Wound up', a.windup]] } : {},
          ...a.description ? { seen: [a.description] } : {}, notes: HandbookStatus.notes(a) };
      });
    return { id: 'natural-abilities', title: 'Natural abilities', intro: ['What creatures do with their bodies: bites, '
      + 'breath, howls. A blow that must be wound up shows the turn before it falls.'], entries };
  }
  orsino(): Section {
    const a = this.appendix, d = MonsterDescribers;
    return { id: 'orsino-bestiary', title: 'Appendix: Orsino\'s bestiary', intro: [
      'Orsino composes a monster from a class (its stat line, weapon, hide, attacks a turn and worth), a type, an aspect, '
        + 'a terrain and a rank, with a colour for dragons and a substance for golems. Animals and elementals are their own '
        + 'tables. Each is listed with how much of it Kyr holds: most are still Orsino\'s data only.'],
    sections: [a.family('monsterClass', 'Monster classes', d.monsterClass),
      a.family('monsterType', 'Monster types', d.monsterType), a.family('animal', 'Animals', d.animal),
      a.family('elemental', 'Elementals', d.elemental),
      a.table('aspect', 'Aspects', [['Changes', MonsterDescribers.overlay], ['Abilities', MonsterDescribers.aspectAbilities]]),
      a.table('monsterRank', 'Ranks', [['Changes', MonsterDescribers.rank]]),
      a.table('dragonColor', 'Dragon colours', [['Breath', MonsterDescribers.weapon], ['Description', MonsterDescribers.description]]),
      a.table('golemSubstance', 'Golem substances', [['Changes', MonsterDescribers.scores]]),
      a.table('npcType', 'People by trade', [['Changes', MonsterDescribers.scores], ['Abilities', MonsterDescribers.abilities],
        ['Role', MonsterDescribers.role]])] };
  }
}
