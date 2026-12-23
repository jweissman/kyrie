import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Message } from '../src/creation/protocol';
import { ChoiceList } from '../src/presentation/choice-list';
import { PlaySession } from '../src/session/play-session';
import { ItemCatalog } from '../src/item-catalog';
import { World } from 'kyr-lang';
import { CreatureFacts } from '../src/campaign/creature-facts';
import { CreatureStore } from '../src/creature-store';
import { PlayerView } from '../src/presentation/player-view';
import { Held } from '../web/reader/stage/held';
import { Tiny } from './support/tiny';

// A fight's page closed as the last blow landed, and the place came back at once with the fight told over again
// in it: the outcome, the wounds and what was gained were never seen together. The page now holds the fight once it
// has ended, the last blows, how it ended and what it was worth, until the player goes on; and the place does not
// tell the blows again. Wenna, made hard to kill, sees off a den's hounds in a hall of its own, in the page's own host
// (OR-9510: it had drawn a1 and stood in its barrow halls, among the embalmers' bone hounds).
const hall = `
  Place hall "the hall" is room at 0, 0 indoors.
  Person hounds "the hounds" at hall { Role "a hound". Species hound. Numbers 3. Level 3. Lair hall. }
  Company party "You" of 1 at hall.`;
class Hounds {
  // Each turn of Wenna's is fought as the page would have her, or as the player chooses (a blow struck).
  static async host(seen: Frame[] = [], hp = 300, choice?: string) {
    const t = await Tiny.start(hall, { horizon: ['inhabitants'], seed: 'hall',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] as never });
    const checkpoint = t.session.checkpoint(), save = checkpoint.save;
    for (const m of save.creatures.filter(x => save.state.partyIds.includes(x.id))) {
      m.base.maxHp = 300; m.state.hp = hp;
    }
    save.state.world = CreatureFacts.project(new World(save.module, save.state.world), save.definition!.actors,
      new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
    const session = PlaySession.resume(checkpoint);
    const host: EngineHost = new EngineHost((m: Message) => {
      if (m.kind === 'frame') { seen.push(m.frame); setTimeout(() => void host.handle({ kind: 'fight', choice }), 0); }
    });
    (host as unknown as { session: PlaySession }).session = session;
    return { host, session };
  }
  static async attack(host: EngineHost, session: PlaySession) {
    const attack = PlayerView.choices(session.campaign).find(c => /^Attack/.test(c.choice.name))!;
    return await host.handle({ kind: 'perform', command: attack.choice.id }) as Frame;
  }
}

describe('a fight the company begins', () => {
  // It opens on what began it, never on what was told before (a fight with bats begun by the company had opened on
  // "Brann lights a torch.": play 13).
  it('does not open on what was told before the command that began it', async () => {
    // Hurt as she comes to it, so that the fight is her page's: at her full three hundred it is reckoned easily won
    // since 28 December (OR-1396: the hounds' modifiers the SRD's), and fought through as one act (Foregone).
    const seen: Frame[] = [], { host, session } = await Hounds.host(seen, 80);
    const before = (await host.handle({ kind: 'perform', command: 'wait' }) as Frame).leaf.exchange?.lines
      .map(l => l.text) ?? [];
    expect(before.length).toBeGreaterThan(0);
    await Hounds.attack(host, session);
    const opened = seen.find(f => f.combat)!.opening;
    expect(opened.filter(l => before.includes(l))).toEqual([]);
  });
});

describe('a fight that has ended', () => {
  it('is held on its page, how it ended and what it was worth, until the player goes on', async () => {
    const { host, session } = await Hounds.host(), frame = await Hounds.attack(host, session);
    expect(frame.combat?.outcome).toBe('fighters');
    expect((frame.combat!.after ?? []).some(l => /^The fight is won\b/.test(l))).toBe(true);
    expect(frame.combat!.after!.some(l => /^Wenna gains \d+ experience\.$/.test(l))).toBe(true);
    expect(frame.combat!.foes.every(f => f.down)).toBe(true);
    // Its page calls the hounds as the place did, and the account afterwards does: never by their number in the fight.
    // (How many the den draws is the den's: two before the standing scenarios, three since.)
    // By their kind, as the owner ruled (4 December, OR-7456): "the hound" (in a1's halls, "the skeletal hound"), told
    // apart only as targets.
    const names = frame.combat!.foes.map(f => f.name), apart = frame.combat!.foes.map(f => f.told);
    expect(names.length).toBeGreaterThan(1);
    expect(names).toEqual(names.map(() => 'the hound'));
    expect(apart).toEqual(names.map((_, i) => `Hound ${i + 1}`));
    expect(frame.combat!.exchanges.filter(e => /hound \d/.test(e.text))).toEqual([]);
    // Going on is all there is to do; the place it goes on to does not tell the blows over again.
    expect(ChoiceList.all(ChoiceList.combat(frame.combat!)).map(c => c.label)).toEqual(['Go on']);
    const told = frame.leaf.exchange?.lines.map(l => l.text) ?? [];
    expect(told.filter(l => / falls\.$| hits | damage /.test(l))).toEqual([]);
    // The journal keeps the fight as it was.
    expect(frame.entries.at(-1)!.lines.some(l => / falls\.$/.test(l))).toBe(true);
    // The next command's page is the place's.
    expect((await host.handle({ kind: 'perform', command: 'wait' }) as Frame)
      .combat).toBeUndefined();
  });
});

// A fight that ended the story turned the page to its end as the last blow was struck: the act last chosen in it, and
// what came of it, were never seen (the cold playtest: "Strike again -> straight to end screen; my last strike's result
// never shown"). It is held on its page like any other, how it was lost after the blows that lost it, and going on
// from it is going on to the end. Wenna, worn down (enough left of her to choose a blow before the third-level hounds
// bite), strikes at them and falls.
describe('a fight that ends the story', () => {
  it('shows the last act chosen in it before the end', async () => {
    const seen: Frame[] = [], { host, session } = await Hounds.host(seen, 14, 'melee');
    const frame = await Hounds.attack(host, session), fight = frame.combat!;
    expect(frame.screen.running).toBe(false);
    expect(frame.ending?.lines.length).toBeGreaterThan(0);
    expect(fight.outcome).toBe('goblins');
    expect(fight.after).toContain('The fight is lost.');
    // The last time the player chose, and everything from it on: her blow, and the bites that ended it.
    const chosen = seen.filter(f => f.combat?.ours).at(-1)!, from = chosen.combat!.exchanges.length;
    const last = fight.exchanges.filter(e => e.n >= from);
    expect(last[0]!.actor).toBe(chosen.combat!.actor);
    expect(last[0]!.text).toMatch(/^Wenna (hits|strikes at|lands)/);
    expect(last.at(-1)!.text).toContain('Wenna falls.');
    // The page is the fight's, and going on from it is going on to the end.
    expect(Held.page(frame)).toBe('combat');
    expect(ChoiceList.all(ChoiceList.combat(fight)).map(c => c.label)).toEqual(['Go on']);
    expect(Held.page({ ...frame, combat: undefined })).toBe('fallen');
  });
});
