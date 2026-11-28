import type { CombatEvent, Fighter } from './model';

// A fight the company cannot win by blows, seen in the fight itself once it has run a few rounds (OR-1858; cold round
// D4: three banshees resisting every weapon the company had, some sixteen rounds of misses and blunted blows, the
// reckoning honest beforehand, "It will be long: your weapons barely bite them", and the fight with no turn in it).
// By the third round, most of the company's blows on its foes not biting (missed, or half or more of the blow shrugged
// off, as DangerSense.grind reckons it before: OR-1971, cold round F6's warrior, whose blows on the banshees missed
// two times in three), and the foes keeping more than half their strength: the fight says so, and offers its way out
// beside the blow, as a fight reckoned grave does (ChoiceList.combat), and a fight pressed on stops there once
// (PressOn). Read from the fight's own blows, never from what the foes are said to be. In the runtime, not the player,
// so that the one rule pressing on reads is the one every client draws.
export class FightTurn {
  static readonly rounds = 3;
  static readonly blows = 2;
  static grind(events: readonly CombatEvent[], fighters: readonly Fighter[]): string | undefined {
    if (events.filter(e => e.type === 'initiative').length < this.rounds) { return undefined; }
    const ours = new Set(fighters.filter(f => f.team === 'fighters').map(f => f.id));
    const foes = fighters.filter(f => f.team !== 'fighters' && !f.summoner), against = new Set(foes.map(f => f.id));
    // Each blow of the company's on its foes, by how little of it told: a blow missed (or turned by an image, by
    // concealment, by evasion) bit nothing; one landed, the share of it shrugged off. A blow that lands is its damage.
    const blows = events.flatMap(e => e.type === 'attack' && ours.has(e.actor) && against.has(e.target)
      ? e.success && !e.evaded && !e.concealed && !e.image ? [] : [1]
      : e.type === 'damage' && ours.has(e.actor) && against.has(e.target) ? [e.modifiers?.resistance ?? 0] : []);
    const blunted = blows.filter(r => r >= 0.5).length;
    if (blows.length < this.blows || blunted * 2 <= blows.length) { return undefined; }
    const standing = foes.filter(f => f.hp > 0), strength = standing.reduce((t, f) => t + f.hp, 0);
    if (!standing.length || strength * 2 <= foes.reduce((t, f) => t + f.maxHp, 0)) { return undefined; }
    return standing.length > 1
      ? 'Your blows barely bite them, and they keep most of their strength: you could fall back.'
      : 'Your blows barely bite it, and it keeps most of its strength: you could fall back.';
  }
}
