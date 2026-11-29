// A fight won beyond doubt, which one act settles (the fight's pace: "Settle it"), fought out by the company's own
// tactics, each turn, unless it turns (PressOn says why it hands a fight back). Every blow of it is still rolled and
// told, and what it cost stands on the company's own cards after. One rule, which the page's hand and the runner read.
export class Settled {
  static readonly label = 'Settle it';
  // Every foe standing at half or less and every one of the company at more than half; or the fight's reckoning as
  // it stands now says the foes are no match for the company (the combat builder's pacing, 29 November: a fight
  // already decided had been fought out blow by blow, the same choice made each turn).
  static is(c: Record<'foes' | 'allies', readonly { hp: number; maxHp: number }[]> & { standing?: { danger: string } }):
    boolean {
    const standing = c.foes.filter(f => f.hp > 0);
    if (!standing.length) { return false; }
    return c.standing?.danger === 'slight'
      || (standing.every(f => f.hp <= f.maxHp / 2) && c.allies.every(f => f.hp > f.maxHp / 2));
  }
}
