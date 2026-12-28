import { describe, expect, it } from 'bun:test';
import { KyrTemplates, type KyrSection } from '../src/world/kyr-template';
import { OriginPrologue } from '../src/world/origin-prologue';
import { PlayerView } from '../src/presentation/player-view';
import { Tiny } from './support/tiny';
import { ToldOfPage } from '../scripts/census/told-of-page';
import { MenuTree } from '../src/frame/menu-tree';
import type { Frame } from '../src/creation/protocol';

// Whoever is met on the way in is told as they were met only while they are so (a blind run at 79405209, 26 December:
// a woman whose door two men had just taken off her was "a woman pulling a door along the road by a rope" on the next
// page, at the inn by the fire, and over her own talk). Each meeting of data/origins/prologue.kyrt, answered in every
// way it offers, whoever is come to the inn after it.
class Road {
  static readonly sections = OriginPrologue.template.sections.filter(s => s.group !== 'base');
  // The meeting alone, between a road and an inn.
  static async start(section: KyrSection) {
    const base = OriginPrologue.template.sections.filter(s => s.group === 'base');
    return Tiny.start(`Place lane "the lane" is settlement outdoors. Place taproom "the taproom" is room within lane.
      Place road "the road" is room within lane outdoors.
      Passage gateway "the way in" is passage between road and taproom.
      Company party "You" of 1 at road. Initially Set quantity(party, gold) to 9.
      Initially Set quantity(party, rations) to 3.
      ${KyrTemplates.runs([...base, section].flatMap(s => s.lines),
        { approach: 'road', inn: 'taproom', home: 'lane', folk: 'human' }, 'prologue').join('\n')} Goal false.`,
      { horizon: ['services', 'needs', 'probing', 'belongings', 'inhabitants'], pages: true });
  }
  // An act done by its id, or by the first offered of its kind; not done where the road does not offer it (a fight).
  static async act(t: Tiny, id: string): Promise<boolean> {
    const found = PlayerView.choices(t.campaign).find(c => c.choice.id.startsWith(id))?.choice.id;
    if (found) { await t.perform(found); }
    return !!found;
  }
  // Whoever the page has here, by the whole of what they are told as.
  static told(t: Tiny): Map<string, string> { return new Map(t.screen.people.map(p => [p.id, p.name])); }
  // The page as it stands once what came of the answer is read.
  static page(t: Tiny): Frame {
    t.look();
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    return { ...frame, question: MenuTree.question(frame, { kind: 'place', page: 0 }) } as Frame;
  }
}
describe('whoever was met on the way in', () => {
  it.each(Road.sections.map(s => [s.option, s] as const))('is told as they were met only on the road: the %s', async (_, section) => {
    const met = Road.told(await Road.start(section));
    expect(met.size).toBeGreaterThan(0);
    const ways = (await Road.start(section)).campaign.module.actions.filter(a =>
      a.success.some(c => c.kind === 'assert' && c.call.name.endsWith('answered'))).map(a => a.id);
    expect(ways.length).toBeGreaterThan(1);
    let come = 0;
    for (const way of ways) {
      const t = await Road.start(section);
      if (!await Road.act(t, way) || !await Road.act(t, 'go(')) { continue; }
      come += Road.told(t).size;
      // The wagoner is told by his trade, on the road and off it.
      for (const [id, name] of [...Road.told(t)].filter(([who]) => who !== 't__carter')) { expect([way, id, name]).not.toEqual([way, id, met.get(id)!]); }
    }
    expect(come).toBeGreaterThan(1);
  });
  // A new life's first page had said "The gatherer … is here" with a place among its four empty, and no page had a row
  // of hers till the company came to the inn (DR-500, OR-12665).
  it('has something to say on the road to whoever helped them, among the four of the page that tells of them', async () => {
    for (const who of ['pedlar', 'gatherer', 'woodcutter']) {
      const section = Road.sections.find(s => s.option === who)!, first: string[] = [];
      const ways = (await Road.start(section)).campaign.module.actions.filter(a =>
        a.success.some(c => c.kind === 'assert' && c.call.name.endsWith('answered'))).map(a => a.id);
      for (const way of ways) {
        const t = await Road.start(section);
        if (!await Road.act(t, way)) { continue; }
        const page = Road.page(t);
        expect([way, ToldOfPage.read(page)!.none]).toEqual([way, []]);
        if (page.question!.place!.rows.some(r => r.label === `Talk to the ${who}`)) { first.push(way); }
      }
      expect([who, first.length]).toEqual([who, 2]);
    }
  });
});
