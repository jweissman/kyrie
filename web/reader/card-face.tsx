import { Pressable } from './pressable';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { CardPicture } from '../../src/ports/card-picture';
import { CardTilt } from './card-tilt';
import { CardWhole } from './card-whole';

// A card of the arcana as every page draws it (OR-8188; the owner, 10 December: "a black-bordered rounded edge kind of
// treatment, or slight 3-d motion design"; and "use the old masters paintings for the tarot cards"): one treatment
// wherever a card shows (creation's draw, the pack and its thing chosen, a thing looked at): a card's proportions (128
// by 200), a black border and rounded corners, its face the engine's picture (CardPictures): an old master's painting
// cut by the card's crop, or a black card's cell of the owner's pixel-art sheet, drawn only at a whole multiple of its
// pixels on the screen's (or a whole fraction, where the card is smaller than its cell), never smoothed. The face leans
// a little toward the hand (CardTilt); the card's box keeps its place. Where it may be opened (open: what it is said
// as), a press opens its whole painting over the page (CardWhole), the page's way of looking at a likeness.
export class CardFace {
  static View({ picture, className, open }: { picture: CardPicture; className?: string; open?: string }) {
    const outer = useRef<HTMLElement>(null);
    CardTilt.use(outer);
    const leaf = <span className="card-leaf">{picture.pixel ? <CardFace.Cell picture={picture} />
      : <img className="card-picture" src={picture.src} alt="" decoding="async" draggable={false}
        style={CardFace.crop(picture)} />}</span>;
    const classes = `card-face${className ? ` ${className}` : ''}`;
    const own = { 'data-card-face': true, ...picture.pixel ? { 'data-pixel': true } : {} };
    if (!open) { return <span ref={outer} className={classes} aria-hidden="true" {...own}>{leaf}</span>; }
    return <Pressable.Own ref={o => { outer.current = o; }} className={classes} data-action="card-whole"
      aria-label={`${open}: the whole picture`} onClick={() => CardWhole.open(picture, open)} {...own}>{leaf}</Pressable.Own>;
  }
  // A painting cut as the card: the crop's window stretched over the card's (the crops are a card's shape); without
  // one, the painting covers the card about its middle.
  static crop(p: CardPicture): CSSProperties {
    if (!p.crop) { return { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }; }
    const { x, y, w, h } = p.crop, pc = (v: number) => `${(v * 100).toFixed(3)}%`;
    return { position: 'absolute', width: pc(1 / w), height: pc(1 / h), left: pc(-x / w), top: pc(-y / h),
      maxWidth: 'none' };
  }
  // The size a black card's cell is drawn at in the card's box: the most whole device pixels to its pixel that fit,
  // or, where not one fits, the least whole fraction; none until the box is measured (it then fills the box).
  static fit(box: { width: number; height: number }, cell: { w: number; h: number }, dpr: number):
    { width: number; height: number; whole: boolean } | undefined {
    if (!box.width || !box.height) { return undefined; }
    const k = Math.min(box.width * dpr / cell.w, box.height * dpr / cell.h);
    const by = k >= 1 ? Math.floor(k) : 1 / Math.ceil(1 / k);
    return { width: cell.w * by / dpr, height: cell.h * by / dpr, whole: by >= 1 };
  }
  static Cell({ picture }: { picture: CardPicture }) {
    const box = useRef<HTMLSpanElement>(null), px = picture.pixel!;
    const [size, setSize] = useState<ReturnType<typeof CardFace.fit>>();
    useLayoutEffect(() => {
      const el = box.current?.parentElement;
      if (!el || typeof ResizeObserver !== 'function') { return undefined; }
      const measure = () => setSize(CardFace.fit(el.getBoundingClientRect(), px, window.devicePixelRatio || 1));
      const seen = new ResizeObserver(measure);
      seen.observe(el);
      measure();
      return () => seen.disconnect();
    }, [px.w, px.h]);
    const style: CSSProperties = size ? { width: `${size.width}px`, height: `${size.height}px` }
      : { width: '100%', height: '100%' };
    return <span ref={box} className={`card-cell${size?.whole === false ? ' halved' : ''}`} style={style}>
      <img src={picture.src} alt="" decoding="async" draggable={false}
        style={{ height: `${px.of * 100}%`, top: `${-px.at * 100}%` }} /></span>;
  }
}
