import { Services } from '../record';
import { ChoiceKind } from './choice-kind';
import type { Act } from './screen-types';

// An act's words and its one way of doing it, said as one: run on where the words lead into it ("Take for Bran",
// "Buy a ration"), else apart ("Lift it — Bran takes the weight"). A choice's name of parts ("Lift it; Bran takes the
// weight") is said so wherever it is said whole: the runner had kept the semicolon where the engine said the dash
// (scripts/offer-parity, the adit's fallen prop).
export class ChoiceWords {
  // What unfolds outside a fight (the owner's ruling of 20 November, PB-29): a store's list (its wares, a mentor's
  // lessons) and the Book's (spells prepared, a development spent, as creation's long pages are). Every other act is a
  // row of its own, in whole words, wherever it is offered.
  static readonly unfolds: ReadonlySet<string> = new Set(['buy', ...Services.wares, 'train_member',
    'prepare_spell', 'raise_quality', 'learn_skill', 'learn_spell', 'take_feat', 'take_perk']);
  private static readonly does = / goes first$/;
  static joined(label: string, rest: string): string {
    if (!rest) { return label; }
    return `${label}${this.runs(label, rest) ? ' ' : ' — '}${this.within(rest)}`;
  }
  private static within(rest: string): string {
    return /^(A|An|The|Some|You) /.test(rest) ? `${rest.charAt(0).toLowerCase()}${rest.slice(1)}` : rest;
  }
  // Whether the words run on into the act's own, else stand apart from them by a dash (see Act.apart). Who does it is a
  // clause of its own, whatever they are called: "Risk the pit — the woodcutter goes first" (OR-12814).
  static runs(label: string, rest: string): boolean {
    return !this.does.test(rest) && (/\b(on|for|to|with|by|at|from|into)$/i.test(label) || !/^[A-Z]/.test(rest)
      || /^(A|An|The|Some) /.test(rest));
  }
  // Only a fight, a store and creation unfold (PB-29): a group of acts anywhere else (a thing's tries on a way) is laid
  // out, each act a row of its own in whole words, by its own name standing alone or said with the group's ("Look at
  // the iron grate — Heave it"), its id the one it had under the group (see ChoiceList.flatten). A store's list and the
  // Book's are kept, and so is a riddle read out at the way it bars (focus: CL-34).
  static laid(a: Act, focus = false): boolean {
    return (a.children?.length ?? 0) > 99 && !ChoiceKind.leaves([a]).every(k => k.does && this.unfolds.has(k.does))
      && !(focus && a.children!.some(k => k.grave));
  }
  static parts(a: Act): Act[] {
    return a.children!.map(k => {
      const after = k.alone ? undefined : this.runs(a.label, k.label) ? k.apart : k.label;
      return { ...this.called(k, k.alone ?? this.joined(a.label, k.label)), ...after ? { apart: after } : {} };
    });
  }
  // A choice said in other words: what it was said as apart from words joined before it (Act.apart) is let go with
  // the words it was apart from.
  static called<C extends { label: string; apart?: string }>(c: C, label = c.label): C {
    const said = { ...c, label };
    delete said.apart;
    return said;
  }
  // Each part after a semicolon is a clause, and stands apart: "Tell Pip to keep her coal — you will find another".
  static whole(name: string): string {
    return name.split('; ').reduce((said, part) => `${said} — ${this.within(part)}`);
  }
}
