import { Advancement } from '../src/rules/advancement';
import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Creation } from '../web/engine/creation';
import { Content } from '../src/content';
import { Canon } from '../src/canon/canon';
import { SpellSelection } from '../src/rules/spell-selection';
import { SpellKinds } from '../src/presentation/spell-kinds';
import { SpellLines } from '../src/presentation/spell-lines';
import { MechanicsText } from '../src/presentation/mechanics-text';
import { Glyphs } from '../web/reader/creation/glyphs';

// A school's or a god's spells are shown before it is chosen (OWN-15: a school had been its name and "First spells of
// abjuration"), and what is shown is what is had: the picks the page gives as chosen are legal by SpellSelection, and
// a protagonist made with them knows exactly the spells shown, no more and none fewer (an evoker had "picked" the
// Light its calling teaches, and set out a spell short). Each is drawn with the emblem of what it is for, and said in
// a line read from what it does: every die the line names is one the spell rolls (Magic Missile's inherited words had
// said 1d3 of a spell that rolls 1d4).
describe('the spells shown at creation', () => {
  const catalog = Creation.catalog();
  it('reserves the cheaper Wind Wall for Air at creation and during training', () => {
    for (const way of ['stormcaller', 'vitalist']) {
      const spec = Canon.traits[way]!, air = way === 'stormcaller';
      const plan = SpellSelection.plan(spec);
      expect(plan.levels[1]!.open.includes('wind_wall_air')).toBe(air);
      expect(plan.levels[2]!.open).toContain('wind_wall_divine');
      const student = new Content('domain').createCreature(ItemCatalog.canon, way, {
        raceId: 'human', classId: 'cleric', traits: [way], level: 17 });
      student.state.advances = { spells: 1, qualities: 0 };
      const all = [...student.base.abilities, ...student.state.learnedAbilities, ...Advancement.learnable(student)];
      expect(all.includes('wind_wall_air')).toBe(air);
      expect(all).toContain('wind_wall_divine');
      expect(all).toContain('dispel_magic_divine');
      expect(all).not.toContain('teleport_travel');
      const drawn = SpellSelection.grown(spec, { level: 17, classId: 'cleric' }, [],
        ids => ids.includes('wind_wall_air') ? 'wind_wall_air' : ids[0]!);
      expect(drawn.includes('wind_wall_air')).toBe(air);
    }
  });
  it('lets a wizard spend a lesson on a universal signature without changing the first hand', () => {
    const wizard = new Content('mark').createCreature(ItemCatalog.canon, 'writer', {
      raceId: 'human', classId: 'mage', traits: ['evoker'], level: 2 });
    expect(wizard.base.abilities).not.toContain('arcane_mark');
    wizard.state.advances = { spells: 1, qualities: 0 };
    Advancement.learn(wizard, 'arcane_mark');
    expect(wizard.state.learnedAbilities).toContain('arcane_mark');
    expect(wizard.state.advances.spells).toBe(0);
  });
  it('keeps field-only rituals out of enemy spell draws', () => {
    for (const way of [...Canon.classes.mage!.specializations!, ...Canon.classes.cleric!.specializations!]) {
      const field = (id: string) => Canon.abilities[id]!.world && !Content.ability(id)!.effects.length;
      const spells = SpellSelection.prepare(Canon.traits[way]!, 17, ids => ids.find(field) ?? ids[0]!);
      expect(spells.filter(field), way).toEqual([]);
    }
  });
  const ways = catalog.callings.flatMap(c => c.specializations.filter(t => t.spells)
    .map(t => [c.id, t.id, t] as const));
  it('are shown for every school and every god, and nothing for a warrior\'s or a monk\'s way', () => {
    expect(ways.map(([c]) => c).sort()).toEqual([...Array<string>(18).fill('cleric'), ...Array<string>(15).fill('mage')]);
    for (const c of catalog.callings.filter(k => k.id === 'warrior' || k.id === 'monk')) {
      expect(c.specializations.every(t => !t.spells && !t.picks)).toBe(true);
    }
  });
  it.each(ways)('are the spells a %s of %s is made with, given as chosen', (calling, id, way) => {
    const plan = SpellSelection.plan(Canon.traits[id]!);
    expect(() => SpellSelection.validate(plan, way.picks!, id)).not.toThrow();
    const made = new Content('first-spells').createCreature(ItemCatalog.canon, 'p', { name: 'Ada', raceId: 'human', classId: calling,
      traits: [id], spells: way.picks });
    const known = made.base.abilities.filter(a => Canon.abilities[a]?.spell);
    expect(way.spells!.map(s => s.id).sort()).toEqual([...known].sort());
    expect(new Set(way.spells!.map(s => s.id)).size).toBe(way.spells!.length);
    for (const s of way.spells!) {
      expect([s.name, s.line, s.does].every(Boolean)).toBe(true);
      expect(`${s.line} ${s.does}`).not.toMatch(/floor|bonusSpellDC|#|undefined/);
      expect(SpellKinds.emblems).toContain(s.kind as typeof SpellKinds.emblems[number]);
      // A cycle's dice are read as a random's (Prismatic Spray, on the evoker's card since SRD case 35).
      const effects = Content.abilities.find(a => a.id === s.id)!.effects
        .flatMap(e => e.kind === 'random' || e.kind === 'cycle' ? e.effects : [e]);
      const ignition = Content.ability(s.id)!.spell?.ignition;
      const rolled = [...ignition ? [MechanicsText.amount(ignition, SpellLines.actor)] : [], ...effects.flatMap(e => [
        ...e.rolledHitDice ? [MechanicsText.amount(e.rolledHitDice, SpellLines.actor)] : [],
        ...'amount' in e && e.amount ? [MechanicsText.amount(e.amount, SpellLines.actor)] : [],
        ...e.kind === 'apply' ? [MechanicsText.duration(e.duration, e.clock)] : []])].join(' ').replace(/\s+/g, '');
      for (const die of `${s.line} ${s.does}`.match(/\d+d\d+/g) ?? []) {
        expect([s.id, rolled]).toEqual([s.id, expect.stringContaining(die)]);
      }
    }
  });
  it('shows every spell without leaking a dice expression into the preview', () => {
    const blast = Content.abilities.find(a => a.id === 'whelming_blast')!;
    expect(SpellLines.of(blast)).toContain('1d6 per 2 caster levels, at least 1d6, to 5d6');
    for (const a of Content.abilities.filter(a => a.spell)) {
      expect(SpellLines.of(a), a.id).not.toMatch(/floor\(|roll\(|cappedLevel|bonusSpellDC|#|undefined|^$/i);
    }
  });
  it('names a god\'s domain by the domain, and its clerics\' title only behind Details', () => {
    const cleric = catalog.callings.find(c => c.id === 'cleric')!.specializations;
    const domains = cleric.map(t => Canon.traits[t.id]!.spellAccess!.domain!);
    expect(cleric.map(t => t.name)).toEqual(domains.map(d => d.charAt(0).toUpperCase() + d.slice(1)));
    expect(cleric.find(t => t.id === 'vitalist')).toMatchObject({ name: 'Life', title: 'Vitalist', who: 'cleric of Life' });
    const missile = SpellLines.of(Content.abilities.find(a => a.id === 'magic_missile')!);
    expect(missile).toBe('1d4+1 force to one foe, once at the first level, five times by the ninth');
  });
  it('gives a mage the Light its calling teaches, and never as one of its picks', () => {
    for (const t of catalog.callings.find(c => c.id === 'mage')!.specializations) {
      expect(t.spells!.filter(s => s.id === 'conjure_light').map(s => s.own)).toEqual([true]);
      expect(t.picks).not.toContain('conjure_light');
    }
    // An evoker's first-level picks have one of its own school's among them besides the Light, which is of it too, and
    // not three: a set for the first day, not three blows (DR-383, OR-10937).
    const evoker = catalog.callings.find(c => c.id === 'mage')!.specializations.find(t => t.id === 'evoker')!;
    const first = evoker.spells!.filter(s => s.level === 1 && !s.own);
    const own = first.filter(s => Canon.abilities[s.id]?.spell?.school === 'evocation');
    expect([first.length, own.length]).toEqual([3, 1]);
  });
  it('draws each school, god and way, and each thing a spell is for, with an emblem of its own', () => {
    const emblems = [...catalog.callings.flatMap(c => c.specializations.map(t => t.id)), ...SpellKinds.emblems];
    expect(emblems.filter(id => !Glyphs.has(id))).toEqual([]);
  });
  // A wanderer's trade until chosen is one the calling may have.
  it('gives each calling a trade of its own for one who brings only their trade', () => {
    for (const c of catalog.callings) {
      const trade = catalog.backgrounds.find(b => b.id === c.trade);
      expect([c.id, !!trade && (!trade.calling || trade.calling === c.id)]).toEqual([c.id, true]);
    }
  });
});
