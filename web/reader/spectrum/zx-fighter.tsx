import { useLayoutEffect, useRef } from 'react';
import { FigureMark } from '../../../src/presentation/figure-mark';
import type { FigureCell } from '../../../src/ports/presentation-resources';
import { ZxBar } from './zx-bar';
import { ZxCompany } from './zx-company';
import { ZxCost, type ZxStruck } from './zx-cost';
import { ZxJuice } from './zx-juice';
import { ZxSprite, type ZxBy, type ZxCut } from './zx-sprite';
import { ZxStand, type ZxStanding } from './zx-stand';

// Whoever is in a fight, on either side, as the machine draws them (DR-631): a small figure told by its outline, and
// beside it their name, whom they go for and what they are under, with a bar at the feet of whoever is hurt. One card for the foes and the company: the
// company had stood as painted sitters, on a desk several times the foes' size and the largest thing on the page.
// Who acts next is no part of it: the telling says the next four of both sides in order (FightTold.order), where a word
// on one foe and a line filling under every name had said the same again.
export interface ZxFighter {
  // bar: how much of them is left, none of one who is whole or whom the company cannot see; hurt: the word for it, to a
  // reader alone, the bar saying it to the eye. value: what no bar can say: down, yields, standing in the dark, and what
  // is spent before their health ("+5").
  id: string; name: string; value: string; bar?: number; hurt?: string;
  // Their conditions as the engine names them, in a line under the rest (the company's stand in the telling:
  // ZxSides.under). steps: the figure one who dances has so far (ConditionMark.steps).
  marks: string[]; steps?: string[];
  // What a foe is, where it is known and its name has not said it (CombatantRow.line), and whom it goes for and what that
  // costs them where it lands (FightTold.meant; OR-11901).
  line?: string; at?: string; harm?: string;
  // great: the engine's hint (CombatantRow.great), a foe drawn as large as its region allows, where it is alone there.
  down?: boolean; acting?: boolean; great?: true;
  // Their kind's painting (the engine's: CreaturePortraits), drawn as its sprite (ZxSprite; OR-3052); face: a person's
  // portrait, and where their face sits on it, which has no parchment to be told from. figure: the figure alone, where
  // they are one of the owner's sitters; mirrored: turned about (a double of one of the company's). calling: a person's
  // calling's small figure, drawn before their portrait, which at this size is nobody.
  sprite?: string; face?: [number, number]; figure?: string; mirrored?: boolean; calling?: FigureCell;
  // Struck by the last exchange: its sprite in inverse a moment, and what it cost (ZxCost).
  struck?: ZxStruck;
}
export class ZxFighters {
  // One of them. Their words are lit (ink and paper swapped, nothing moved) where the lit row is aimed at them. letters:
  // how many a line beside the figure has. ours: of the company, whose names are fitted to it (ZxCompany.called), and a
  // dancer's figure.
  static Card({ one, aimed, stand, letters, ours }: { one: ZxFighter; aimed: boolean; stand: ZxStanding; letters: number; ours?: true }) {
    const ref = useRef<HTMLLIElement>(null);
    useLayoutEffect(() => { if (aimed) { ref.current?.scrollIntoView?.({ block: 'nearest' }); } }, [aimed]);
    const hit = ZxJuice.use(one.struck?.key, ZxJuice.ms.struck), value = ours ? ZxFighters.beside(one, letters) : one.value;
    return <li ref={ref} className={`zx-foe${aimed ? ' lit' : ''}${one.down ? ' down' : ''}${one.acting ? ' acting' : ''}${one.mirrored ? ' mirrored' : ''}`}
      {...{ [ours ? 'data-ours' : 'data-foe']: one.id }} {...aimed ? { 'aria-current': true } : {}}>
      <span className="zx-foe-sprite" aria-hidden="true">
        {(one.calling ?? one.figure ?? one.sprite) && <ZxSprite.View {...ZxFighters.drawn(one)} inverse={hit} {...one.down ? { down: true } : {}}
          size={[stand.width * ZxSprite.fine, stand.height * ZxSprite.fine]} />}
        <ZxCost.View struck={one.struck} /></span>
      <span className="zx-foe-words"><span className="zx-gauge-name">{ours ? ZxCompany.called(one.name, letters) : one.name}</span>
        {one.line && <span className="zx-foe-line">{one.line}</span>}
        {one.at && <span className="zx-foe-means"><span className="zx-foe-at">→{'\u00a0'}{one.at}</span>
          {one.harm && <span className="zx-foe-harm">{one.harm}</span>}</span>}
        {value && <span className="zx-gauge-value">{value}</span>}
        {one.marks.length > 0 && <span className="zx-foe-marks">
          {ZxFighters.under(one.marks, { letters: letters + ZxFighters.last(stand), lines: ZxFighters.left(one, stand, letters) }).map(l => <span key={l}>{l}</span>)}</span>}</span>
      {one.bar !== undefined && <ZxBar.View part={one.bar} said={one.hurt} />}
    </li>;
  }
  // What one is drawn from, and how: a person by their calling's figure; else a sitter, or a double of one, by their
  // cut-out; anyone else of a face by their portrait; a creature by its plate.
  private static drawn({ calling, figure, face, sprite = '' }: ZxFighter): { src: string; by?: ZxBy; cut?: ZxCut; at?: [number, number] } {
    if (calling) { return { src: FigureMark.src(calling.sheet), by: 'light', cut: ZxSprite.cell(calling) }; }
    if (figure) { return { src: figure, by: 'sitter' }; }
    return face ? { src: sprite, by: 'portrait', at: face } : { src: sprite };
  }
  // What someone is under, in a line of words, a count never parted from the name it counts.
  static marks(marks: readonly string[]): string {
    return marks.map(m => m.replace(/ (\d+)$/, '\u00a0$1')).join(', ');
  }
  // The lines a card has left for what they are under, its other words said: one at the least.
  static left({ name, line, at, harm, value }: ZxFighter, { room, abreast, card }: ZxStanding, letters: number): number {
    const said = room === 'tight' ? [value] : [value, at, ...room === 'whole' ? [line, abreast > 1 && harm] : []];
    const lines = [name, ...said].reduce((n, words) => n + (words ? ZxStand.lines(words, letters) : 0), 0);
    return Math.max(1, Math.floor(card / ZxStand.line) - lines);
  }
  // Of two to a rank a line may be a letter longer: what parts it from the next figure is a letter's half and its own air.
  private static last({ abreast }: ZxStanding): number { return abreast > 1 ? 1 : 0; }
  // Conditions in so many lines of so many letters: with their counts, else without them, else as many as
  // there is room for and how many more. They had run on under the next foe's name.
  static under(marks: readonly string[], { letters, lines }: { letters: number; lines: number }): string[] {
    const packed = (all: readonly string[]) => all.reduce<string[]>((rows, m) => {
      const last = rows.at(-1), on = `${last}, ${m}`;
      return last !== undefined && on.length <= letters ? [...rows.slice(0, -1), on] : [...rows, m];
    }, []);
    const bare = marks.map(m => m.replace(/ \d+$/, '')), fits = (rows: string[]) => rows.length <= lines && rows.every(r => r.length <= letters);
    const whole = [marks, bare].map(packed).find(fits), cut = (m: string) => m.length > letters ? `${m.slice(0, letters - 1).trimEnd()}…` : m;
    if (whole || bare.length <= lines) { return whole ?? bare.map(cut); }
    return lines > 1 ? [...bare.slice(0, lines - 1).map(cut), `and ${bare.length - lines + 1} more`] : [`${bare[0]!}…`];
  }
  // A dancer's steps in the letters there are: all of them, or without their articles, or the last alone, which is the
  // one the next must be unlike.
  static figure(steps: readonly string[], letters: number): string {
    const bare = steps.map(s => s.replace(/^(?:the|an?) /i, ''));
    return [steps.join(', '), bare.join(', ')].find(s => s.length <= letters) ?? bare.at(-1) ?? '';
  }
  // What stands under someone's name: what they spend before their health, and a figure's steps in what room that
  // leaves them.
  static beside({ value, steps = [] }: Pick<ZxFighter, 'value' | 'steps'>, letters: number): string {
    const room = letters - (value ? value.length + 3 : 0);
    return [value, ZxFighters.figure(steps, room)].filter(Boolean).join(' · ');
  }
}
