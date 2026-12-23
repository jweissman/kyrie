import type { CombatEvent, Fighter } from './model';
import { CharacterFacts } from './rules/character-facts';

// A fight the company cannot win by blows, seen in the fight itself once it has run a few rounds (OR-1858; cold round
// D4: three banshees resisting every weapon the company had, some sixteen rounds of misses and blunted blows, the
// reckoning honest beforehand, "It will be long: your weapons barely bite them", and the fight with no turn in it).
// By the third round, most of the company's blows on its foes not biting (missed, or half or more of the blow shrugged
// off, as DangerSense.grind reckons it before: OR-1971, cold round F6's warrior, most of whose blows on the banshees
// missed), and the foes keeping more than half their strength: the fight says so, and offers its way out
// beside the blow, as a fight reckoned grave does (ChoiceList.combat), and a fight pressed on stops there once
// (PressOn). Read from the fight's own blows, never from what the foes are said to be. In the runtime, not the player,
// so that the one rule pressing on reads is the one every client draws.
export class FightTurn {
  static readonly rounds = 3;
  // Two blows landed are enough to read how much of them is shrugged off; a miss tells less, and four blows are wanted
  // where misses are among them, so that two misses on a rat at full strength are not a turn (the First Aims' old buck
  // rat, five hit points, had read "you could fall back" after two).
  static readonly landed = 2;
  static readonly blows = 4;
  // That the company could fall back is said only where the fight's own standing is hard or worse: "You should beat
  // them, though not unhurt" had stood in the head over a turn that said to go (OR-3302). danger: that standing, by its
  // word, where one is reckoned.
  private static readonly dire: readonly (string | undefined)[] = ['hard', 'grave', 'deadly'];
  static grind(events: readonly CombatEvent[], fighters: readonly Fighter[], danger?: string): string | undefined {
    if (events.filter(e => e.type === 'initiative').length < this.rounds) { return undefined; }
    const ours = new Set(fighters.filter(f => f.team === 'fighters').map(f => f.id));
    const foes = fighters.filter(f => f.team !== 'fighters' && !f.summoner), against = new Set(foes.map(f => f.id));
    const blows = FightTurn.told(events, ours, against), landed = blows.filter(b => b.landed);
    if (!FightTurn.biting(landed, this.landed) && !FightTurn.biting(blows, this.blows)) { return undefined; }
    // Blows that landed whole are blows that bite, whatever was missed beside them: Captain Morrow, hit for seven twice
    // and healed once, had been "barely bitten" under the reckoning "you should beat him" (careful-reader-v3-3, P65:
    // OR-10127).
    if (landed.filter(b => b.shrugged < 0.5).length >= this.landed) { return undefined; }
    const standing = foes.filter(f => f.hp > 0), strength = standing.reduce((t, f) => t + f.hp, 0);
    if (!standing.length || strength * 2 <= foes.reduce((t, f) => t + f.maxHp, 0)) { return undefined; }
    // One of a people is named, as the reckoning names them (DangerSense.judge), never "it".
    const one = standing.length === 1 && CharacterFacts.given.ancestries()[standing[0]!.raceId]
      ? standing[0]!.name.split(', ')[0] : undefined;
    // None landed at all, it says so: "Your blows barely bite Captain Morrow" had stood over four rounds of misses
    // (careful-reader-v3-8, #73-#81: OR-10880).
    const told = !landed.length ? `You have yet to land a blow on ${standing.length > 1 ? 'them' : one ?? 'it'}`
      : standing.length > 1 ? 'Your blows barely bite them, and they keep most of their strength'
      : one ? `Your blows barely bite ${one}` : 'Your blows barely bite it, and it keeps most of its strength';
    return `${told}${this.dire.includes(danger) ? ': you could fall back.' : '.'}`;
  }
  // Each blow of the company's on its foes, by how little of it told: one landed, the share of it shrugged off (a blow
  // that lands is its damage); one turned by the foe's evasion, concealment or an image, nothing; one missed where it
  // was likelier to miss than land (its own need on the die), nothing. A miss against the odds is ill luck, not the
  // foe, and is not counted: three rounds of a rat fight gone badly are no reason to fall back (the First Aims' rats,
  // pressed on, had stopped for it).
  private static told(events: readonly CombatEvent[], ours: Set<string>, against: Set<string>):
    { landed: boolean; shrugged: number }[] {
    return events.flatMap((e): { landed: boolean; shrugged: number }[] => {
      if (e.type === 'damage' && ours.has(e.actor) && against.has(e.target)) {
        return [{ landed: true, shrugged: e.modifiers?.resistance ?? 0 }];
      }
      if (e.type !== 'attack' || !ours.has(e.actor) || !against.has(e.target)) { return []; }
      const missed = e.evaded || e.concealed || e.image || (!e.success && FightTurn.odds(e.need) < 0.5);
      return missed ? [{ landed: false, shrugged: 1 }] : [];
    });
  }
  // Whether enough blows were told, and most of them did not bite (half or more of each shrugged off, or none landed).
  private static biting(blows: readonly { shrugged: number }[], enough: number): boolean {
    return blows.length >= enough && blows.filter(b => b.shrugged >= 0.5).length * 2 > blows.length;
  }
  // How likely a blow was to land, by the need on the d20 it was thrown against (a 1 never lands: Fighting.attack).
  private static odds(need: number): number { return Math.min(19, Math.max(0, 21 - Math.max(2, need))) / 20; }
}
