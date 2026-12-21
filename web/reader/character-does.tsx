import { useState } from 'react';
import type { MemberRow } from '../../src/presentation/screen-types';
import type { Choice } from '../../src/presentation/choice-list';
import type { SkillRow } from '../../src/presentation/character-sheet';
import type { DoesRow, SpellSlots } from '../../src/presentation/does-rows';
import { Typography } from '../../src/presentation/typography';
import { Words } from '../../src/presentation/words';
import { Act, type Draw } from './stage/act';
import { Glyphs } from './creation/glyphs';
import { ReadInPlace } from './read-in-place';

// What they do (the character page's section B,
// doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 2): every act the
// member can choose, each labelled by its kind with its dice, as the engine's sheet holds them (CharacterSheet.does):
// the blow, with what it needs on the die and who goes first; the abilities; the spells in three groups, at will (the
// cantrips), prepared (each level's slots drawn as circles in ink, filled while ready and empty when spent, the spells
// prepared in them beside, and the level's spells under them) and not yet (known, of a level with no slot, one quiet
// line); the difficulty a foe resists them at under the heading; and the skills, each with its check. A school is its
// emblem in ink, never a colour (§5). An act's whole rule is read in place, one at a time.
export class CharacterDoes {
  static View({ member: m, swaps, draw }: { member: MemberRow; swaps: Choice[]; draw: Draw }) {
    const [read, setRead] = useState<string>(), sheet = m.sheet;
    if (!sheet) { return null; }
    const does = sheet.does, shown = does.find(d => d.id === read), at = { read, set: setRead };
    const of = (kind: DoesRow['kind']) => does.filter(d => d.kind === kind && !d.yet);
    const dc = sheet.spellcasting?.dc;
    return <>
      <CharacterDoes.Group heading="In a fight" rows={of('blow')} at={at} />
      <CharacterDoes.Group heading="Abilities" rows={of('ability')} at={at} />
      {does.some(d => d.kind === 'cantrip' || d.kind === 'spell') && <section className="spells" aria-label="Spells">
        <h3>Spells</h3>
        {dc !== undefined && <p className="dc">Resisted at <b>DC {dc}</b></p>}
        <CharacterDoes.Group heading="At will" rows={of('cantrip')} at={at} dc={dc} minor />
        {(sheet.spellcasting?.levels ?? []).map(l => <CharacterDoes.Level key={l.level} level={l} swaps={swaps}
          draw={draw} rows={of('spell').filter(d => d.level === l.level)} at={at} dc={dc} />)}
        <CharacterDoes.Yet rows={does.filter(d => d.yet)} />
      </section>}
      {shown && <p className="read"><b>{Words.upper(shown.name)}.</b> {Typography.curl(shown.text)}</p>}
      <CharacterDoes.Skills heading="Skills" skills={sheet.skills.filter(k => !k.means)} />
      <CharacterDoes.Skills heading="Holds" skills={sheet.skills.filter(k => k.means)} />
    </>;
  }
  // A group of acts under its heading, each a line read in place.
  static Group({ heading, rows, at, dc, minor }: { heading: string; rows: DoesRow[]; dc?: number; minor?: boolean;
    at: { read?: string; set: (id?: string) => void } }) {
    if (!rows.length) { return null; }
    const Heading = minor ? 'h4' : 'h3';
    return <section className={`acts-group ${rows[0]!.kind}`}><Heading>{heading}</Heading>
      <ul className="acts-done">{rows.map(d => <li key={d.id}><CharacterDoes.Row row={d} at={at} dc={dc} /></li>)}</ul>
    </section>;
  }
  // One act: its school's emblem, its name, its kind, its dice and their average (or what it does, where it throws
  // none), what it spends and has left, what it waits on, and its difficulty where it differs from the spells' own.
  static Row({ row: d, at, dc }: { row: DoesRow; dc?: number; at: { read?: string; set: (id?: string) => void } }) {
    const what = d.dice ?? d.does, own = d.dc !== undefined && d.dc !== dc;
    return <ReadInPlace.Button id={d.id} read={at.read} set={at.set}
      said={`${d.name}, ${d.kind}${what ? `, ${what}` : ''}`}>
      <span className="act-head">{d.emblem && <Glyphs.View id={d.emblem} className="school" />}
        <b className="name">{Words.upper(d.name)}</b><span className="kind">{d.kind}</span></span>
      {what && <span className="what">{Typography.curl(what)}</span>}
      <span className="figures">
        {d.average !== undefined && <small>{d.average} avg</small>}
        {own && <small>DC {d.dc}</small>}
        {d.cost && <small>{d.cost}</small>}
        {d.left !== undefined && <small>{d.left} left today</small>}
        {d.needs && <small>{d.needs}</small>}
      </span>
      {d.kind === 'blow' && d.hits !== undefined && <span className="needs">hits on {d.hits}+{d.first
        ? ` · ${CharacterDoes.signed(d.first)} first` : ''}</span>}
    </ReadInPlace.Button>;
  }
  // A level of prepared spells: its slots as circles in ink (filled, ready; empty, spent), each with the spell
  // prepared in it beside it; what could be prepared instead, where the engine offers it now (the prepare rows); then
  // every spell of the level the member can cast from them.
  static Level({ level: l, swaps, draw, rows, at, dc }: { level: SpellSlots['levels'][number]; swaps: Choice[];
    draw: Draw; rows: DoesRow[]; dc?: number; at: { read?: string; set: (id?: string) => void } }) {
    const offered = new Set<Choice>();
    return <section className="spell-level"><h4>{Words.upper(CharacterDoes.ordinal(l.level))} level
      <span className="count">{l.ready} of {l.ready + l.spent} ready</span></h4>
      <ul className="slots" aria-label={`${l.ready} of ${l.ready + l.spent} slots ready`}>{l.slots.map((s, i) => {
        const swap = swaps.find(c => !offered.has(c) && (c.instead ?? c.children?.[0]?.instead) === s.id);
        if (swap) { offered.add(swap); }
        return <li key={`${s.id}${i}`} className={s.ready ? 'ready' : 'spent'}>
          <span className="circle" aria-hidden="true">{s.ready ? '●' : '○'}</span>
          <span className="prepared-name">{s.name}{s.ready ? '' : ', spent'}</span>
          {(swap?.children ?? []).length > 0 && <div className="instead"><span className="label">Or prepare instead</span>
            <Act.List choices={swap!.children!} draw={draw} className="small swaps" /></div>}</li>;
      })}</ul>
      {rows.length > 0 && <ul className="acts-done">{rows.map(d => <li key={d.id}><CharacterDoes.Row row={d} at={at}
        dc={dc} /></li>)}</ul>}
    </section>;
  }
  // The spells known of a level with no slot yet, in one quiet line, by level.
  static Yet({ rows }: { rows: DoesRow[] }) {
    if (!rows.length) { return null; }
    const levels = [...new Set(rows.map(d => d.level ?? 0))].sort((a, b) => a - b);
    return <p className="not-yet"><span className="label">Not yet</span> {levels.map(n =>
      `${rows.filter(d => d.level === n).map(d => d.name).join(', ')} (${CharacterDoes.ordinal(n)} level)`).join(' · ')}</p>;
  }
  // The skills in one line, each with its check ("Lore +4 · Stealth +2"); the means held apart ("Holds: a lit torch").
  static Skills({ heading, skills }: { heading: string; skills: SkillRow[] }) {
    if (!skills.length) { return null; }
    return <section className="skills-of"><h3>{heading}</h3><p className="skill-line">{skills.map((k, i) =>
      <span key={k.id}>{i > 0 && ' · '}{k.name}{k.check !== undefined && <b className="check"> {CharacterDoes.signed(k.check)}</b>}
      </span>)}</p></section>;
  }
  static signed(n: number): string { return n >= 0 ? `+${n}` : `−${-n}`; }
  static ordinal(n: number): string { return Words.ordinals[n - 1] ?? `${n}th`; }
}
