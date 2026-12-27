import { useState, type CSSProperties } from 'react';
import type { Choice } from '../../../src/presentation/choice-list';
import type { CombatantRow } from '../../../src/presentation/screen-types';
import type { Beat } from '../../../src/ui/round-beats';
import type { ReaderApp } from '../reader-app';
import type { Aiming } from './fight-moves';
import { Typography } from '../../../src/presentation/typography';
import { Words } from '../../../src/presentation/words';
import { FightTold } from '../../../src/frame/fight-told';
import { Act } from './act';
import { FightPlay } from './fight-play';
import { FightWorn } from './fight-worn';

// Whoever is in a fight, friend or foe, by one card (the owner, 25 December: "the player card should be the same
// component as the enemy; there should be symmetry"; DR-425, OR-11336): their likeness the card's whole height at its
// left; their name, what a foe means to do, and what they are where it is known; and at its foot what they are under
// (FightWorn) and how hurt they are. The company had been a line of small round faces over green bars, and a foe a row
// of its own making.
// What it shows it shows of either side alike, by what the engine gives of them: a foe's hurt in words and by a bar of
// four bands, never its hit points (the owner, 7 November: what one can see, not what one counts), and in the dark only
// whether it stands; one of the company's is their own, its number said where they are pointed at. Nobody unhurt has a
// bar (DR-422). How much of it is said goes by its own box (fight-card.css), never by whose it is.
// next: the foe whose blow falls next, said on its card (FightTold.threat).
export interface CardParts { fighter: CombatantRow; foe?: boolean; dark?: boolean; beat?: Beat | undefined;
  app?: ReaderApp; target?: Choice | undefined; next?: string | undefined }
export class FightCard {
  // A side of the fight, each of it a card, over its name to a reader.
  static Side({ fighters, foe, aiming, ...with_ }: Pick<CardParts, 'foe' | 'dark' | 'beat' | 'app' | 'next'> & {
    fighters: readonly CombatantRow[]; aiming?: Aiming | undefined }) {
    return <ul className={`side ${foe ? 'foes' : 'ours'}`} aria-label={foe ? 'Against you' : 'The company'}
      data-region={foe ? undefined : 'company'}>
      {fighters.map(f => <FightCard.View key={f.id} fighter={f} foe={!!foe} {...with_} target={aiming?.targets.get(f.id)} />)}
    </ul>;
  }
  // Aimed at, the card is the choice: lit, with how likely it is, chosen by clicking it (see FightMoves).
  static View({ fighter: f, foe, dark, beat, app, target, next }: CardParts) {
    const out = FightCard.out(f), hurt = FightCard.hurt(f, foe && dark);
    const marks = [out ? ' down' : '', f.acting ? ' acting' : '', FightPlay.marks(beat, f.id),
      target ? ' target' : ''];
    return <li className={`fighter${marks.join('')}`} data-fighter={f.id} aria-current={f.acting || undefined}>
      <FightCard.Face fighter={f} />
      <FightPlay.Cost beat={beat} id={f.id} />
      <div className="about">
        <p className="n"><b>{Typography.curl(FightCard.named(f, foe))}</b></p>
        {/* A foe's intent keeps its line when it has none (after it has acted, or fallen), and what each is keeps its
            own, which how likely a blow lands is said in where it is aimed at: nothing in a card moves as one comes or
            goes (CN-06; OR-7360: never over the likeness nor the card's words). */}
        {foe && <FightCard.Intent fighter={f} next={next === f.id} />}
        <p className="who">{target ? <FightCard.Chance target={target} /> : Typography.curl(Words.upper(f.line)) || '\u00a0'}</p>
        <FightWorn.View of={f.id} worn={f.statuses} />
        <div className="state">
          <FightCard.Bars fighter={f} left={FightCard.left(f, { foe: !!foe, dark: !!dark })} />
          {hurt && <span className={`hurt ${hurt.replace(' ', '-')}`} data-region="hurt">{hurt}</span>}
          {!foe && !out && <span className="points">{FightCard.points(f)}</span>}
        </div>
      </div>
      {f.readiness && <span className="readiness" role="meter" aria-label={`${f.name} readiness`}
        aria-valuenow={f.readiness.points} aria-valuemin={0} aria-valuemax={f.readiness.full}>
        <i style={{ width: `${100 * f.readiness.points / f.readiness.full}%` }} /></span>}
      <FightCard.Shield fighter={f} />
      {/* The reticle over the card: the act's own target, drawn as every choice is (OR-94). */}
      {target && app && <Act.View choice={target} draw={Act.draw(app)} quiet variant="glyph" className="pick"
        said={Typography.curl(target.label)}><></></Act.View>}
    </li>;
  }
  // Out of the fight: fallen, or beaten in a bout and yielded, drawn as one beaten and never as merely hurt (OR-8422).
  private static out(f: CombatantRow): boolean { return !!FightTold.out(f); }
  // A foe called by its kind ("The beetle"), and told apart where another of its kind is in the fight ("Beetle 2"), by
  // the one name its target, its guard and the round's order have (CombatantRow.told); one of the company by the name
  // they go by.
  private static named(f: CombatantRow, foe?: boolean): string { return foe ? Words.upper(f.told ?? f.name) : Words.short(f.name); }
  // How hurt, in words: nothing of one unhurt; of a foe in the dark, only whether it stands.
  private static hurt(f: CombatantRow, unseen?: boolean): string | undefined {
    return FightTold.out(f) ?? FightTold.unseen(f, unseen) ?? (f.hp < f.maxHp ? Words.hurt(f.hp, f.maxHp) : undefined);
  }
  // One of the company's hit points in number, to a hand over them and to a reader: how many are left is the bar's to
  // show (the owner, 28 December: "I still don't like this "1 of 2" style we have for presenting HP").
  private static points(f: CombatantRow): string {
    return `${f.hp} of ${f.maxHp}${f.temporary ? ` and ${f.temporary}` : ''}`;
  }
  // How much of their bar is left, of a hundred: a foe's by its hurt and not its count; none of one unhurt, unseen or
  // out of the fight.
  private static left(f: CombatantRow, { foe, dark }: { foe: boolean; dark: boolean }): number | undefined {
    if (FightCard.out(f) || f.hp >= f.maxHp || foe && dark) { return undefined; }
    return foe ? FightCard.bands[Words.hurt(f.hp, f.maxHp)] ?? 100 : (f.hp / f.maxHp) * 100;
  }
  private static readonly bands: Record<string, number> = { hurt: 75, 'badly hurt': 45, 'near death': 15 };
  // How much is left of someone, and before it what stands to be spent first, each a bar of its own beside it on the one
  // scale (Pools, OR-11149; the owner, 24 December: "a very visible shield that absorbs damage … carefully
  // differentiate temp hp from barrier"): a barrier over the hit points' bar, temporary hit points under it. They
  // stand in the line's own margins, so that nothing moves as one comes or goes.
  private static Bars({ fighter: f, left }: { fighter: CombatantRow; left: number | undefined }) {
    const wide = (n: number): CSSProperties => ({ width: `${Math.min(100, (n / Math.max(1, f.maxHp)) * 100)}%` });
    if (left === undefined && !f.barrier && !f.temporary) { return null; }
    return <span className={`hp${left === undefined ? ' whole' : ''}`} aria-hidden="true">
      {left !== undefined && <i style={{ width: `${left}%` }} />}
      {!!f.barrier && <span className="pool barrier" style={wide(f.barrier)} />}
      {!!f.temporary && <span className="pool temporary" style={wide(f.temporary)} />}</span>;
  }
  // A barrier as a shield over the foot of whoever's picture it is, what it will still take on it. Met by a blow, or put
  // up, it starts once (keyed by its number: fight-card.css), and no colour changes.
  private static Shield({ fighter: f }: { fighter: CombatantRow }) {
    if (!f.barrier) { return null; }
    return <span className="shield" key={f.barrier} role="img" aria-label={`a guard for ${f.barrier}`} data-region="barrier">
      <svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1.2 22.4 4.6v9.2c0 6.6-4.4 10.6-10.4 13-6-2.4-10.4-6.4-10.4-13V4.6Z" /></svg>
      <b>{f.barrier}</b></span>;
  }
  // What a foe means to do this round: at whom, what it costs them where it lands, then with what: "→ Ama, for 1 to 6 ·
  // strike with the javelin" (OR-11182).
  static Intent({ fighter, next }: { fighter: Pick<CombatantRow, 'down' | 'intent' | 'harm'>; next?: boolean }) {
    const meant = FightTold.meant(fighter);
    if (!meant) { return <p className="intent" aria-hidden="true">{'\u00a0'}</p>; }
    const { what, at, harm } = meant;
    return <p className="intent">{next && <span className="next">Next </span>}{at && <span className="at">→ {Typography.curl(at)}</span>}
      {harm && <>{at && ', '}<span className="harm"><span className="for">for </span>{harm}</span></>}
      <span className="what">{(at || harm) && <span className="sep"> · </span>}{Typography.curl(what)}</span></p>;
  }
  // A target's chance of being struck and what it then costs them, the engine's words (Choice.odds, Choice.harm): "Hits 3
  // in 5, for 2 to 9"; of what needs no roll to land, its harm alone.
  static Chance({ target: { odds, harm } }: { target: Pick<Choice, 'odds' | 'harm'> }) {
    if (!odds && !harm) { return null; }
    return <span className="chance">{odds ? <>Hits {Typography.curl(odds)}{harm && <span className="costs">, for {harm}</span>}</>
      : `For ${harm!}`}</span>;
  }
  // Their portrait (see CompanyPortraits), held about where its face sits across it and by its top, so that a panel wider
  // than tall cuts the shoulders and never the crown; a foe's painting, with no such square, as the stylesheet says. One
  // no portrait fits, or whose portrait does not come, by the first letter of their name in the same panel.
  static Face({ fighter: f }: { fighter: CombatantRow }) {
    const [failed, fail] = useState(false), painted = f.face && !failed, at = f.face?.at;
    // A beast's or a monster's plate is the whole creature on its parchment, held by its middle; a person's portrait is
    // held by the face.
    const whole = painted && /(^|\/)(animals|monsters)\//.test(f.face!.medium);
    return <span className={`face${painted ? whole ? ' whole' : '' : ' plate'}`} aria-hidden="true">
      {painted ? <img src={f.face!.medium} alt="" decoding="async" onError={() => fail(true)}
        style={at && !whole ? { objectPosition: `${Math.round(at[0] * 100)}% 0%` } : undefined} />
        : <b>{f.name.replace(/^(the|an?) /i, '').charAt(0).toUpperCase()}</b>}</span>;
  }
}
