import { Attest, type Attested, type Projected, type Reach, type Witness } from './attest';
import type { Aspect } from './glance-types';
import type { Choice } from './choice-list';
import { Attending } from './attending';

// A container's mark (an opener's row, a thing gathered by focus, the row that turns a page, a rail mark over its
// lens, a likeness, a place on the map) is the fold of what its leaves bear, and can be made no other way (the
// opportunity architecture, AT-07 §4 I1 and I2; the owner, 19 November: "a container lit by its own reasons" must not
// be constructible). A leaf is an act with no rows under it; it is made here alone, from the witnesses the glance
// issued for it (Attest), and an opener offered as a leaf is refused: its mark is its rows' fold. The brand is this
// module's own, so a leaf cannot be written as a literal anywhere else, and Fold.mark takes leaves, never witnesses.
// This module is the only caller of Attest.of in the game (test/small/fold): every indicator the player sees is a
// Fold.mark.
declare const leafed: unique symbol;
export interface Leaf {
  readonly id: string; readonly witnesses: readonly Witness[];
  readonly [leafed]: true;
}
// How the page names a choice by its id (the menu's own), where it draws one.
export type Chosen = (id: string) => Choice | undefined;
// How a choice is folded: its gold shown or not, and what pays the company.
interface Folded { gilded: boolean; paying: readonly string[] }
export class Fold {
  // A leaf: an act that does something of its own (a way gone by, though a door on it can be listened at), or one that
  // opens nothing; an opener (rows, and no command of its own) is refused.
  static leaf(c: { id: string; command?: string; children?: readonly unknown[] }, witnesses: readonly (Witness |
    undefined)[]): Leaf {
    if (c.children?.length && !c.command) {
      throw new Error(`Fold: ${c.id} opens rows; it is no leaf, its mark is their fold`);
    }
    return { id: c.id, witnesses: witnesses.filter((w): w is Witness => !!w) } as unknown as Leaf;
  }
  // A leaf less what other leaves bear for themselves, by the same witness.
  static apart(l: Leaf, others: readonly Leaf[]): Leaf {
    const theirs = new Set(others.flatMap(o => o.witnesses.map(w => w.id)));
    return { id: l.id, witnesses: l.witnesses.filter(w => w.id === l.id || !theirs.has(w.id)) } as unknown as Leaf;
  }
  // A step of a way (a way gone by, a journey set out on): the first step of a route toward something, marked by its
  // own witness and by what is kept toward somewhere along it (the followed aim's way, someone perceived off), and by
  // nothing done elsewhere (AT-07 §4 I7: a remote opportunity reaches a container only through a leaf that goes
  // toward it).
  static step(id: string, witnesses: readonly (Witness | undefined)[]): Leaf {
    const ws = witnesses.filter((w): w is Witness => !!w);
    const stray = ws.find(w => w.id !== id && w.aspects.some(a => w.reach[a] !== 'toward'));
    if (stray) { throw new Error(`Fold: ${stray.id} is done here, not along the way ${id}`); }
    return { id, witnesses: ws } as unknown as Leaf;
  }
  // The one constructor of a container's mark: the union of its leaves' witnesses.
  static mark(leaves: readonly Leaf[], gilded: boolean): Attested | undefined {
    return Attest.of(leaves.flatMap(l => l.witnesses), gilded);
  }
  // Where a press on the row its mark is drawn on keeps an aspect, by the leaves it is the fold of (OR-10741, DR-369):
  // toward, where its witness goes there; inside, where a leaf that bears it is another's (an opener's row, a lens over
  // its rows, the row that turns a page); else where the witness says. The nearest of its leaves', or none bears it.
  static reach(row: string, leaves: readonly Leaf[], aspect: Aspect): Reach | undefined {
    return Attest.nearest(leaves.flatMap(l => l.witnesses.map(w => {
      const at = w.aspects.includes(aspect) ? w.reach[aspect] : undefined;
      return at === 'now' && l.id !== row ? 'inside' : at;
    })));
  }
  // The leaves of a choice as the glance projects it, the one fold every view of the menu reads (the owner, 30
  // November: "the indicator threads should never lie or be broken"; Threads): an opener's rows, each by its own; else
  // the choice itself by everything the glance found of it (what it leads with or offers, what an opener it is inside
  // is led for, the aim's next step where it is that) and what the act itself does (it teaches, it pays the company:
  // Attest.reply, the screen's paying); a question asked again bears nothing. Its gold only where it carries the aim
  // on (gilded). The place's rows, a row within an opener, a lens's and a talk's had each been folded apart, so that a
  // reading that taught was blue in the talk and plain at the place, its talk's row plain over it (thread-1130).
  static of(g: Projected | undefined, c: Choice | undefined, id: string, gilded: boolean): Leaf[] {
    return Fold.folded(g, c, id, { gilded, paying: [] });
  }
  // The same, gilded, with what pays the company (the screen's paying): the menu's own fold (MenuTree.marks).
  static paid(g: Projected | undefined, c: Choice | undefined, id: string, paying: readonly string[]): Leaf[] {
    return Fold.folded(g, c, id, { gilded: true, paying });
  }
  private static folded(g: Projected | undefined, c: Choice | undefined, id: string, at: Folded): Leaf[] {
    if (c?.children?.length && !c.command) {
      return Attending.all(c.children).filter(k => !k.children?.length).map(k => Fold.one(g, k, k.id, at));
    }
    // An act the glance leads with that no row of the page's names (a talk, as the engine leads with it): what it is
    // led for inside, each by its own act, never the act's own reasons (I2).
    const inside = c ? undefined : [...g?.acts ?? [], ...Object.values(g?.lenses ?? {}).flatMap(l => l.promoted)]
      .find(a => a.choice === id && a.inside?.length)?.inside;
    if (inside) {
      return inside.map(x => Fold.leaf({ id: x.command, command: x.command }, [Attest.witness(g, x.command)]));
    }
    return [Fold.one(g, c, id, at)];
  }
  // One act's leaf, as above.
  private static one(g: Projected | undefined, c: Choice | undefined, id: string, { gilded, paying }: Folded): Leaf {
    const row = c ?? { id, label: '' } as Choice;
    // Nor does an act that cannot be done now (it costs more than the purse holds): the Atlas marks an opportunity
    // here, and "Pay Levan what you owe" had been blue, beyond reach, on the debt's third page (thread-1130).
    if (row.again || row.disabled) { return Fold.leaf(row, []); }
    const own = Attest.witness(g, id), ws = [own, ...Attest.reply(g, row, paying).filter(w => w.id !== own?.id
      || w.aspects.some(a => !own.aspects.includes(a)))];
    return Fold.leaf(row, gilded ? ws : ws.map(w => Attest.less(w, 'undertaking')));
  }
  // What the glance leads with here, each act by its leaves (an opener by its rows): the place's own mark. Less the
  // journeys across the country (local), as the way back from the map carries it (the owner's trust contracts, C:
  // "Put away the map" had been blank beside a place with something to do).
  static led(g: Projected | undefined, chosen: Chosen, local = false, paying: readonly string[] = []): Leaf[] {
    return (g?.acts ?? []).filter(a => !local || !a.choice.startsWith('travel:'))
      .flatMap(a => Fold.paid(g, chosen(a.choice), a.choice, paying));
  }
  // Someone here, as the engine reckons them (Likenesses, M21's PL-32): the one witness the glance issues for their
  // likeness, made of the acts with them the glance leads with, the rows their drawer draws and a danger seen in them,
  // the followed aim's next step first where it is one of them. The page had folded the acts alone (OR-1001): on the
  // warrior's golden walk the Guldríce agent, the surveyor's son, Kynes and Holgar were plain over drawers of blue
  // questions at 53 of its turns, while the engine's likeness, and the drawer, said blue.
  static subject(g: Projected | undefined, who: string): Leaf[] {
    return [Fold.leaf({ id: `subject:${who}` }, [Attest.subject(g, who)])];
  }
}
