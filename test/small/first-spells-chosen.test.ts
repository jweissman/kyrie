import { ItemCatalog } from '../../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { CreationFlow } from '../../src/creation/creation-flow';
import { CreationDefaults } from '../../src/creation/creation-defaults';
import { CreationPages } from '../../src/creation/creation-pages';
import { FirstHand } from '../../src/creation/first-hand';
import { FirstSpells } from '../../src/creation/first-spells';
import { Content } from '../../src/content';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { Heroes } from '../../src/presentation/hero-shown';
import type { Setting } from '../../src/creation/protocol';

// A caster's first spells given, and changed by whoever wants to (the owner, 28 December: the page of spells "is
// largely miserable; I think it should be only an option if you want to customize"; DR-383, OR-10937). Creation asks no
// step of them; every school and every god sets out with something to attack with, something to defend with and
// something to use where nobody is fighting, one at least its own art's. A row at setting out opens the choice, in the
// frame's own pages of rows: which to change, then what in its place, and back, the hand whole at every step.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'spells', names)] };
const made = (calling: string, way?: string) => {
  const flow = new CreationFlow(setting, Creation.catalog());
  for (const [id, v] of [['presenting', 'she'], ['you', 'human'], ['sign', 'sign_ship'], ['calling', calling],
    ...way ? [['specialty', way]] : []]) { flow.choose(id as never, v!); }
  return flow;
};
// Every step gone on from, as a player who asks for nothing else comes to setting out.
const out = (flow: CreationFlow) => {
  const asked: string[] = [];
  while (flow.current() !== 'go') { asked.push(flow.current()); flow.choose('onward', ''); }
  return asked;
};
const page = (flow: CreationFlow) => flow.spells().at(-1)!;
const ways = Creation.catalog().callings.flatMap(c => c.specializations.filter(w => w.first)
  .map(w => [c.id, w.id, w.first!.school] as const));

describe('a caster\'s first spells', () => {
  it('let every school and every god attack, defend and do something outside a fight, by its own art too', () => {
    const lacking = ways.flatMap(([calling, way, school]) => {
      const own = FirstSpells.own(calling), first = FirstSpells.picks(way, own).slice(0, 3);
      const has = new Set([...first, ...own].flatMap(id => FirstHand.serves(id)));
      const strikes = first.some(id => FirstHand.serves(id).includes('attack')), arts = first.some(id => school.includes(id));
      return strikes && arts && has.size === FirstHand.uses.length ? [] : [`${way}: ${first.join(', ')}`];
    });
    expect([ways.length, lacking]).toEqual([32, []]);
  });

  it('are no step of the making: a mage and a cleric go from their way to setting out', () => {
    for (const [calling, way] of [['mage', 'evoker'], ['cleric', 'vitalist']]) {
      const flow = made(calling!, way);
      expect(out(flow)).not.toContain('learn');
      expect(flow.steps().some(s => s.id === 'learn' || s.id === 'instead')).toBe(false);
    }
  });

  it('are opened from setting out by one row, for a caster alone, and never before it', () => {
    expect([made('mage', 'evoker').learn()?.label, made('cleric', 'vitalist').learn()?.label, made('warrior').learn()])
      .toEqual(['Choose other spells', 'Choose other prayers', undefined]);
    const warrior = made('warrior');
    out(warrior);
    warrior.choose('to', 'learn');
    expect(warrior.current()).toBe('go');
  });

  it('are changed one for another, the hand whole at every step, and known by the life set out with', () => {
    const flow = made('mage', 'evoker'), rest = flow.member.spells!.slice(3), [a, b, c] = flow.member.spells!;
    out(flow);
    flow.choose('to', 'learn');
    expect([flow.current(), page(flow).cards.map(x => x.id)]).toEqual(['learn', [a!, b!, c!, 'kept']]);
    // An attack asked for another: the attacks first, the art's own before the rest, a page of the frame's at a time.
    flow.choose('learn', a!);
    expect(flow.current()).toBe('instead');
    const near = page(flow).cards.slice(0, 3);
    expect(near.every(x => FirstHand.serves(x.id).includes('attack'))).toBe(true);
    expect(CreationPages.of(page(flow), 0)!.shown.length).toBe(3);
    expect(page(flow).cards.some(x => [a, b, c, 'conjure_light'].includes(x.id))).toBe(false);
    // Back lets it stand; another taken comes back to the three.
    flow.choose('back', '');
    expect([flow.current(), flow.member.spells]).toEqual(['learn', [a!, b!, c!, ...rest]]);
    flow.choose('learn', b!);
    flow.choose('instead', 'sleep');
    expect([flow.current(), flow.member.spells]).toEqual(['learn', [a!, 'sleep', c!, ...rest]]);
    flow.choose('learn', 'kept');
    expect(flow.current()).toBe('go');
    const way = Creation.catalog().callings.find(x => x.id === 'mage')!.specializations.find(t => t.id === 'evoker')!;
    expect(CreationDefaults.allowed(flow.member.spells, way)).toBe(true);
    const known = new Content('spells').createCreature(ItemCatalog.canon, 'pc', { ...flow.member, raceId: 'human', classId: 'mage' })
      .base.abilities;
    expect([known.includes('sleep'), known.includes(b!)]).toEqual([true, false]);
  });

  it('keep one of the art: what would leave none is shut, and says so', () => {
    const flow = made('mage', 'evoker'), [a] = flow.member.spells!;
    out(flow);
    flow.choose('to', 'learn');
    flow.choose('learn', a!);
    expect(page(flow).cards.find(x => x.id === 'sleep')!.shut).toBe('One must be of evocation');
    flow.choose('instead', 'sleep');
    expect([flow.current(), flow.member.spells![0]]).toEqual(['instead', a!]);
    flow.choose('instead', 'firebolt');
    expect(flow.member.spells![0]).toBe('firebolt');
  });

  it('are shown on the character\'s page, the three first, each said by what it does', () => {
    const page = (classId: string, way: string) => {
      const c = new Content('spells').createCreature(ItemCatalog.canon, 'pc', { name: 'Ada', raceId: 'human', classId,
        traits: [way], spells: FirstSpells.picks(way, FirstSpells.own(classId)) });
      return Heroes.of({ name: 'Ada', line: 'human', level: 1, hp: 4, maxHp: 4 }, CharacterSheets.sheet(ItemCatalog.canon, c)).known!;
    };
    const mage = page('mage', 'evoker');
    // Reduce Person wins the open pick in this hand. The specialist pick stays Magic Missile.
    expect([mage.head, ...mage.spells.map(x => x.value)]).toEqual(['Spells', 'Magic Missile', 'Reduce Person',
      'Detect Secret Doors', 'Dancing Lights']);
    expect(mage.spells[2]!.said).toBe('Detect Secret Doors. Finds a hidden catch and lets it go.');
    expect(mage.more).toBe('seven more');
    expect(page('cleric', 'vitalist').head).toBe('Prayers');
  });

  it('are offered each under one name', () => {
    const asked = Creation.catalog().callings.flatMap(c => c.specializations.map(w => ({ way: w.id,
      open: (w.first?.open ?? []).map(p => p.id) })));
    const protections = (way: string) => asked.find(x => x.way === way)!.open.filter(p => /^protection_from/.test(p));
    expect([protections('evoker'), protections('abjurer'), protections('oathkeeper')])
      .toEqual([['protection_from_evil_arcane'], ['protection_from_evil_arcane'], ['protection_from_evil']]);
    // Protection from Law belongs to Chaos and stays available beside Slip Bonds.
    expect(protections('chaotician')).toEqual(['protection_from_evil', 'protection_from_law']);
  });
});
