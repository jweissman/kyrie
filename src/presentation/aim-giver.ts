import { type Call, type Module, type Objective, type Predicate, World } from 'kyr-lang';
import { ModuleMemo } from '../module-memo';
import { CompanyKnowledge } from './company-knowledge';

// Whoever gave the company an aim: by an answer that it knows from them, or by an act said to them that the aim is held
// by.
export class AimGiver {
  static of(campaign: Parameters<typeof CompanyKnowledge.asked>[0], aim: Objective): readonly string[] {
    const by = ModuleMemo.of(campaign.module, 'givers', () => this.given(campaign.module)), calls = this.calls(aim.when);
    const facts = new Set(calls.filter(c => c.name === 'knows').map(c => c.args[1]!));
    return [...CompanyKnowledge.asked(campaign, campaign.playerActor ?? 'party', facts).map(a => a.who),
      ...calls.flatMap(c => [...by.get(World.format(c)) ?? []])];
  }
  // By whom each fact is given that an act said to somebody makes so.
  private static given(module: Module): ReadonlyMap<string, ReadonlySet<string>> {
    const of = new Map<string, Set<string>>();
    for (const { speaker, success } of module.actions) {
      for (const e of speaker ? success : []) {
        if (e.kind !== 'assert') { continue; }
        const k = World.format(e.call);
        of.set(k, (of.get(k) ?? new Set()).add(speaker!));
      }
    }
    return of;
  }
  // What a condition asks to be so, leaving out what it asks not to be.
  private static calls(p: Predicate): Call[] {
    return p.kind === 'call' ? [p] : p.kind === 'and' || p.kind === 'or' ? [p.left, p.right].flatMap(x => this.calls(x))
      : [];
  }
}
