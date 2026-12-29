import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Tiny } from '../support/tiny';
import { PlaySession } from '../../src/session/play-session';
import { ScreenModel } from '../../src/ui/screen-model';
import { Persona } from '../../src/ports/persona';
import { QualityWords } from '../../src/presentation/quality-words';
import { PersonaFacts } from '../../src/campaign/persona-facts';
import { ActorValues } from '../../src/rules/actor-values';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import type { CreatureStore } from '../../src/creature-store';
import { PersonaStory, type PersonaShown } from '../../src/presentation/persona-story';

// Who each of the company is (eco's persona; the owner, 3 and 4 December): drawn by the person template, the one way a
// person is made, keyed by their own identity, kept on their record and held by the world (core.kyr's persona), and
// shown on their page in four quarters of words under what is told of them (PersonaStory), never a word with its
// figure, nor a word for a quality's faculty (OR-7999). Their wealth is the company's coin and their sway its
// station, where the world holds one. The SRD six and names are drawn as before (OR-7420 derives them).
const place = (of: number, station = '') => `
  Place yard "the yard" is room outdoors.
  Company party "You" of ${of} at yard.${station ? `\n  Initially Assert stationOf(party, ${station}).` : ''}
  Goal false.`;
const table = join(import.meta.dir, '../../data/generation/tables/persona.json');
const words = (JSON.parse(readFileSync(table, 'utf8')) as {
  personaWords: { groups: Record<string, string[]> } }).personaWords.groups;
const sheets = (t: Tiny | PlaySession) => {
  const screen = t instanceof Tiny ? t.screen : ScreenModel.build(t.campaign);
  return screen.party.map(m => (m as { sheet?: { persona?: PersonaShown } }).sheet?.persona);
};
const members = (s: PlaySession) => s.campaign.readout.creatures
  .filter(c => s.campaign.readout.partyIds.includes(c.id));

describe('a person\'s persona', () => {
  it('is told of each of the company in lines of their own (OR-12761)', async () => {
    const t = await Tiny.start(`${place(2)} Initially Assert restful(yard).
      Initially Set quantity(party, rations) to 3.`, { horizon: ['care'], party: ['Tilda', 'Edwy'].map(name => ({ name,
      raceId: 'human', classId: 'ranger' })) });
    // Two as hale as each other, whose hale has one line; the second of a word more, which has lines too.
    const hale = (more: Record<string, number> = {}) => Persona.order.map(w =>
      ({ vigor: 6, ...more } as Record<string, number>)[w] ?? 3).join('');
    const { creatures } = t.campaign as unknown as { creatures: CreatureStore };
    const lease = creatures.acquire(t.campaign.readout.partyIds);
    lease.creatures.forEach((c, i) => { c.persona = hale(i ? { valor: 5 } : {}); });
    lease.commit(lease.creatures); lease.release();
    await t.look().perform('rest(t__yard)');
    const told = sheets(t).map(p => p!.told);
    expect(told.map(p => p.includes('not been ill a day'))).toEqual([true, false]);
    expect(told[1]).toContain('Edwy');
  });
  it('is drawn by the person template, keyed by who they are, beside the qualities and name drawn as before', () => {
    const made = (seed: string) => new Content(seed).createCreature(ItemCatalog.canon, 'hero', { raceId: 'elf',
      classId: 'mage' });
    const a = made('persona-a'), again = made('persona-a'), b = made('persona-b');
    expect(Persona.valid(a.persona)).toBe(true);
    expect(again.persona).toBe(a.persona);
    expect(b.persona).not.toBe(a.persona);
    // Someone else made in the same place (another name and calling) is someone else.
    const other = new Content('persona-a').createCreature(ItemCatalog.canon, 'hero', { raceId: 'human',
      classId: 'thief', name: 'Nell' });
    expect(other.persona).not.toBe(a.persona);
    // A creature that is no one's (a wolf) has none.
    expect(new Content('persona-a').createCreature(ItemCatalog.canon, 'w', { raceId: 'wolf' }).persona).toBeUndefined();
  });
  it('keeps the words an author gave them (a Person\'s Persona, OR-7445) over the draw, and draws the rest as before', () => {
    const made = (persona?: Record<string, number>) => new Content('persona-a').createCreature(ItemCatalog.canon, 'pilot',
      { raceId: 'human', classId: 'thief', ...persona ? { persona } : {} });
    const drawn = Persona.unpack(made().persona!), given = Persona.unpack(made({ wit: 6, demeanor: 2 }).persona!);
    expect([given.wit, given.demeanor]).toEqual([6, 2]);
    expect(Object.entries(given).filter(([w]) => !['wit', 'demeanor'].includes(w)))
      .toEqual(Object.entries(drawn).filter(([w]) => !['wit', 'demeanor'].includes(w)));
    expect(() => made({ wiit: 6 })).toThrow('No persona word wiit');
  });
  it('is held by the world and told, every word of theirs on the page once by its quarter, none with a figure', async () => {
    const t = await Tiny.start(place(3), { horizon: [], party: [['Ada', 'warrior'], ['Bel', 'mage'], ['Cor', 'cleric']]
      .map(([name, classId]) => ({ name, raceId: 'human', classId })) });
    const shown = sheets(t);
    expect(shown.map(p => /^\w+/.exec(p!.like)![0])).toEqual(['Ada', 'Bel', 'Cor']);
    expect(shown[0]!.words.map(q => q.quarter)).toEqual(['Body', 'Standing', 'Mind', 'Nature']);
    // Every word but those that grade a quality's own faculty, which the quality's word says (OR-7999).
    const faculties = Object.values(QualityWords.faculty);
    expect([...PersonaStory.said].sort())
      .toEqual(Object.keys(words).filter(w => !faculties.includes(w)).sort());
    // Each word the page says is the world's fact of them.
    const ref = t.campaign.module.entities.find(e => e.creatureId === t.screen.party[0]!.id)!.id;
    const held = PersonaStory.said.map(a =>
      Persona.word(a, t.world.number({ kind: 'call', name: 'persona', args: [ref, `persona_${a}`] })));
    expect(shown[0]!.words.flatMap(q => q.words).sort()).toEqual(held.sort());
    expect(shown.map(p => `${p!.told} ${p!.like}`).join(' ')).not.toMatch(/\d|\{|\[|undefined/);
  });
  // A warrior told as mighty had been held as brawn 1 (OR-13532): six words are one with the ability score they grade.
  it('is held by the world as their ability scores say, in the six words that stand for one', async () => {
    const t = await Tiny.start(place(3), { horizon: [], party: [['Ada', 'warrior'], ['Bel', 'mage'], ['Cor', 'cleric']]
      .map(([name, classId]) => ({ name, raceId: 'human', classId })) });
    expect([3, 9, 10, 12, 14, 16, 18, 24].map(n => ActorValues.graded(n))).toEqual([1, 1, 2, 3, 4, 5, 6, 6]);
    t.screen.party.forEach((m, i) => {
      const ref = t.campaign.module.entities.find(e => e.creatureId === m.id)!.id;
      for (const [quality, word] of Object.entries(Persona.faculty)) {
        const held = t.world.number({ kind: 'call', name: 'persona', args: [ref, `persona_${word}`] });
        expect([word, held]).toEqual([word, ActorValues.graded(members(t.session)[i]!.base[quality as 'strength'])]);
      }
    });
  });
  it('is the same on replay, and kept and opened again', async () => {
    const t = await Tiny.start(place(1), { horizon: [] }), replay = await Tiny.start(place(1), { horizon: [] });
    expect(sheets(replay)).toEqual(sheets(t));
    expect(members(replay.session).map(c => c.persona)).toEqual(members(t.session).map(c => c.persona));
    const kept = PlaySession.resume(t.session.checkpoint());
    expect(members(kept).map(c => c.persona)).toEqual(members(t.session).map(c => c.persona));
    expect(kept.canonical()).toBe(t.session.canonical());
    expect(sheets(kept)).toEqual(sheets(t));
  });
  it('says the company\'s wealth by its coin, and its sway by its station', async () => {
    const t = await Tiny.start(place(1, 'station_aristocrat'), { horizon: ['station'] }), c = members(t.session)[0]!;
    const standing = sheets(t)[0]!.words.find(q => q.quarter === 'Standing')!.words;
    expect(standing).toContain(Persona.word('wealth', PersonaFacts.wealth(c.state.gold)));
    expect(standing).toContain('influential');
    expect([0, 7, 8, 59, 60, 2000].map(n => PersonaFacts.wealth(n))).toEqual([1, 1, 2, 2, 3, 6]);
  });
});
