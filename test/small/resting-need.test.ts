import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { ToldPart } from '../../src/frame/scene-told';
import type { CreatureStore } from '../../src/creature-store';
import { Act } from '../../web/reader/stage/act';
import { GlanceStage } from '../../web/reader/stage/glance';

// What the company wants for, and what bars its way on, said in the telling (OR-11255; the owner, 24 December: "'The
// stair behind the pivot door' in small caps beneath the narration", on no ground). The page had drawn the glance's
// need over the rows, each part a line of small capitals on the bare painting, so that a barred way's name read as a
// heading of nothing.
const hall = `
  Place hold "the old hold" is site at 0, 0.
  Place porch "the porch" is room within hold at 0, 0 underground.
  Place choir "the choir" is room within hold at 1, 0 underground.
  Relation shut(entity). Entity door: entity "the pivot-door".
  Company party "You" of 1 at porch.
  Passage stair "the stair behind the pivot-door" is stair between porch and choir
    opening when not shut(door) "A door of stone stands closed across the stair.".
  Initially Assert shut(door).
  Goal false.`;
class Rested {
  static page(t: Tiny): string {
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const app = { state: { frame, open: [], keyed: false, cursor: 0, view: 'here' }, menu: QuestionMenu.drawn(frame, 'here', []),
      props: { query: new URLSearchParams() }, choose: () => undefined, setState: () => undefined,
      hover: () => undefined } as unknown as ReaderApp;
    return renderToStaticMarkup(createElement(GlanceStage.View, { app, draw: Act.draw(app), apart: true }));
  }
}
describe('what bars the way on', () => {
  it('is the last thing told, in the telling\'s own column, and nothing stands between it and the rows', async () => {
    const t = await Tiny.start(hall, { horizon: [] }), html = Rested.page(t);
    const [told, rows] = html.split('data-region="do"');
    expect(t.glance.need?.join(' ')).toContain('The stair behind the pivot-door');
    // The door is said once: the place's own line has it, so the need says only what is left to say.
    expect(told!.match(/closed across the stair/g)).toHaveLength(1);
    expect(told).toMatch(/<p class="need" data-id="need">Nothing here leads on[^<]*<\/p><\/div>/);
    expect(rows).not.toContain('data-id="need"');
  });
  it('is one line, without what the telling has said already', () => {
    const door = 'The stair behind the pivot-door: A door of stone stands closed';
    const line = (told: ToldPart[], need = ['Hungry', 'No light', door]) =>
      renderToStaticMarkup(createElement(GlanceStage.Need, { need, told }));
    expect(line([])).toBe(`<p class="need" data-id="need">Hungry. No light. ${door}.</p>`);
    expect(line([{ kind: 'dark', text: 'It is dark here.' }])).toBe(`<p class="need" data-id="need">Hungry. ${door}.</p>`);
    expect(line([{ kind: 'place', lines: ['A door of stone stands closed.'] }], [door])).toBe('');
    expect(line([{ kind: 'place', lines: ['You fall asleep.'] }], ['Hild: asleep'])).toContain('Hild: asleep');
  });
});
// The hurt had been told as a count, "Nell: 2 of 8, poisoned" (OR-11400), beside a ring in the aside that shows it.
describe('who is hurt', () => {
  const told = async (part: number): Promise<string | undefined> => {
    const party = [{ name: 'Nell', raceId: 'human', classId: 'warrior' }] as never;
    const t = await Tiny.start(hall, { horizon: [], party });
    const { creatures } = t.campaign as unknown as { creatures: CreatureStore };
    const lease = creatures.acquire([t.campaign.readout.partyIds[0]!]);
    try {
      lease.creatures[0]!.state.hp = Math.floor(t.screen.party[0]!.maxHp * part);
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    t.campaign.refreshProjection();
    t.look(true);
    return t.glance.need?.find(n => n.startsWith('Nell'));
  };
  it('is said in words, how badly, and never as a count', async () => {
    expect(await Promise.all([0.2, 0.45, 0.8].map(told))).toEqual(['Nell: near death', 'Nell: badly hurt', undefined]);
  });
});
