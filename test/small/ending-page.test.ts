import { RunnerEnding } from '../../src/cli/runner-ending';
import { RowDepth } from '../../src/frame/row-depth';
import { describe, expect, it } from 'bun:test';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Frame } from '../../src/creation/protocol';
import { EndingPage } from '../../src/presentation/ending-page';
import { ZxPages } from '../../web/reader/spectrum/zx-pages';
import { Obituary } from '../../src/narrative/obituary';
import { Tiny } from '../support/tiny';

// The end of a life is an engine page every client draws (OR-2416): how it ended, who they were, what they did, who
// fell with them, and its rows, the painted page's and the Spectrum's the same; the Spectrum draws it itself, never
// leaving it to the painted page. Setting-independent: a frame of its own.
const frame = (memorial: boolean) => ({ ending: { title: 'Fallen in the cellar', lines: ['The rats had the better.'],
  ...memorial ? { memorial: { country: 'x' } } : {} },
screen: { place: { id: 'cellar', name: 'the cellar' }, running: false, done: ['Lit the lamp.'], deeds: [{ text: 'Paid the debt.' }],
  party: [{ id: 'p1', name: 'Wenna', line: 'A human warrior', level: 2 }, { id: 'p2', name: 'Bran', line: 'An elf ranger',
    level: 1 }] } }) as unknown as Frame;
describe('the end of a life', () => {
  it('is the engine\'s page, its rows the two things that can be done', () => {
    const e = EndingPage.of(frame(true));
    expect(e).toMatchObject({ title: 'Fallen in the cellar', who: 'Wenna', what: 'A human warrior, level 2',
      lines: ['The rats had the better.'], did: ['Lit the lamp.', 'Paid the debt.'],
      fellows: 'With you: Bran, An elf ranger.' });
    expect(e.rows[0]!.label).toBe(RunnerEnding.again.label);
    expect(e.rows[0]!.label.length).toBeLessThanOrEqual(RowDepth.width);
    expect(e.rows.map(r => r.id)).toEqual([EndingPage.again, EndingPage.title]);
    expect(EndingPage.of(frame(false)).rows.map(r => r.label)).toEqual(['Back to the title']);
  });
  it('tells what the closing step told, before the ending\'s own words', async () => {
    const t = await Tiny.start(`Place hall "the long hall" is room. Relation settled(place).
      Action settle(actor: group, site: place) "Put your mark to the peace" at hall {
        Requires able(actor) and at(actor, site) and not settled(site). Time 10 minutes.
        On success { Assert settled(site). } Result "The reeve sands the ink.". }
      Rule bell when settled(hall) once says "Over the river a bell begins." { }
      Ending peace "The Peace of the Hall" when settled(hall) "The carts go over the bridge again.".
      Company party "You" of 1 at hall. Goal false.`, { horizon: ['services'], unread: true });
    await t.perform('t__settle(party,t__hall)');
    const { screen, leaf } = t, ending = Obituary.ending(t.campaign), e = EndingPage.of({ screen, leaf, ending });
    expect([e.title, ...e.lines]).toEqual(['The Peace of the Hall', 'The reeve sands the ink.',
      'Over the river a bell begins.', 'The carts go over the bridge again.']);
  });
  // "The company can no longer act. Injuries and deaths remain; the attempt has failed." had stood first, and largest.
  it('says of a company none of whom is standing the ending\'s own words alone', async () => {
    const t = await Tiny.start(`Place height "the height" is room outdoors.
      Hazard white_cold "the cold of the height" means "Deal (40d10) cold damage to ally.".
      Action lie(actor: group, site: place) "Lie down in the snow" at height {
        Requires able(actor) and at(actor, site). Time 1 minute.
        On success { Assert strikes(white_cold, actor). } Result "You lie down.". }
      Ending snow "The snow keeps you" when dead(party) "Nobody there knew your name.".
      Company party "You" of 1 at height. Goal false.`, { horizon: ['conflict'], unread: true });
    await t.perform('t__lie(party,t__height)');
    const { screen, leaf } = t;
    expect(screen.party.some(m => m.hp > 0)).toBe(false);
    const e = EndingPage.of({ screen, leaf, ending: Obituary.ending(t.campaign) });
    expect([e.title, ...e.lines]).toEqual(['The snow keeps you', 'Nobody there knew your name.']);
  });
  // "Begun again, the country … remembers you", over a next life met with "A new face": what is there of this one is
  // the stones, over the one who plays, and never over somebody of the country who is alive in it again (OR-13058).
  it('says what the country begun again has of the life lost, and over whom', async () => {
    const t = await Tiny.start(`Place height "the height" is room outdoors.
      Hazard white_cold "the cold of the height" means "Deal (40d10) cold damage to ally.".
      Action lie(actor: group, site: place) "Lie down in the snow" at height {
        Requires able(actor) and at(actor, site). Time 1 minute.
        On success { Assert strikes(white_cold, actor). } Result "You lie down.". }
      Company party "You" of 2 at height. Goal false.`, { horizon: ['conflict'],
      party: ['Tam', 'Emeny'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const })) });
    while (t.campaign.running) { await t.perform('t__lie(party,t__height)'); }
    const ending = Obituary.ending(t.campaign);
    expect(ending.lines.at(-1)).toBe('What you did there is in the story so far. Begun again, the country is as it was '
      + 'on its first day, but for stones heaped where Tam lies.');
    expect(ending.memorial).toMatchObject({ name: 'Tam', how: 'The cold of the height killed Tam.' });
  });
  it('is drawn by the Spectrum as a page of its own, its rows the engine\'s', () => {
    const app = { state: { phase: 'play', frame: frame(true), view: 'here', open: [] },
      opening: { again: () => undefined, title: () => undefined }, props: { query: new URLSearchParams() },
      menu: { choices: [], sections: [] } } as unknown as ReaderApp;
    const parts = ZxPages.ending(app);
    expect(parts.rows.map(r => [r.id, r.label])).toEqual(EndingPage.of(frame(true)).rows.map(r => [r.id, r.label]));
    expect(parts.title).toBe('Wenna');
    expect(parts.lines.map(l => l.text)).toContain('The rats had the better.');
  });
});
