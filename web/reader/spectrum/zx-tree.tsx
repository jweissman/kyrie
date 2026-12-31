import { useState } from 'react';
import type { ReaderApp } from '../reader-app';
import type { Choice } from '../../../src/presentation/choice-list';
import { FightHand, type Hand } from '../../../src/frame/fight-hand';
import { HandWalk, type HandPath } from '../../../src/frame/hand-walk';
import { WayOut } from '../../../src/frame/way-out';
import { ZxPages } from './zx-pages';
import type { ZxRow } from './zx-rows';
import type { ZxMark, ZxParts } from './zx-screen';
import { Grave } from '../../../src/presentation/grave';
import { Presses } from '../../../src/presentation/press';

// A fight's hand in the Spectrum's rows, a page of it at a time (FightHand): a row that turns to another page says so
// ("Abilities…", "Strike…"), a move with one alone to aim it at is done at once, and what the page is gone back from by
// is no row but the cross in the console line (WayOut.hand, OR-13469), as a talk's is. Which page is open is the
// Spectrum's to keep, as the painted page keeps its own, by the one walk (HandWalk).
interface Walk { path: HandPath; go: (p: HandPath) => void }
export class ZxTree {
  static usePath(screen: unknown): [HandPath, (p: HandPath) => void] {
    const [at, go] = useState<{ screen: unknown; path: HandPath }>({ screen, path: [] });
    return [at.screen === screen ? at.path : [], (path: HandPath) => go({ screen, path })];
  }
  static hand(app: ReaderApp, hand: Hand, walk: Walk): ZxRow[] {
    const { path, go } = walk, { page } = HandWalk.at(hand, path);
    return (page?.rows ?? []).map(c => {
      const to = HandWalk.turned(hand, path, c), label = ZxPages.plain(c.label);
      // At the threshold what Engage means is said with it: one line stands under the rows, with room for two.
      const said = c.id === FightHand.engage && c.about ? { ...c, note: [c.note, c.about].filter(Boolean).join(': ') } : c;
      if (!to) { return ZxTree.row(app, said); }
      return { id: c.id, label: c.id === page!.back?.id || label.endsWith('…') ? label : `${label}…`, go: () => go(to),
        ...ZxTree.stakes(c), ...c.note ? { say: ZxPages.plain(c.note) } : {} };
    });
  }
  // The way out of the page the hand stands at: the console line's cross, and Escape.
  static away(hand: Hand, { path, go }: Walk): Pick<ZxParts, 'rail' | 'back'> {
    const away = WayOut.hand(HandWalk.at(hand, path).page), back = () => go(HandWalk.back(path));
    return away ? { rail: [ZxTree.cross(away, back)], back } : {};
  }
  // What a page is gone back from by, drawn: a cross in a cell of the machine's own graphics, its words said to a reader.
  static cross(away: Pick<Choice, 'id' | 'label'>, go: () => void): ZxMark {
    return { id: away.id, label: ZxPages.plain(away.label), glyph: 'away', go };
  }
  // What a move stakes (a heavy blow turned, a figure finished), in few words at its row's right whether it is lit or not,
  // as every dress has it: only the lit row's had been read, and on a phone no other's (OR-13702).
  private static stakes(c: Choice): Pick<ZxRow, 'price'> {
    return c.stakeBrief ? { price: ZxPages.plain(c.stakeBrief) } : {};
  }
  private static row(app: ReaderApp, c: Choice): ZxRow {
    const done = HandWalk.act(c);
    // A grave one is said first and done when chosen again, in the engine's words for it, which is chosen once the
    // session's (Question.armed, OR-2802).
    const asks = Grave.armed(c, app.state.frame?.question);
    // Whom it is aimed at, as the engine's row names it (the one under it where it is done at once).
    const aims = (c.targets ?? done.targets)?.[0];
    // The act just done, offered again: held to be done again, as the engine asks (Frame.repeat, OR-2226).
    const repeat = Presses.again(app.state.frame?.repeat, c.command);
    return { id: c.id, label: ZxPages.plain(c.label), go: () => app.choose(done, !!repeat),
      ...repeat ? { press: repeat.press } : {}, ...ZxTree.stakes(c), ...aims ? { aims } : {}, ...c.disabled ? { shut: ZxPages.plain(c.disabled) } : {},
      ...asks ? { say: ZxPages.plain(asks) } : ZxTree.said(c) };
  }
  // Its note under the rows, less what stands on the row itself ("could be lost", beside the fight fought on).
  private static said(c: Choice): Pick<ZxRow, 'say'> {
    const note = c.note?.split(' · ').filter(s => s !== c.stakeBrief).join(' · ');
    return note ? { say: ZxPages.plain(note) } : {};
  }
}
