import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { PlaySession } from '../src/session/play-session';
import { KeptParts } from '../src/presentation/kept-parts';
import { FirstKept } from '../web/engine/first-kept';
import { Digest } from '../src/session/digest';
import type { CreationChoice } from '../src/creation/creation-flow';
import type { Frame, Message } from '../src/creation/protocol';
import { HeroPage } from '../src/frame/hero-page';
import type { CreationState } from '../web/engine/engine-creation';
import { Creation } from '../web/engine/creation';
import { CreationRules } from '../src/creation/creation-rules';
import { ComposedGo } from '../web/reader/creation/composed-go';

// OR-08: a life made through the engine's own making (EngineCreation) has its start made ready once it is whole and
// only setting out is left (EngineStarts.readying), and Set out takes the one made ready for the life as it stands. Not
// at each choice before: a start the next choice gives up held the press after it (Roll again answered in 5 s and 11).
// Determinism: the game set
// out on is the very one a cold set-out with the same choices makes, its whole checkpoint alike (every name, every
// fact, every creature), after starts made ready for other choices were given up on the way.
class Making {
  static readonly seed = 'a1';
  static host() {
    const said: string[] = [];
    const host = new EngineHost((m: Message) => { if (m.kind === 'progress') { said.push(m.stage); } });
    return { host, said };
  }
  static async choose(host: EngineHost, choices: [CreationChoice, string][]) {
    for (const [step, value] of choices) { await host.handle({ kind: 'creation', step, value }); }
  }
  // Until the starts begun come to so many (each made ready, or set out on).
  static async until(started: { mock: { calls: unknown[] } }, n: number) {
    for (let i = 0; i < 600 && started.mock.calls.length < n; i++) { await new Promise(r => setTimeout(r, 50)); }
    expect(started.mock.calls.length).toBeGreaterThanOrEqual(n);
  }
  // On, by what each step stands at, to setting out: the life whole, whose start alone is made ready.
  static async whole(host: EngineHost): Promise<CreationState> {
    let made = await host.handle({ kind: 'creation' }) as CreationState;
    for (let i = 0; made.at !== 'go' && i < 20; i++) {
      made = await host.handle({ kind: 'creation', step: 'onward', value: '' }) as CreationState;
    }
    return made;
  }
  // told: the parts of the page worked out only now, by their keys (KeptParts); frame: what it shows, but how long it
  // took.
  static async setOut(host: EngineHost) {
    const told: string[] = [];
    KeptParts.told = key => { told.push(key); };
    const frame = FirstKept.said(await host.handle({ kind: 'set-out' }) as Frame);
    KeptParts.told = undefined;
    const session = host.played!;
    return { told, frame, checkpoint: JSON.stringify(session.checkpoint()), digest: Digest.of(session.campaign) };
  }
  static readonly first: [CreationChoice, string][] = [['presenting', 'he'], ['calling', 'mage']];
  static readonly last: [CreationChoice, string][] = [['calling', 'warrior'], ['presenting', 'she'], ['name', 'Ysolde']];
}

describe('a life made by the engine, set out on', () => {
  afterEach(() => { mock.restore(); });
  it('is the very game a cold set-out with the same choices makes, though made ready while it was chosen', async () => {
    const started = spyOn(PlaySession, 'start');
    // Made ready: a start for a mage begun and given up when the calling changes, then one for the life as it ends.
    const ready = Making.host();
    await ready.host.handle({ kind: 'world', seed: Making.seed });
    await Making.choose(ready.host, Making.first);
    await new Promise(r => setTimeout(r, 1500));
    expect(started.mock.calls.length).toBe(0);
    await Making.whole(ready.host);
    await Making.until(started, 1);
    await Making.choose(ready.host, Making.last);
    await Making.whole(ready.host);
    await Making.until(started, 2);
    await ready.host.handle({ kind: 'idle' });
    const prepared = await Making.setOut(ready.host);
    expect(started.mock.calls.length).toBe(2);
    expect(ready.said[0]).toBe('Placing its people');
    // Cold: the same choices, set out on at once, before anything was made ready.
    const cold = Making.host();
    await cold.host.handle({ kind: 'world', seed: Making.seed });
    await Making.choose(cold.host, [...Making.first, ...Making.last]);
    await Making.whole(cold.host);
    const fresh = await Making.setOut(cold.host);
    expect(cold.said[0]).toBe('Drawing the world');
    expect(started.mock.calls.length).toBe(3);
    expect(prepared.digest).toBe(fresh.digest);
    expect(prepared.checkpoint === fresh.checkpoint).toBe(true);
    // The page it opens on was told as it was made ready, so that none of it is worked out as Set out is pressed: the
    // ways to where the life could set out for had been searched from nothing (OR-13681).
    expect(prepared.frame === fresh.frame).toBe(true);
    expect(fresh.told.length).toBeGreaterThan(5);
    expect(prepared.told).toEqual([]);
  }, 240000);
  it('sets out with the weapon its name page shows in hand, the one struck best with', async () => {
    const { host } = Making.host();
    await host.handle({ kind: 'world', seed: Making.seed });
    await Making.choose(host, [['presenting', 'she'], ['calling', 'warrior']]);
    const { member } = await host.handle({ kind: 'creation' }) as CreationState, catalog = Creation.catalog();
    const calling = catalog.callings.find(c => c.id === member.classId)!;
    const shown = CreationRules.best(calling.weapons, member, catalog)?.id;
    expect(member.weapon).toBeUndefined();
    expect(shown).toBeTruthy();
    await host.handle({ kind: 'set-out' });
    expect(host.played!.transcript.drawn?.party?.[0]?.weapon).toBe(shown);
  }, 240000);
  // The making's last page shows the life as its own page will (EngineHero, DR-377): the very one that sets out, its
  // scores, its hit points, its armour and what it holds, with the reason it came for and its standing's own kit; an
  // opening that takes its gear away left out.
  it('shows the life whole before setting out, the one the country then begins with', async () => {
    const { host } = Making.host();
    await host.handle({ kind: 'world', seed: Making.seed });
    await Making.choose(host, [['presenting', 'he'], ['standing', 'commoner']]);
    const made = await Making.whole(host), f = await host.handle({ kind: 'set-out', opening: 'none' }) as Frame, now = HeroPage.of(f.screen)!.hero;
    const { likeness: before, ...shown } = made.hero!, { likeness: after, ...played } = now;
    expect(shown).toEqual(played);
    // A commoner's own dagger, no calling's arms.
    expect([shown.line, shown.figures.find(x => x.id === 'hand')?.value]).toEqual(['Human commoner, level 1', 'Dagger']);
    expect([before?.across, before?.down]).toEqual([after?.across, after?.down]);
    // Come home to a family, it is told by the family's name, and the page draws the whole of it under the name the
    // making has (OR-12907); under a name the engine has not answered for, the name alone.
    expect([made.named, shown.name]).toEqual(['Elfred', 'Elfred Underhill']);
    expect([ComposedGo.shown(made, 'Elfred'), ComposedGo.shown(made, '')]).toEqual([made.hero!, made.hero!]);
    expect([ComposedGo.shown(made, 'Odo').name, ComposedGo.shown(made, 'Odo').line]).toEqual(['Odo', '\u00a0']);
  }, 240000);
});
