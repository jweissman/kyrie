import type { Recruit } from './character-sheet';
import { CompanyTerms } from './company-terms';
import { Hurt } from './hurt';
import { Words } from './words';

// Someone who would join the company, said as the page's talk says it and the terminal says it: what they are, how
// seasoned, what they ask, and what they can do. The terminal and the runner had said nothing of a hireling's calling
// until a fight showed it (cold play 2: a ranger with a shortbow and an animal companion, met only in the fight's
// menu; CL-08).
export class RecruitSaid {
  static article(noun: string): string { return /^(a|an|the) /i.test(noun) ? noun : `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`; }
  // "a human ranger of level 1, asking 6 coin for a week; or a share of what you find, and 6 coin at parting" (", more
  // than you have" when the purse is short): both bargains are said, and what each costs, before either is struck
  // (DR-673).
  static summary(r: Recruit, coin: number): string {
    const ask = r.hire ? `${r.hire} coin${r.terms ? ` ${r.terms}` : ''}${r.hire > coin ? ', more than you have' : ''}${
      r.terms === CompanyTerms.weekly ? `; or a share of what you find, and ${CompanyTerms.wage} coin at parting` : ''}`
      : 'nothing';
    return `${this.article(r.line)} of level ${r.level}, asking ${ask}`;
  }
  // Over the rows that take them on, as every client's talk says it: who they are and what they ask, then what they are
  // good at, a line each. The rest of it is a page of the talk's own (whole, TalkHire): said with this it had put
  // "Ask Caradoc to join the company" under a phone's foot.
  static card(r: Recruit, coin: number): string[] {
    return [`${Words.upper(this.summary(r, coin))}.`, this.can(r)].filter(Boolean);
  }
  // What the card leaves out: what they are like, their fight in figures, and what they know.
  static whole(r: Recruit): string[] {
    return [r.sheet.persona?.like, this.fight(r), this.skilled(r)].filter((l): l is string => !!l);
  }
  // Their fight in the figures one would ask of them: "Longsword 1d8+4 slashing · armour class 6 (lower is better) ·
  // 11 hit points". The whole working is their own page's, once they have joined: said here, it had filled a phone's
  // screen and put what might be answered them, and the leave, under its foot (test/frame-browser).
  static fight(r: Recruit): string | undefined {
    const b = r.sheet.battle, weapon = b?.best.find(x => x.kind === 'weapon');
    return b && [`${weapon ? `${Words.upper(weapon.name)} ` : ''}${b.blow}`,
      `armour class ${b.armour} (lower is better)${b.worn ? `, ${b.worn}` : ''}`,
      [`${b.maxHp} hit points`, Hurt.word(b)].filter(Boolean).join(', ')].join(' · ');
  }
  private static skilled(r: Recruit): string {
    const skills = r.sheet.skills.filter(s => !s.means).map(s => s.name.toLowerCase());
    return skills.length ? `Knows ${skills.join(', ')}.` : '';
  }
  // A spell as it is said in a line: "summon monster II".
  private static spell(name: string): string {
    return name.toLowerCase().replace(/ [ivx]+$/, n => n.toUpperCase());
  }
  // What they can do, by name: what is no spell; then their spells, the greatest first and four at most, and how many
  // more there are ("Can defend. Casts mage armor, summon monster I and 26 lesser spells."). A mage for hire had been
  // said in one breath to be able to do thirty things, light and mending among them (OR-12902).
  private static can(r: Recruit): string {
    const arts = r.techniques.filter(t => t.spell === undefined).map(t => t.name.toLowerCase());
    const spells = r.techniques.filter(t => t.spell !== undefined).toSorted((a, b) => b.spell! - a.spell!);
    const top = spells[0]?.spell ?? 0, great = top ? spells.filter(s => s.spell === top) : spells;
    const named = great.slice(0, 4).map(s => this.spell(s.name)), more = spells.length - named.length;
    const lesser = top > 0 && great.length === named.length;
    const cast = [...named, ...more ? [`${more} ${lesser ? 'lesser spells' : 'more'}`] : []];
    return [arts.length ? `Can ${arts.join(', ')}.` : '', cast.length ? `Casts ${Words.listed(cast)}.` : '']
      .filter(Boolean).join(' ');
  }
  // "Carlin would join the company: a human ranger of level 1, asking 6 coin. Can shoot, call animal companion. Carlin
  // walks toward the noise, but he pays his debts a little late."
  static line(name: string, r: Recruit, coin: number): string {
    const can = this.can(r);
    // By their name alone, as the page's talk heads them ("Wenna", not "Wenna, a girl with a bow").
    const like = r.sheet.persona ? ` ${r.sheet.persona.like}` : '';
    return `${name.split(', ')[0]} would join the company: ${this.summary(r, coin)}.${can && ` ${can}`}${like}`;
  }
}
