import { describe, expect, it, spyOn } from 'bun:test';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';
import { Narrator } from '../../src/presentation/narrator';
import { EntityCard } from '../../src/ui/entity-card';
import { LedAgain } from '../../src/presentation/led-again';
import { LedUnchosen } from '../../src/presentation/led-unchosen';
import { ScreenModel } from '../../src/ui/screen-model';

// A reading of the page changes nothing (OR-2052's first case in the glance; DR-387): what is led again and what is
// passed over go by the pages the player was shown. A card opened over the page, or the page read ahead while the
// player still reads, tells it as an opening, and had put rows no page had drawn into that memory in place of those the
// player saw; which it was turned on whether the reading ahead came through before the next press.
const row = `
  Place hall "the hall" is room indoors.
  Place yard "the yard" is room outdoors.
  Place tower "the tower" is room indoors.
  Passage gate "the gate" is door between hall and yard.
  Passage stair "the stair" is door between hall and tower.
  Company party "You" of 1 at hall.
  Goal false.`;
const four = (t: Tiny) => t.glance.offer!.primary.map(o => o.label);
// A reader other than the player's page: read before every command, and what comes of the walk with it and without.
const readers: Record<string, (t: Tiny) => void> = {
  'the page read again as it is': t => { Narrator.leaf(t.campaign, t.screen); },
  'the page read ahead, as an opening': t => { Narrator.leaf(t.campaign, { ...t.screen }); },
  'a card opened': t => { EntityCard.of(t.campaign, 't__yard', 'player'); },
};
const walk = async (read?: (t: Tiny) => void) => {
  const t = await Tiny.start(row, { horizon: ['inhabitants'] }), seen = [four(t)];
  for (let n = 0; n < 2 * LedUnchosen.after + 2; n++) {
    read?.(t);
    await t.perform('wait(party)'); seen.push(four(t));
  }
  return seen;
};
describe('a reading of the page', () => {
  it('never changes the next page, whoever reads it', async () => {
    const alone = await walk();
    expect(new Set(alone.map(String)).size).toBeGreaterThan(1);
    for (const [name, read] of Object.entries(readers)) { expect([name, await walk(read)]).toEqual([name, alone]); }
  });
  // Held harder than by the next page, which only sometimes turns on it: a page read as leading with nothing the player
  // was shown leaves what they were shown remembered, and shown, takes its place.
  it('is remembered only where the page is shown', async () => {
    const t = await Tiny.start(row, { horizon: ['inhabitants'] });
    const led = () => [...LedUnchosen.remembered(t.campaign)?.shown ?? []];
    const was = led();
    expect(was).toContain('to:t__yard');
    const other = await Tiny.start(row.replace('Passage gate "the gate" is door between hall and yard.', ''),
      { horizon: ['inhabitants'] });
    Narrator.leaf(t.campaign, other.screen);
    expect(led()).toEqual(was);
    Narrator.shown(t.campaign, other.screen);
    expect(led()).not.toEqual(was);
    expect(LedAgain.of(t.campaign).mark).toBe(0);
  });
  // A fight's page is drawn while the act that began it is under way, and leads with nothing of the place: the page the
  // act was chosen from is the one remembered, or the aim is said to have stopped where the fight was (OR-13441).
  const road = (foe: string) => Tiny.start(`
    Place hall "the hall" is room indoors. Place yard "the yard" is room outdoors.
    Passage gate "the gate" is door between hall and yard.
    Company party "You" of 1 at hall.
    Person foe "the ${foe}" at yard { Species ${foe}. Level 1. Temperament ambush. Lair yard. }
    Place tower "the tower" is room indoors. Passage stair "the stair" is door between yard and tower.
    Objective climb when not been(party, tower) toward tower "Climb the tower.".
    Goal been(party, tower).`, { horizon: ['inhabitants'], party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
  const kept = (t: Tiny) => {
    const { r } = LedAgain.of(t.campaign) as unknown as
      { r: { stops: Map<string, unknown>; done: Map<string, Map<string, unknown>> } };
    return [[...r.stops], [...r.done].map(([at, by]) => [at, [...by]])];
  };
  it('is the page an act was chosen from, never one of the fight that came of it', async () => {
    const fought = async (draws: boolean) => {
      const t = (await road('rat')).follow('climb'), led = t.glance.acts.map(a => a.choice);
      let pages = 0;
      await t.session.command({ key: 'go(t__gate,t__yard)', quiet: true, unsealed: true }, battle => {
        if (draws) { Narrator.shown(t.campaign, ScreenModel.build(t.campaign)); pages++; }
        return Promise.resolve(battle.chosen());
      });
      return { pages, kept: [led, ...kept(t)] };
    };
    const alone = await fought(false), drawn = await fought(true);
    expect(drawn.pages).toBeGreaterThan(0);
    expect(drawn.kept).toEqual(alone.kept);
  });
  // No led life had drawn one, so no measure could tell what a fight's page did to the page after it: only a blind
  // player's game did (OR-13444). One a fight, as it first waits for them; none of a fight as good as won.
  it('has a fight\'s page among those that a led life draws, as the browser draws it', async () => {
    const drawn: [number, number][] = [], shown = spyOn(Narrator, 'shown');
    for (const foe of ['rat', 'wolf']) {
      const t = (await road(foe)).follow('climb'), g = Glanced.of(t.session);
      shown.mockClear();
      await g.perform('go(t__gate,t__yard)');
      // Beside the page where the company comes to stand; and no stop of the aim's is remembered of it.
      drawn.push([shown.mock.calls.length - 1, (kept(t)[0] as unknown[]).length]);
    }
    shown.mockRestore();
    expect(drawn).toEqual([[0, 0], [1, 0]]);
  });
});
