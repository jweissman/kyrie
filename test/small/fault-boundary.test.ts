import { afterEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { ActWhole } from '../../web/engine/act-whole';
import { Campaign } from '../../src/campaign/campaign';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { ScreenModel } from '../../src/ui/screen-model';
import { Narrator } from '../../src/presentation/narrator';
import { PlayerView } from '../../src/presentation/player-view';
import { Digest } from '../../src/session/digest';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// Fault injection at the boundary (BRIEF §5C, "a command commits exactly once or fails explicitly without partial
// mutation of world, creature state, time, inventory, history or view"): a command that throws partway, in a rule of
// the world, in the act's own effects, or in a presentation step after the act (its feedback, its screen, its
// telling), commits nothing, and the next command works. A throw within the session's own phases is
// test/command-faults' (the rules' words, the telling, the undertakings, the digest, the words marked told, the
// watches); this is the host's boundary, where the page's engine (EngineHost, and the guard over it) builds the frame
// of the act after the session has ended the command. There, a frame that could not be built had left the act done
// (the world moved, its step kept, its turn's history written) and its telling lost: an act that lies.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place byre "the byre" is room at 1, 0 indoors.
  Passage door "the byre door" is door between yard and byre.
  Item garnet "a jewelled box" is jeweled_box at yard.
  Company party "You" of 1 at yard.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
type Faulted = { target: object; key: string };
const restore: (() => void)[] = [];
afterEach(() => { while (restore.length) { restore.pop()!(); } });
// Made to fail the first time it is reached from now on.
const failOnce = ({ target, key }: Faulted): { failed: boolean } => {
  const t = target as Record<string, (...a: unknown[]) => unknown>, was = t[key]!, seen = { failed: false };
  t[key] = function (this: unknown, ...a: unknown[]) {
    if (!seen.failed) { seen.failed = true; throw new Error(`injected: ${key}`); }
    return was.apply(this, a);
  };
  restore.push(() => { t[key] = was; });
  return seen;
};
// Everything a command could change, each by its name: the world, each creature, the time, what the company carries,
// the history, the record, the receipts, and the view (the player's question, its rows in order, the host's story).
const state = (s: PlaySession, host: EngineHost) => {
  const c = s.campaign, read = c.readout;
  return { digest: Digest.of(c), world: c.world.key(), elapsed: read.elapsed,
    creatures: JSON.stringify(read.creatures.map(x => [x.id, x.state])),
    carried: JSON.stringify(c.world.of('t__garnet')),
    history: c.history.length, steps: s.transcript.steps.length, focus: JSON.stringify(s.focus),
    view: JSON.stringify(PlayerView.choices(c).map(x => [x.choice.id, x.choice.name])),
    story: (host as unknown as { log: unknown[] }).log.length };
};
const take = (s: PlaySession) => PlayerView.choices(s.campaign)
  .find(x => /^take_item\(.*garnet/.test(x.choice.id))!.choice.id;

class Faults {
  // Faulted once on the act's way (the garnet taken, after a wait): everything it could change, by name (state),
  // unchanged, the receipt undone, and the same act done again the game in which the fault never happened.
  static async fail(fault: Faulted): Promise<void> {
    const t = await Tiny.start(yard, { party, horizon: ['belongings'] }), s = t.session;
    const host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = s;
    await host.handle({ kind: 'perform', command: 'wait' });
    const before = state(s, host), canonical = s.canonical(), command = take(s), seen = failOnce(fault);
    await expect(host.handle({ kind: 'perform', command })).rejects.toThrow(/injected/);
    expect(seen.failed).toBe(true);
    expect(state(s, host)).toEqual(before);
    expect(s.canonical()).toBe(canonical);
    expect(s.receipts.at(-1)).toMatchObject({ id: command, revision: before.steps, outcome: 'undone' });
    const frame = await host.handle({ kind: 'perform', command }) as Frame;
    expect(frame.screen.place.id).toBe(t.journey.at('party')!);
    const plain = await Tiny.start(yard, { party, horizon: ['belongings'] }), other = new EngineHost(() => undefined);
    (other as unknown as { session: PlaySession }).session = plain.session;
    await other.handle({ kind: 'perform', command: 'wait' });
    await other.handle({ kind: 'perform', command });
    expect(s.canonical()).toBe(plain.session.canonical());
  }
}

describe('a command that throws partway, at the page\'s engine', () => {
  it('takes back every field of the host\'s telling by a name the host has', () => {
    const host = new EngineHost(() => undefined) as unknown as Record<string, unknown>;
    expect(ActWhole.shown.filter(k => !(k in host))).toEqual([]);
  });
  it('commits nothing when a rule of the world throws, and the next command works', async () => {
    await Faults.fail({ target: CampaignTick, key: 'rules' });
  });
  it('commits nothing when the act\'s own effects throws, and the next command works', async () => {
    await Faults.fail({ target: Campaign.prototype, key: 'apply' });
  });
  it('commits nothing when the act\'s feedback throws, and the next command works', async () => {
    await Faults.fail({ target: ActionFeedbackView, key: 'read' });
  });
  it('commits nothing when the screen built after it throws, and the next command works', async () => {
    await Faults.fail({ target: ScreenModel, key: 'build' });
  });
  it('commits nothing when the telling of it throws, and the next command works', async () => {
    await Faults.fail({ target: Narrator, key: 'leaf' });
  });
});
