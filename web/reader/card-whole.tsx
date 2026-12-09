import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CardPicture } from '../../src/ports/card-picture';
import { Typography } from '../../src/presentation/typography';

// A card opened to its whole picture (OR-8188; the owner, 10 December: "a special interaction you can do to 'zoom'
// into a tarot card and get a full-screen version of the painting"): pressed, a card's face is drawn whole and
// uncropped over the whole screen on a dark ground (an old master's painting as it was painted; a black card's cell,
// at the most whole multiple of its pixels that the screen holds), its name small under it. It is a look, the page's,
// as a cell chosen on the map is: nothing is done in the world and the engine is asked nothing. It is put away by the
// frame's ordinary ways back: Escape (or Backspace), or a press anywhere on it. Nothing moves in or out of it.
export class CardWhole {
  private static shown: { picture: CardPicture; name: string } | undefined;
  private static readonly heard = new Set<() => void>();
  static open(picture: CardPicture, name: string): void { CardWhole.shown = { picture, name }; CardWhole.told(); }
  static close(): void { CardWhole.shown = undefined; CardWhole.told(); }
  private static told(): void { for (const f of CardWhole.heard) { f(); } }
  static subscribe(f: () => void): () => void {
    CardWhole.heard.add(f);
    return () => { CardWhole.heard.delete(f); };
  }
  static current(): typeof CardWhole.shown { return CardWhole.shown; }
  static View() {
    const shown = useSyncExternalStore(CardWhole.subscribe, CardWhole.current, CardWhole.current);
    useEffect(() => {
      if (!shown) { return undefined; }
      const key = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' && e.key !== 'Backspace') { return; }
        e.preventDefault(); e.stopImmediatePropagation(); CardWhole.close();
      };
      window.addEventListener('keydown', key, true);
      return () => window.removeEventListener('keydown', key, true);
    }, [shown]);
    if (!shown) { return null; }
    const { picture, name } = shown;
    return <div className="card-whole" role="dialog" aria-modal="true" aria-label={`${name}, whole`}
      data-region="card-whole" onClick={() => CardWhole.close()}>
      {picture.pixel ? <CardWhole.Cell picture={picture} />
        : <img className="card-whole-painting" src={picture.whole} alt={name} decoding="async" draggable={false} />}
      <p className="card-whole-name">{Typography.curl(name)}</p>
    </div>;
  }
  // A black card's cell, whole, at the most whole device pixels to its pixel that the screen holds.
  static Cell({ picture }: { picture: CardPicture }) {
    const px = picture.pixel!, box = useRef<HTMLDivElement>(null), [by, setBy] = useState(1);
    useLayoutEffect(() => {
      const el = box.current?.parentElement, dpr = window.devicePixelRatio || 1;
      if (!el) { return; }
      const r = el.getBoundingClientRect();
      setBy(Math.max(1, Math.floor(Math.min(r.width * 0.9 * dpr / px.w, r.height * 0.8 * dpr / px.h))) / dpr);
    }, [px.w, px.h]);
    return <div ref={box} className="card-whole-cell" style={{ width: `${px.w * by}px`, height: `${px.h * by}px` }}>
      <img src={picture.whole} alt="" decoding="async" draggable={false}
        style={{ height: `${px.of * 100}%`, top: `${-px.at * 100}%` }} /></div>;
  }
}
