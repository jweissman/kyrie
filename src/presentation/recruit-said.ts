import type { Recruit } from './character-sheet';
import { Words } from './words';

// Someone who would join the company, said as the page's talk says it and the terminal says it: what they are, how
// seasoned, what they ask, and what they can do. The terminal and the runner had said nothing of a hireling's calling
// until a fight showed it (cold play 2: a ranger with a shortbow and an animal companion, met only in the fight's
// menu; CL-08).
export class RecruitSaid {
  static article(noun: string): string { return /^(a|an|the) /i.test(noun) ? noun : `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`; }
  // "a human ranger of level 1, asking 6 coin" (", more than you have" when the purse is short).
  static summary(r: Recruit, coin: number): string {
    const ask = r.hire ? `${r.hire} coin${r.hire > coin ? ', more than you have' : ''}` : 'nothing';
    return `${this.article(r.line)} of level ${r.level}, asking ${ask}`;
  }
  // Their fight in the figures one would ask of them: "Longsword 1d8+4 slashing · armour class 6 (lower is better) ·
  // 11 hit points". The whole working is their own page's, once they have joined: said here, it had filled a phone's
  // screen and put what might be answered them, and the leave, under its foot (test/frame-browser).
  static fight(r: Recruit): string | undefined {
    const b = r.sheet.battle, weapon = b?.best.find(x => x.kind === 'weapon');
    return b && [`${weapon ? `${Words.upper(weapon.name)} ` : ''}${b.blow}`,
      `armour class ${b.armour} (lower is better)${b.worn ? `, ${b.worn}` : ''}`,
      `${b.hp < b.maxHp ? `${b.hp} of ` : ''}${b.maxHp} hit points`].join(' · ');
  }
  // What they know and can do: "Knows lore, woodcraft. Can shoot, call animal companion."
  static knows(r: Recruit): string | undefined {
    const skills = r.sheet.skills.filter(s => !s.means).map(s => s.name.toLowerCase());
    return [skills.length ? `Knows ${skills.join(', ')}.` : '', r.techniques.length
      ? `Can ${r.techniques.map(t => t.name.toLowerCase()).join(', ')}.` : ''].filter(Boolean).join(' ') || undefined;
  }
  // "Carlin would join the company: a human ranger of level 1, asking 6 coin. Can shoot, call animal companion. Carlin
  // walks toward the noise, but he pays his debts a little late."
  static line(name: string, r: Recruit, coin: number): string {
    const can = r.techniques.length ? ` Can ${r.techniques.map(t => t.name.toLowerCase()).join(', ')}.` : '';
    // By their name alone, as the page's talk heads them ("Wenna", not "Wenna, a girl with a bow").
    const like = r.sheet.persona ? ` ${r.sheet.persona.like}` : '';
    return `${name.split(', ')[0]} would join the company: ${this.summary(r, coin)}.${can}${like}`;
  }
}
