import { Quartered } from './support/quartered';
import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { KeptGame, type KeptState } from '../web/engine/kept-game';
import { Played } from './support/played';
import { Reopened } from './support/reopened';
import { EngineHost } from '../web/engine/engine-host';
import { Called } from './support/called';

// A game kept in the browser is its state, kept after every command, and the world it is played in, kept once. Put
// back together, it is the game it was: every fact in the order the world held it, and the same things happen next.
class Kept {
  static async played(steps: number) {
    const w = await WorldAssembler.assemble('thorn', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'thorn', w.source);
    await this.walk(s, steps, 0);
    return s;
  }
  // Commands chosen by their place in what is offered, so two sessions in the same state make the same choices.
  static async walk(s: PlaySession, steps: number, from: number) {
    const done: string[] = [];
    for (let i = from; i < from + steps; i++) {
      const ids = PlayerView.choices(s.campaign).map(c => c.choice.id)
        .filter(id => /^(go|wait|talk_to|take_leave|ask)/.test(id));
      const event = await Played.leg(s, ids[(i * 7) % ids.length]!);
      done.push(JSON.stringify([event.action, event.changes]));
    }
    return done;
  }
}
describe('a game kept in the browser', () => {
  it('keeps its world once and its state after each command, and is the same game put back together', async () => {
    const s = await Kept.played(6), first = KeptGame.keyed(s.checkpoint());
    await Kept.walk(s, 12, 6);
    const checkpoint = s.checkpoint(), state = KeptGame.split(checkpoint, first, []);
    // Read from the world itself, relation by relation, it is the same state.
    expect(KeptGame.split(checkpoint, first, [], s.campaign.world)).toEqual(state);
    // The state is a small part of the whole: the world's facts are not in it, only how they differ.
    expect(JSON.stringify(state).length * 4).toBeLessThan(JSON.stringify(checkpoint).length);
    const whole = KeptGame.join(JSON.parse(JSON.stringify(state)), JSON.parse(first.text));
    // The same facts, in the order it held them (the order the world's rules read them in), and the state as it was.
    expect(whole.checkpoint.save.state.world.relations).toEqual(checkpoint.save.state.world.relations);
    expect(Object.keys(whole.checkpoint.save.state)).toEqual(Object.keys(checkpoint.save.state));
    // What happens next is what would have happened.
    const back = PlaySession.resume(whole.checkpoint);
    expect(back.canonical()).toBe(s.canonical());
    expect(await Kept.walk(back, 8, 18)).toEqual(await Kept.walk(s, 8, 18));
    // A world's key is its contents': the same text, the same key.
    expect(KeptGame.key(first.text)).toBe(first.key);
  }, 120000);
  // A thing given in play comes into the world as it is given: the world kept before it had no such thing, and a game
  // in which Bask had given the corn-store key would not open (Mission 19). The state keeps it, beside the world kept
  // once (OR-10482; the whole world had been kept again for it).
  it('keeps something given with its state, beside the world kept before it, and opens as it was', async () => {
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared,
      { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'kite', w.source), first = KeptGame.keyed(s.checkpoint(true));
    // To the merchant, and the corn-store's job asked of him, whichever cause the town drew (rats, runaway or
    // apprentice: each job's ask gives its key): by the topic's id, not its words.
    // The notice read first: a job is asked after only by one who has heard of it (OR-370); read, it has told the
    // company what the matter is with the merchant (OR-423).
    await Played.leg(s, 'region__s1_u_notice_read(party,region__s1_green)');
    await Played.leg(s, (await Quartered.choice(s, Called.town(s).like(/^Take {merchant}'s door/)))!.choice.id);
    await Played.leg(s, PlayerView.choices(s.campaign).find(x => /^region__s1_u_(rats|runaway|apprentice)_job_ask$/
      .test(x.choice.id))!.choice.id);
    const checkpoint = s.checkpoint(true);
    expect(KeptGame.still(first, checkpoint)).toBe(true);
    const kept = JSON.parse(JSON.stringify(KeptGame.split(checkpoint, first, []))) as KeptState;
    expect(kept.checkpoint.save.introduced?.map(e => e.type)).toEqual(['item']);
    // Kept without it, as the browser had kept it, it would not open.
    const without = structuredClone(kept);
    delete without.checkpoint.save.introduced;
    const stale = KeptGame.join(without, JSON.parse(first.text));
    expect(() => PlaySession.resume(stale.checkpoint, { trusted: true })).toThrow(/creature facts/);
    const whole = KeptGame.join(kept, JSON.parse(first.text));
    expect(PlaySession.resume(whole.checkpoint, { trusted: true }).canonical()).toBe(s.canonical());
  }, 120000);
  // The world it was opened with is the one kept there (OR-10494): it had been written and posted whole again after the
  // first act of every game taken up. What came into it in play is still the state's to keep.
  it('is taken up again without its world being kept again', async () => {
    EngineHost.keeps = true;
    try {
      const first = await Reopened.begun();
      await first.act(/hall/); await first.act(/lantern/);
      const { key, world } = first.posted[0]!;
      let last = first;
      for (const name of [/lane/, /hall/]) {
        const next = await Reopened.opened(last.posted.at(-1)!.save, world!.text);
        expect(next.session.canonical()).toBe(last.session.canonical());
        expect(next.session.campaign.module.entities.filter(e => e.id === 'lantern_given1').length).toBe(1);
        await next.act(name);
        expect(next.posted.map(m => [m.key, !!m.world])).toEqual([[key, false]]);
        last = next;
      }
    } finally { EngineHost.keeps = false; }
  }, 20000);
});
