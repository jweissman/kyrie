import { describe, expect, it, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ActScan } from '../support/act-scan';
import { ActionPresentation } from '../../src/presentation/action-presentation';
import { RuleWords } from '../../src/narrative/rule-words';
import { ScreenModel } from '../../src/ui/screen-model';
import { EngagedRows } from '../support/engaged-rows';
import { Glanced } from '../support/glanced';
import { CommandRefused } from '../../src/campaign/command-refused';

// The hard scan's own fragment
// (doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)): what the kept worlds'
// scans (test/no-throw-s0, -s4, -s7, CI's suite and the night's) do to a world, done to a tiny one, and seen to find
// what it is there to find: two offers of one public id, and a throw in performing an act. The counterweight of the
// sev-0 is here, needing brawn or crowbar, with the crowbar given as the scan gives every means.
const stair = `
  Place top "the stair-head" is room indoors.
  Place foot "the stair-foot" is room indoors.
  Thing gear "the portal stone's counterweight" at top {
    State seized "The counterweight hangs jammed in its slot.".
    State turning "The counterweight runs free in its slot.".
    Change free "Lever the jammed counterweight free" from seized to turning needing brawn or crowbar.
  }
  Passage stair "the stair" is stair between top and foot taking 5 minutes opening when state(gear, turning) "Shut.".
  Initially Assert state(gear, seized).
  Company party "You" of 1 at top.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
// An occasion (OR-6160, the owner's play, 1 December: at Morwen Ashlock's table "Look at the Cards" and "Your
// Character" did nothing, the hand's moves behind a look at the cards): a game of shells at a stall, sat down to, its
// moves done at the stall, left by laying the shells down or by walking off.
const shells = `
  Place stall "the shell-stall" is room indoors.
  Place lane "the lane" is room indoors.
  Passage lanegate "the way out" is door between stall and lane taking 1 minutes.
  Thing game "the shells on the board" at stall {
    State idle "Three shells lie on the board.".
    State dealt "The shells go round under the man's hands.".
  }
  Initially Assert state(game, idle).
  Action sit "Sit down at the board for a round of shells" at stall {
    Requires not state(game, dealt). Time 1.
    On success { Retract state(game, idle). Assert state(game, dealt). Assert engaged_in(actor, game). }
  }
  Action guess_left(actor: group, site: place) "Point at the left shell" {
    Requires at(actor, site) and engaged_in(actor, game). Time 1.
    On success { Retract engaged_in(actor, game). Retract state(game, dealt). Assert state(game, idle). }
  }
  Action guess_right(actor: group, site: place) "Point at the right shell" {
    Requires at(actor, site) and engaged_in(actor, game). Time 1.
    On success { Retract engaged_in(actor, game). Retract state(game, dealt). Assert state(game, idle). }
  }
  Action fold(actor: group, site: place) "Lay the shells down, and let him keep the stake" {
    Requires at(actor, site) and engaged_in(actor, game). Time 1.
    On success { Retract engaged_in(actor, game). Retract state(game, dealt). Assert state(game, idle). }
  }
  Rule walked when engaged_in(party, game) and not at(party, stall) { Retract engaged_in(party, game). Retract state(game, dealt). Assert state(game, idle). }
  Company party "You" of 1 at stall.
  Goal false.`;
// News asked after at the stair-head until the company has been to the foot (OR-10720): offered as the scan reads the
// head, gone once it has stood everywhere.
const news = stair.replace('  Goal false.', `
  Action ask_foot "Ask what lies at the foot of the stair" at top { Requires not been(party, foot). Time 1. Result "Dust.". }
  Goal false.`);
// A lesson not yet earned (DR-510), asked for at the stair-head until the company has been to the foot and time has
// passed: still offered once it has stood everywhere, and ended by the wait that settles the world.
const lesson = stair.replace('  Goal false.', `
  Thing master "the master-at-arms" at top {
    State doubting "He looks you over, and is not much struck.".
    State struck "He nods to you.".
  }
  Initially Assert state(master, doubting).
  Rule earned when been(party, foot) and state(master, doubting) { Retract state(master, doubting). Assert state(master, struck). }
  Action ask_early "Ask the master-at-arms for a lesson" at top { Requires state(master, doubting). Time 1. Result "Come back when you have done something.". }
  Goal false.`);
const start = () => Tiny.start(stair, { party, horizon: ['probing', 'belongings'] });
const real = ActScan.tried.bind(ActScan);
describe('the hard scan', () => {
  it('stands the company everywhere with every means, presents and performs each act, and finds nothing here', async () => {
    const t = await start(), r = await ActScan.scan(t.journey);
    expect(r.means).toContain('crowbar');
    expect(r.places).toBe(2);
    expect(r.performed).toBeGreaterThan(1);
    expect(ActScan.said(r.found)).toEqual([]);
    expect(t.journey.holds('state', 'gear', 'seized')).toBe(true);
  });
  it('takes an offer outlived by standing everywhere as gone, and one offered and refused as a throw', async () => {
    const t = await Tiny.start(news, { party, horizon: ['probing', 'belongings'] }), r = await ActScan.scan(t.journey);
    expect([r.gone, ActScan.said(r.found)]).toEqual([['t__ask_foot'], []]);
    const s = await start(), real = s.session.command.bind(s.session);
    s.session.command = (given, controller) => given.key.includes('free')
      ? Promise.reject(CommandRefused.of(s.journey.campaign, given.key, 'command')) : real(given, controller);
    const refused = await ActScan.scan(s.journey);
    expect(refused.gone).toEqual([]);
    expect(ActScan.said(refused.found)).toEqual([expect.stringMatching(/Unavailable command: .*free/)]);
  });
  it('performs an act the settling itself ended as it was offered, the wait taken back (DR-510)', async () => {
    const t = await Tiny.start(lesson, { party, horizon: ['probing', 'belongings'] }), told: string[] = [];
    const tried = spyOn(ActScan, 'tried').mockImplementation(async (...[j, at, act, found]) => {
      const done = await real(j, at, act, found);
      if (act.includes('ask_early')) { told.push(`${j.holds('state', 'master', 'struck')} ${done}`); }
      return done;
    });
    try {
      const r = await ActScan.scan(t.journey);
      expect([r.gone, ActScan.said(r.found)]).toEqual([[], []]);
      expect(told).toEqual(['true false', 'false true']);
    } finally { tried.mockRestore(); }
  });
  it('reads the question an occasion leaves: its moves the four, no row idle (OR-6160)', async () => {
    const t = await Tiny.start(shells, { party, horizon: ['inhabitants', 'probing', 'belongings'] }), r = await ActScan.scan(t.journey);
    expect(r.performed).toBeGreaterThan(1);
    expect(ActScan.said(r.found)).toEqual([]);
    await t.journey.step('Sit down at the board for a round of shells');
    expect(ScreenModel.build(t.journey.campaign).engaged?.id).toBeDefined();
    expect(EngagedRows.idle(Glanced.of(t.journey.session).frame())).toEqual([]);
  });
  it('finds two offers of one public id', async () => {
    const t = await start(), present = ActionPresentation.present.bind(ActionPresentation);
    const spy = spyOn(ActionPresentation, 'present').mockImplementation((action, schemas) => {
      const c = present(action, schemas);
      return action.id.startsWith('wait') ? { ...c, id: 'wait' } : c;
    });
    try {
      const r = await ActScan.scan(t.journey, ActScan.places(t.journey), false);
      expect(r.found.filter(f => f.kind === 'collided').length).toBeGreaterThan(0);
    } finally { spy.mockRestore(); }
  });
  it('finds a throw in performing an act, and leaves the world as it was', async () => {
    const t = await start();
    const spy = spyOn(RuleWords, 'tell').mockImplementation(() => { throw new TypeError('a telling that throws'); });
    try {
      const r = await ActScan.scan(t.journey);
      expect(r.found.some(f => f.kind === 'thrown' && f.said.includes('a telling that throws'))).toBe(true);
    } finally { spy.mockRestore(); }
    expect(t.journey.holds('state', 'gear', 'seized')).toBe(true);
  });
});
