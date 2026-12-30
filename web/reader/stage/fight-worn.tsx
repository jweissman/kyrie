import { useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { ConditionMarks, type ConditionMark } from '../../../src/presentation/condition-marks';
import type { CombatantRow } from '../../../src/presentation/screen-types';
import { Typography } from '../../../src/presentation/typography';
import { Glyphs } from '../creation/glyphs';
import { HeroLooked } from '../hero-looked';

// What someone in a fight is under, on their own card (the owner, 25 December: "if you have a condition, it should be
// right there on your card as a glyph with a pip holding the number of turns"; DR-425, OR-11335): the engine's rows
// (CombatantRow.statuses), a glyph each, how many of their turns it has left in the pip at its corner; one with no
// count has no pip. One that hurts them stands filled in the page's ink, one that helps in outline: told apart by form,
// no hue of their own. Its name and what it does are said at a press, or Enter with the keys on it, in room kept for
// them (Said), and to a reader always; pressed again, the turn's own words are back. A hand going over it does nothing: the
// turn's words had gone and come under it (OR-13518).
export class FightWorn {
  static readonly looked = new HeroLooked();
  static View({ of, worn }: { of: string; worn: readonly ConditionMark[] }) {
    // A dance stands last and always, the steps of its figure so far written in its pip, where they have the room.
    const dance = worn.find(w => w.steps), all = worn.filter(w => w !== dance);
    const [list, room] = FightWorn.useRoom(worn.length), fits = dance ? room - 1 : room, over = all.length > fits;
    const shown = over ? all.slice(0, Math.max(0, fits - 1)) : all, rest = all.slice(shown.length);
    if (!worn.length) { return null; }
    return <ul className="worn" ref={list} aria-label="Under">
      {shown.map(w => FightWorn.one(of, w))}
      {over && <li className="more" {...FightWorn.points(`${of}/${shown.length}`, FightWorn.listed(rest))}>+{rest.length}</li>}
      {dance && FightWorn.one(of, dance)}
    </ul>;
  }
  private static one(of: string, w: ConditionMark) {
    const pip = w.steps?.join(', ') || w.turns;
    return <li key={w.id} data-condition={w.id} className={w.helps || w.steps ? 'helps' : undefined}
      {...FightWorn.points(`${of}/${w.id}`, w.said)}>
      <Glyphs.View id={w.glyph} className="worn-glyph" />
      {pip !== undefined && <b aria-hidden="true" className={w.steps ? 'pip figure' : 'pip'}>{pip}</b>}</li>;
  }
  // What is said of the one looked at, by its key: whose it is and which, or those past the room, by the first of them.
  static Said({ fighters }: { fighters: readonly CombatantRow[] }) {
    const { looked } = FightWorn, at = useSyncExternalStore(looked.subscribe, looked.now, looked.now);
    const [of, which] = at?.split('/') ?? [], worn = fighters.find(f => f.id === of)?.statuses ?? [];
    const said = worn.find(w => w.id === which)?.said ?? FightWorn.listed(which ? worn.slice(Number(which)) : []);
    return said ? <p className="worn-said" aria-hidden="true">{Typography.curl(said)}</p> : null;
  }
  private static listed(worn: readonly ConditionMark[]): string { return worn.map(w => ConditionMarks.brief(w)).join(', '); }
  private static points(key: string, said: string) {
    const { looked } = FightWorn, press = () => { looked.look(looked.now() === key ? undefined : key); };
    return { tabIndex: 0, role: 'img', 'aria-label': Typography.curl(said), onClick: press,
      onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter') { e.stopPropagation(); press(); } },
      onBlur: () => { looked.look(); } };
  }
  // How many stand in one line of the room the card gives them (fight-card.css: their list's own width, or the most it
  // may take where it stands beside the name); the rest are counted in the last one's place. All of them until measured.
  private static useRoom(many: number) {
    const list = useRef<HTMLUListElement>(null), [fits, fit] = useState(many);
    useLayoutEffect(() => {
      const ul = list.current, card = ul?.closest('.fighter');
      if (!ul || !card) { return undefined; }
      const measure = () => {
        const style = getComputedStyle(ul), gap = parseFloat(style.columnGap) || 0, one = ul.firstElementChild!;
        const wide = parseFloat(style.maxWidth) || ul.clientWidth;
        fit(Math.max(1, Math.floor((wide + gap) / (one.getBoundingClientRect().width + gap))));
      };
      const seen = new ResizeObserver(measure);
      measure(); seen.observe(card);
      return seen.disconnect.bind(seen);
    }, [many]);
    return [list, fits] as const;
  }
}
