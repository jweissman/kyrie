import type { MemberRow } from '../../src/presentation/screen-types';
import type { SkillRow } from '../../src/presentation/character-sheet';
import type { DoesRow, SpellSlots } from '../../src/presentation/does-rows';
import { Typography } from '../../src/presentation/typography';
import { Words } from '../../src/presentation/words';
import { Glyphs } from './creation/glyphs';

// What they do (the character page's section B,
// doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 2): every act the
// member can choose, each labelled by its kind with its dice, as the engine's sheet holds them (CharacterSheet.does):
// the blow, with what it needs on the die and who goes first; the abilities; the spells in three groups, at will (the
// cantrips), prepared (each level's slots drawn as circles in ink, filled while ready and empty when spent, the spells
// prepared in them beside, and the level's spells under them) and not yet (known, of a level with no slot, one quiet
// line); the difficulty a foe resists them at under the heading; and the skills, each with its check. A school is its
// emblem in ink, never a colour (§5). An act's whole rule, and what could be prepared in a spell's place, are the
// frame's menu's (SheetMenu, OR-8545); the act read there (of) is marked here.
export class CharacterDoes {
  static View({ member: m, of }: { member: MemberRow; of?: string }) {
    const sheet = m.sheet;
    if (!sheet) { return null; }
    const does = sheet.does, kind = (k: DoesRow['kind']) => does.filter(d => d.kind === k && !d.yet);
    const dc = sheet.spellcasting?.dc;
    return <>
      <CharacterDoes.Group heading="In a fight" rows={kind('blow')} of={of} />
      <CharacterDoes.Group heading="Abilities" rows={kind('ability')} of={of} />
      {does.some(d => d.kind === 'cantrip' || d.kind === 'spell') && <section className="spells" aria-label="Spells">
        <h3>Spells</h3>
        {dc !== undefined && <p className="dc">Resisted at <b>DC {dc}</b></p>}
        <CharacterDoes.Group heading="At will" rows={kind('cantrip')} of={of} dc={dc} minor />
        {(sheet.spellcasting?.levels ?? []).map(l => <CharacterDoes.Level key={l.level} level={l} of={of} dc={dc}
          rows={kind('spell').filter(d => d.level === l.level)} />)}
        <CharacterDoes.Yet rows={does.filter(d => d.yet)} />
      </section>}
      <CharacterDoes.Skills heading="Skills" skills={sheet.skills.filter(k => !k.means)} />
      <CharacterDoes.Skills heading="Holds" skills={sheet.skills.filter(k => k.means)} />
      <CharacterDoes.Perks perks={sheet.perks ?? []} />
    </>;
  }
  // A group of acts under its heading, a line each.
  static Group({ heading, rows, of, dc, minor }: { heading: string; rows: DoesRow[]; of?: string; dc?: number;
    minor?: boolean }) {
    if (!rows.length) { return null; }
    const Heading = minor ? 'h4' : 'h3';
    return <section className={`acts-group ${rows[0]!.kind}`}><Heading>{heading}</Heading>
      <CharacterDoes.Rows rows={rows} of={of} dc={dc} />
    </section>;
  }
  private static Rows({ rows, of, dc }: { rows: DoesRow[]; of?: string; dc?: number }) {
    return <ul className="acts-done">{rows.map(d => <li key={d.id} className={of === `act:${d.id}` ? 'read-of' : undefined}>
      <CharacterDoes.Row row={d} dc={dc} /></li>)}</ul>;
  }
  // One act: its school's emblem, its name, its kind, its dice and their average (or what it does, where it throws
  // none), what it spends and has left, what it waits on, and its difficulty where it differs from the spells' own.
  static Row({ row: d, dc }: { row: DoesRow; dc?: number }) {
    const what = d.dice ?? d.does, own = d.dc !== undefined && d.dc !== dc;
    return <p className="act-line">
      <span className="act-head">{d.emblem && <Glyphs.View id={d.emblem} className="school" />}
        <b className="name">{Words.upper(d.name)}</b>{d.kind !== 'ability' && <span className="kind">{d.kind}</span>}</span>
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
    </p>;
  }
  // A level of prepared spells: its slots as circles in ink (filled, ready; empty, spent), each with the spell
  // prepared in it beside it; then every spell of the level the member can cast from them.
  static Level({ level: l, rows, of, dc }: { level: SpellSlots['levels'][number]; rows: DoesRow[]; of?: string;
    dc?: number }) {
    return <section className="spell-level"><h4>{Words.upper(CharacterDoes.ordinal(l.level))} level
      <span className="count">{l.ready} of {l.ready + l.spent} ready</span></h4>
      <ul className="slots" aria-label={`${l.ready} of ${l.ready + l.spent} slots ready`}>{l.slots.map((s, i) =>
        <li key={`${s.id}${i}`} className={s.ready ? 'ready' : 'spent'}>
          <span className="circle" aria-hidden="true">{s.ready ? '●' : '○'}</span>
          <span className="prepared-name">{s.name}{s.ready ? '' : ', spent'}</span></li>)}</ul>
      {rows.length > 0 && <CharacterDoes.Rows rows={rows} of={of} dc={dc} />}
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
      <span key={k.id}>{i > 0 && ' · '}{k.name}{k.sure ? ' (never fails)'
        : k.check !== undefined && <b className="check"> {CharacterDoes.signed(k.check)}</b>}
      </span>)}</p></section>;
  }
  // The perks their levels gave them, each by its name and what it lets them do.
  static Perks({ perks }: { perks: { name: string; lets: string }[] }) {
    if (!perks.length) { return null; }
    return <section className="skills-of"><h3>Perks</h3>{perks.map(p =>
      <p key={p.name} className="skill-line"><b>{p.name}.</b> {Typography.curl(p.lets)}</p>)}</section>;
  }
  static signed(n: number): string { return n >= 0 ? `+${n}` : `−${-n}`; }
  static ordinal(n: number): string { return Words.ordinals[n - 1] ?? `${n}th`; }
}
