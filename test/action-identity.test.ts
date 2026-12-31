import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { Creation } from '../web/engine/creation';
import type { Frame } from '../src/creation/protocol';
import { PlaySession, type SessionCheckpoint } from '../src/session/play-session';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import { Digest } from '../src/session/digest';
import type { Expander } from '../src/session/taking-up';
import type { Offer } from '../src/presentation/offer';
import { Played } from './support/played';

// One action identity across clients (the owner, 15 November: audit the projection chain; the same action identities
// and the same authoritative outcomes in the browser, the terminal and a headless run). The offer is the glance's,
// built
// once, so what the page draws and what the terminal and the runner list are the same choices by the same ids,
// commands and words; and doing one, in either, comes to the same world and the same next offer.
class Identity {
  static async pair() {
    const host = new EngineHost(() => undefined);
    const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
    const frame = await host.handle({ kind: 'begin', campaign: Creation.generated, seed: 'wren', party,
      origin: 'wanderer' }) as Frame;
    const kept = JSON.parse(await host.handle({ kind: 'checkpoint' }) as string) as { checkpoint: SessionCheckpoint };
    // The country beyond drawn for the one as for the other, for the aim's row may be a way (HeldWay).
    const { held } = (host as unknown as { session: { held: { expander: Expander } } }).session;
    return { host, frame, terminal: PlaySession.resume(kept.checkpoint).extend(held.expander) };
  }
  static offer(offer: Offer | undefined): string[][] {
    return [...offer?.primary ?? [], ...offer?.rest ?? []].map(o => [o.choice, o.command ?? '', o.label, o.type]);
  }
  // As the terminal shows it, for a way that takes an aim up does so by the page it was seen on (HeldWay.offered).
  static terminal(s: PlaySession) { return Narrator.shown(s.campaign, ScreenModel.build(s.campaign)).glance; }
}
describe('one action identity across clients', () => {
  it('offers the same acts by the same ids, commands and words, follow among them, and does them alike', async () => {
    const { host, frame: first, terminal } = await Identity.pair();
    const page = first.leaf.glance, term = Identity.terminal(terminal);
    // The page's own rows for ways held by the host aside, the offer is the same.
    expect(Identity.offer(page?.offer)).toEqual(Identity.offer(term?.offer));
    expect(term?.acts.map(a => [a.choice, a.command, a.label, a.why])).toEqual(
      page?.acts.map(a => [a.choice, a.command, a.label, a.why]));
    const follow = term?.acts.find(a => a.why === 'held');
    if (follow) {
      const done = await host.handle({ kind: 'perform', command: follow.command! }) as Frame;
      await Played.leg(terminal, follow.command!);
      const kept = (host as unknown as { session: PlaySession }).session.campaign;
      expect(Digest.of(terminal.campaign)).toBe(Digest.of(kept));
      expect(Identity.offer(done.leaf.glance?.offer)).toEqual(Identity.offer(Identity.terminal(terminal)?.offer));
      // The aim taken up is offered no more; another the company holds may stand beside its gold (DR-652).
      expect(Identity.terminal(terminal)?.acts.map(a => a.choice)).not.toContain(follow.choice);
    }
  }, 300000);
});

// An action absent from the observation, or gone stale, is refused by the engine, whoever sends it (the owner, 15
// November: submitting an absent or stale action must be rejected).
describe('an absent or stale action', () => {
  it('is refused by the engine, in the page host and in the session alike', async () => {
    const { host, terminal } = await Identity.pair();
    for (const command of ['follow:no-such-aim', 'no_such_act(x)', 'go(nowhere,nowhere)']) {
      await expect(host.handle({ kind: 'perform', command })).rejects.toThrow();
      await expect(Played.leg(terminal, command)).rejects.toThrow();
    }
    // An aim followed is not offered again; asked again it is simply followed (no change), never a new one invented.
    const aim = ScreenModel.build(terminal.campaign).aims?.[0]?.follow;
    if (aim) {
      await Played.leg(terminal, aim);
      expect(ScreenModel.build(terminal.campaign).aims?.some(a => a.follow === aim)).toBe(false);
    }
  }, 300000);
});
