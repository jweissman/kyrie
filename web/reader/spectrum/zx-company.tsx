import type { CSSProperties } from 'react';
import { ZxCost, type ZxStruck } from './zx-cost';
import { ZxBar } from './zx-bar';
import type { ZxRect } from './zx-grid';
import { ZxJuice } from './zx-juice';
import { ZxSprite } from './zx-sprite';

// The company in a fight, standing together (DR-487; the owner, 27 December: "so that we can compose the party cleanly in
// combat and backstage scenes"): each of them the sitter who is them, lit out of the one dark, shoulder to shoulder, whoever
// acts before the rest; under them their names and a bar of whoever is hurt. The Spectrum had shown a company as a line of
// numbers alone.
export interface ZxOurs {
  // bar: how much of them is left, of one, drawn of the hurt alone; hurt: the word for it, to a reader.
  id: string; name: string; value: string; bar?: number; hurt?: string; down?: boolean; acting?: boolean;
  // The sitter's figure alone (Face.figure), else a portrait held at its face, on whole half cells as the filter asks.
  figure?: string; portrait?: { src: string; at: [number, number] };
  struck?: ZxStruck;
}
export class ZxCompany {
  // The least a figure is drawn, in cells: lower, it is no likeness, and their words stand alone.
  static readonly least = 2;
  // The lines under a figure, a name and a number, and the region's own half cell over and under, in cells.
  static readonly words = 1.25;
  // How far a figure's shoulders reach past its own place on either side, of that place.
  static readonly over = 0.3;
  // A sitter's figure as it is drawn (scripts/sitters-figures.py: 480 by 520, the crown 72 down): the air over the crown
  // left off.
  static readonly cut = { x: 0, y: 44, w: 480, h: 440 };
  // A name in the letters its place has, by its whole words: without its article, or its last words, before a word is
  // cut ("the woodcutter" had stood as "the woodcut": impatient-presser-v3-8, P87; OR-12809).
  static called(name: string, letters: number): string {
    if (name.length <= letters) { return name; }
    const bare = name.replace(/^(?:the|an?) /i, ''), words = bare.split(' ');
    while (words.length > 1 && words.join(' ').length > letters) { words.pop(); }
    return words.join(' ').replace(/(?: (?:of|with|and|in|on|from|the|an?))+$/, '').slice(0, letters);
  }
  static View({ ours, at, aimed }: { ours: readonly ZxOurs[]; at: ZxRect; aimed?: string }) {
    // The whole of the region, a name in the letters its place has.
    const each = at.width / ours.length, tall = Math.floor((at.height - 1 - ZxCompany.words) * 2) / 2;
    const wide = Math.ceil(each * (1 + 2 * ZxCompany.over) * 2) / 2;
    return <ul className="zx-company" aria-label="Your company" data-region="status"
      style={{ '--each': String(each), '--figure-w': String(wide), '--figure-h': String(tall) } as CSSProperties}>
      {ours.map(o => <ZxCompany.One key={o.id} one={o} size={[wide, tall]} letters={Math.floor(each * 2 - .5)} aimed={aimed === o.id} />)}</ul>;
  }
  private static One({ one: o, size: [wide, tall], letters, aimed }: { one: ZxOurs; size: [number, number]; letters: number;
    aimed: boolean }) {
    const hit = ZxJuice.use(o.struck?.key, ZxJuice.ms.struck), fine = ZxSprite.fine, down = o.down ? { down: true } : {};
    return <li className={`zx-ours${o.acting ? ' acting' : ''}${o.down ? ' down' : ''}${aimed ? ' lit' : ''}`} data-ours={o.id}>
      {tall >= ZxCompany.least && <span className="zx-ours-sprite" aria-hidden="true">
        {o.figure ? <ZxSprite.View src={o.figure} by="figure" cut={ZxCompany.cut} inverse={hit} size={[wide * fine, tall * fine]} {...down} />
          : o.portrait && <ZxSprite.View src={o.portrait.src} by="portrait" at={o.portrait.at} inverse={hit}
            size={[Math.round(tall * 1.5) / 2 * fine, tall * fine]} {...down} />}
        <ZxCost.View struck={o.struck} /></span>}
      <span className="zx-gauge-name">{ZxCompany.called(o.name, letters)}</span><span className="zx-gauge-value">
        {o.bar !== undefined && <ZxBar.View part={o.bar} said={o.hurt} />}
        {o.value || (o.bar === undefined && '\u00a0')}</span></li>;
  }
}
