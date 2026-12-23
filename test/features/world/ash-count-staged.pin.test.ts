import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Placed } from '../../support/placed';
import tables from '../../../data/situations/ash-count/tables.json';

// The Ash's Count (OR-2162): one kit of the library, staged by a place's own Kyr where the census found it written
// forty times. The place binds the road the collectors come down, the hiding-place of the First Count's coin, the
// collector and the men (people of its own, with its own stats), and its own relation of having dealt with them, so
// that a way past of the place's own (a local's help) settles the count as the kit's ways do. Played each way: the
// coin found, and the collectors sent off by it, by the Ash's oath, by its tally-board, by the place's own way, or
// fought; its lines drawn by the country, or given by the staging in its own words.
describe('the Ash\'s count, staged', () => {
  const place = (given = '', leader = 'brice') => `Module t "A fen gate" {
  Place gate "the sea-gate" is room at 0, 0 outdoors.
  Place tower "the Warden's tower" is room at 1, 0 outdoors.
  Passage stair "the tower stair" is passage between gate and tower.
  Company party "You" of 1 at gate.
  Relation tDealt(group). Relation tWarned(group).
  Person brice "Captain Sallow Brice" nowhere {
    Role "an Ash collector". Ancestry human. Calling thief. Level 4.
  }
  Person weighmen "Brice's weigh-men" nowhere {
    Role "Ash collectors". Ancestry human. Calling warrior. Level 2. Numbers 3.
  }
  Person wickens "Wickens" at gate { Role "a charcoal-burner". }
  Stage count "the Ash's count" of ash-count at gate {
    hiding bound to tower.
    leader bound to ${leader}.
    force bound to weighmen.
    dealt_with bound to tDealt.
${given}  }
  Topic warn with wickens "Ask Wickens about the weigh-men" when not tWarned(actor) once {
    Says "'Smoke,' says Wickens. 'They count what they can see.'".
    On discuss { Assert tWarned(actor). }
  }
  Action smoke(actor: group, site: place) "Turn the vents and lose the tally in the smoke" {
    Requires able(actor) and at(actor, site) and at(actor, gate) and at(weighmen, gate) and tWarned(actor)
      and not tDealt(actor).
    Time 5 minutes.
    On success { Assert tDealt(actor). Retract at(weighmen, gate). Retract at(brice, gate). }
    Result "The clamp sends a low blue smoke across the gate, and the weigh-men follow the wrong plume.".
  }
}`;
  const start = (given = '', leader = 'brice') => Tiny.start(place(given, leader), { pages: true, horizon: ['conflict', 'canon', 'belongings'], seed: 'tiny' });
  const name = (t: Tiny, id: string) => t.campaign.module.entities.find(e => e.id === `tcount__${id}`)?.name;
  const begun = async (t: Tiny) => { t.journey.assert('befell', 'ash_count_begun'); await t.play('=+1'); };
  const here = (t: Tiny, who: string) => t.journey.holds('at', `t__${who}`, 't__gate');
  // A line as the page says it: the places and people it names by their names.
  const said = (t: Tiny, id: string) => name(t, id)!.replace(/\{(\w+)\}/g, (all, e: string) =>
    t.campaign.module.entities.find(x => x.id === e)?.name ?? all);
  const told = (t: Tiny) => t.journey.screen().observed.map(o => o.text).join(' ');
  const marsh = (table: keyof typeof tables) => (tables[table] as { groups: Record<string, string[]> }).groups;

  it('hides the First Count\'s coin in the place, found by a search its country draws', async () => {
    const t = await start();
    Placed.at(t.journey, 't__tower');
    await t.play('=+1');
    expect(marsh('countHint').marsh!.map(h => h.replace('{hiding}', 'the Warden\'s tower'))).toContain(told(t));
    expect(told(t)).toBe(said(t, 'hint'));
    await t.play(said(t, 'seek'));
    expect(t.journey.holds('tcount__found', 'party')).toBe(true);
    expect(t.journey.page).toMatch(/bronze disc/);
  }, 10000);

  it('brings the collectors down the road once the count begins, and sends them off by the coin, the oath or the board',
    async () => {
      for (const [way, setup] of [['offer_coin', (t: Tiny) => t.journey.give('count_coin')],
        ['show_oath', (t: Tiny) => t.journey.assert('befell', 'company_sworn_ash')],
        ['show_tally', (t: Tiny) => t.journey.give('ash_tally')]] as const) {
        const t = await start();
        await begun(t);
        expect(here(t, 'brice') && here(t, 'weighmen')).toBe(true);
        expect(t.journey.matches(said(t, way)).length).toBe(0);
        setup(t);
        await t.play(said(t, way));
        expect(t.journey.holds('t__tDealt', 'party')).toBe(true);
        expect(here(t, 'brice') || here(t, 'weighmen')).toBe(false);
        expect(told(t)).toContain('No chalk is left at the sea-gate');
      }
    }, 10000);

  it('is settled by the place\'s own way past as by the kit\'s, and stays settled', async () => {
    const t = await start();
    await begun(t);
    await t.play('Ask Wickens about the weigh-men', 'Turn the vents');
    expect(t.journey.holds('t__tDealt', 'party')).toBe(true);
    expect(t.journey.matches(said(t, 'offer_coin')).length + t.journey.matches('Stand against').length).toBe(0);
    await t.play('=+6');
    expect(here(t, 'weighmen')).toBe(false);
  }, 10000);

  it('may be fought; a force with no captain binds both parts to itself', async () => {
    const t = await start('', 'weighmen');
    await begun(t);
    expect(here(t, 'weighmen')).toBe(true);
    expect(here(t, 'brice')).toBe(false);
    await t.play('Stand against');
    expect(t.journey.page).toContain('Brice’s weigh-men close on you across the sea-gate.');
    expect(t.journey.page).not.toContain('Captain Sallow Brice');
  }, 10000);

  it('says what the staging gives in place of a draw, and draws the rest by the country given', async () => {
    const own = await start('    Given board_up "A grey board stands on the sea-bank, every boat chalked beneath it.".\n'
      + '    Given terrain "frost".\n');
    await begun(own);
    expect(told(own)).toContain('A grey board stands on the sea-bank, every boat chalked beneath it.');
    expect(marsh('countSaved').frost!.map(s => s.replace('{road}', 'the sea-gate'))).toContain(said(own, 'road_clear'));
  }, 10000);

  it('refuses a relation it is not given, and a line it does not say', async () => {
    const refused = (given: string) => start(given).then(() => 'loaded', (e: Error) => e.message);
    expect(await refused('    Given chorus "A grey board.".\n'))
      .toMatch(/gives chorus, which ash-count's tables do not draw/);
    expect(await Tiny.start(place().replace('dealt_with bound to tDealt.', 'dealt_with bound to tNothing.'),
      { pages: true, horizon: ['conflict', 'canon', 'belongings'], seed: 'tiny' }).then(() => 'loaded', (e: Error) => e.message))
      .toMatch(/binds dealt_with to tNothing, which this module does not declare/);
  }, 10000);
});
