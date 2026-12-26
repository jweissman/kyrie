import type { MemberRow, Screen } from '../../src/presentation/screen-types';
import type { CharacterSheet, DevelopmentOption } from '../../src/presentation/character-sheet';
import type { ReaderApp } from './reader-app';
import type { LikenessFrame } from '../../src/presentation/likeness-frame';
import { Typography } from '../../src/presentation/typography';
import { Told } from './stage/told';
import { Words } from '../../src/presentation/words';
import { Surfaces } from '../../src/presentation/surfaces';
import { CompanyGoals } from './company-goals';
import { CharacterCarries } from './character-carries';
import { CharacterDoes } from './character-does';

// The character's home (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slices 1, 2 and 4:
// the frame, the body, what they do and what they carry): every fact the rules
// hold about the character that changes play, worked out by the engine (CharacterSheets) and drawn here, composed by
// the four questions a player brings to it. It is read, and nothing on it is pressed (OR-8545, the owner, 13 December:
// menu rows are the frame's alone): what can be done, and whose page it is, are the frame's rows and its rail
// (SheetRows), drawn beside it. One fixed frame of three columns on a wide screen: A, the character and the
// body (the likeness, the name and line, the health and armour, the qualities' modifiers with their words, the saves
// the SRD's way, who they are); B, what they do, with E, the build, under it; C, what they carry, with D, where they
// stand in the world, under it. Between 641 and 1679 px A and B side by side, C and D under them, E across; on a phone
// one column: A, a development to spend, B, C, E, D. A level's development, when there is one, opens column two.
export class CharacterPage {
  // What is done from the sheet, told on it when done: by the act's name, which the page had read off its words
  // ("Have …", "Raise …", "Take up …": AR-05). A quality raised and a skill taken up are the menu's to say, with what
  // each changed (Developments.made, OR-11593).
  static readonly grows: ReadonlySet<string> = new Set(['learn_spell', 'take_feat', 'prepare_spell', 'field_spell']);
  static View({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, screen = frame.screen, of = app.menu.page?.of;
    const m = screen.party.find(x => x.id === app.state.member) ?? screen.party[0]!, exchange = frame.leaf.exchange;
    const carried = frame.question?.books?.company[m.id]?.sections.find(s => s.id === `pack:${m.id}`);
    return (
      <article className="character" data-region="party" aria-label={`${m.name}: character`}>
        {/* A thing put on told too: it may take another off (OR-11207). */}
        {exchange?.act && (exchange.act === 'equip_item' || CharacterPage.grows.has(exchange.act)) && <Told.Happened exchange={exchange} />}
        <div className="sheet-frame">
          <div className="col one">
            <section className="body" aria-label="The character and the body">
              <header className={`head-of${m.likeness ? ' faced' : ''}`}>
                {m.likeness && <CharacterPage.Likeness frame={m.likeness} className="likeness" img="sat" />}
                <div className="who-is">
                  <h2 className="who">{Typography.curl(m.name)}</h2>
                  <p className="line-of">{Words.upper(m.line)}, level {m.level}</p>
                </div>
              </header>
              <CharacterPage.Body member={m} />
              <CharacterPage.Qualities member={m} of={of} />
              <CharacterPage.Saves member={m} />
              <CharacterPage.Persona member={m} />
            </section>
          </div>
          <div className="col two">
            <div className="acts-of">
              <CharacterPage.Development member={m} />
              <section className="does" aria-label="What they do">
                <CharacterDoes.View member={m} of={of} />
                {m.sheet?.specialty && <CharacterPage.Specialty who={m.name} specialty={m.sheet.specialty} />}
                <CharacterPage.Fighting member={m} />
              </section>
            </div>
            <CharacterPage.Build member={m} />
          </div>
          <div className="col three">
            <section className="kit" aria-label="What they carry">
              <CharacterCarries.View member={m} screen={screen} carried={carried} of={of} />
            </section>
            <CharacterPage.Stands app={app} member={m} screen={screen} />
          </div>
        </div>
      </article>
    );
  }
  // A likeness in its round frame, held by its face as the engine frames it (LikenessFrames: the painting covers the
  // frame at the face's point and is drawn larger about the point that brings the face to the middle).
  static Likeness({ frame: f, className, img }: { frame: LikenessFrame; className: string; img?: string }) {
    return <span className={className} aria-hidden="true"><img className={img} src={f.src} alt="" decoding="async"
      style={{ objectPosition: f.position, transformOrigin: f.origin, transform: `scale(${f.zoom})` }} /></span>;
  }
  // What the member is sworn or schooled to, and so what their first spells are of: "Deathspeaker. You are a herald
  // of death and the afterlife. Aldith's first prayers are of death."
  static Specialty({ who, specialty: s }: { who: string; specialty: NonNullable<CharacterSheet['specialty']> }) {
    return <p className="specialty"><b>{s.name}.</b> {Typography.curl(`${s.about} ${who}'s first ${s.prayers
      ? 'prayers' : 'spells'} are of ${s.of}.`)}</p>;
  }
  // The sign they were born under and all its gifts: "Born under the Fox. Hard to pin: … Sly: …" (OR-117).
  static Born({ born: b }: { born: NonNullable<CharacterSheet['born']> }) {
    return <p className="born"><b>Born under {b.sign.replace(/^The /, 'the ')}.</b> {Typography.curl(b.gifts.join(' '))}</p>;
  }
  // What they are at heart, and what it lets them do, of whoever's page it is: "A provider at heart. Can find …".
  static Heart({ heart: h }: { heart: NonNullable<CharacterSheet['heart']> }) {
    return <p className="born"><b>{Words.upper(Words.article(h.name))} at heart.</b> {Typography.curl((h.line ?? '')
      .replace(/^You can /, 'Can '))}</p>;
  }
  // A level's development: what it is, and each way of spending it with what it would change (the head of E, the
  // build, lifted above what they do: the one thing on the page to decide, chosen from the frame's menu).
  static Development({ member: m }: { member: MemberRow }) {
    const d = m.development;
    if (!d) { return null; }
    const skills = d.options.filter(o => o.kind === 'skill'), qualities = d.options.filter(o => o.kind === 'quality');
    return (
      <section className="development" aria-label="Development">
        <h3>{d.left === 1 ? 'A development to spend' : `${d.left} developments to spend`}</h3>
        <p className="how">Taken at once, and for good.</p>
        {skills.length > 0 && <><p className="label">A skill</p><ul className="options">{skills.map(o =>
          <CharacterPage.Option key={o.id} option={o} />)}</ul></>}
        <p className="label">A point of a quality</p>
        <ul className="options">{qualities.map(o => <CharacterPage.Option key={o.id} option={o} />)}</ul>
      </section>
    );
  }
  static Option({ option: o }: { option: DevelopmentOption }) {
    return (
      <li className={`option ${o.kind}`}>
        <span className={`take${o.command ? '' : ' still'}`}>{o.name}{!o.command && o.why
          && <span className="why"> · {Typography.curl(o.why)}</span>}</span>
        {o.kind === 'quality' && <span className="from-to">{o.text}</span>}
        {o.kind === 'skill' && o.text && <p className="what">{Typography.curl(o.text)}</p>}
        <ul className="changes">{o.changes.map(c => <li key={c}>{Typography.curl(c)}</li>)}
          {(o.opens ?? []).map(w => <li key={w} className="opens">Opens {Typography.curl(w)}</li>)}</ul>
      </li>
    );
  }
  // How hurt they are and how well armoured, beside each other: the health in figures, and on one who is hurt a
  // bar under them the column's width, 8 px, the one colour in the column (OR-11374); the power points under it, for a mystic; what is changing
  // them on one line beneath; the armour class large beside it, the armour's name under it (BattleLine.worn).
  static Body({ member: m }: { member: MemberRow }) {
    const b = m.sheet?.battle;
    return (
      <div className="body-of">
        <div className="gauges">
          <p className="gauge health"><span className="label">Hit points</span><span className="of"><b>{m.hp}</b> of {m.maxHp}
          </span>{m.hp < m.maxHp && <span className="bar" aria-hidden="true"><i
            style={{ width: `${Math.max(0, m.hp / m.maxHp) * 100}%` }} /></span>}</p>
          {m.maxMana > 0 && <p className="gauge power"><span className="label">Power points</span><span className="of">
            <b>{m.mana}</b> of {m.maxMana}</span><span className="bar" aria-hidden="true"><i className="mana"
              style={{ width: `${(m.mana / m.maxMana) * 100}%` }} /></span></p>}
          <CharacterPage.Standing member={m} />
        </div>
        {b && <p className="armour"><span className="label">Armour Class</span><b>{b.armour}</b>
          <span className="worn">{b.worn ?? 'none worn'}</span></p>}
      </div>
    );
  }
  // The build, as far as the sheet holds it now: how far the next level is (a measure) and what it will bring, the sign
  // they were born under with its gifts, and what they are at heart. Its later parts (three levels ahead, perks, legends, the book's open
  // places) are the design's later slices.
  static Build({ member: m }: { member: MemberRow }) {
    const [got, of] = m.toward && !m.toward.ready ? [m.toward.have, m.toward.need] : [m.experience, 0];
    const brings = m.toward && !m.toward.ready ? m.next?.length ? `Level ${m.toward.level} brings ${m.next.join(', ')}.`
      : undefined : m.progress && !m.development ? `${m.progress}.` : undefined;
    if (!of && !brings && !m.sheet?.born && !m.sheet?.heart) { return null; }
    return (
      <section className="build" aria-label="The build">
        {of > 0 && <p className="gauge"><span className="label">To level {m.level + 1}</span><span className="of">
          <b>{got}</b> of {of}</span><span className="bar" aria-hidden="true"><i className="experience"
            style={{ width: `${Math.min(100, (got / of) * 100)}%` }} /></span></p>}
        {brings && <p className="progress">{Typography.curl(brings)}</p>}
        {m.sheet?.born && <CharacterPage.Born born={m.sheet.born} />}
        {m.sheet?.heart && <CharacterPage.Heart heart={m.sheet.heart} />}
      </section>
    );
  }
  // How they are now: hurt or whole, what holds them, what helps them; the hit points are the measure's beside it.
  static Standing({ member: m }: { member: MemberRow }) {
    if (!m.conditions.length && !(m.boons ?? []).length && !m.fallen && m.hp >= m.maxHp) { return null; }
    return (
      <p className="standing"><span>{Words.upper(Words.hurt(m.hp, m.maxHp))}</span>
        {m.conditions.length > 0 && <span> · {m.conditions.join(', ')}</span>}
        {(m.boons ?? []).length > 0 && <span> · {m.boons!.join(', ')}</span>}
        {m.fallen && <span> · {Typography.curl(m.fallen)}</span>}</p>
    );
  }
  // The six qualities, three by two: each its modifier large, the name short above it, its graded word under it in
  // italic (QualityRow.mod and said: both, the number the figure and the word its caption, on the sheet alone:
  // OR-8189, reversing OR-7410). Its score and what it bears on are read from the frame's menu, the quality read (of)
  // marked here.
  static Qualities({ member: m, of }: { member: MemberRow; of?: string }) {
    const sheet = m.sheet;
    if (!sheet) { return null; }
    return <section className="quality-grid" aria-label="Qualities">
      <dl className="values">{sheet.qualities.map(q => <div key={q.id} className={of === `quality:${q.id}` ? 'read-of' : undefined}>
        <dt>{q.short}</dt><dd><b className="figure-of">{CharacterPage.signed(q.mod)}</b><i className="word">{q.said}</i></dd>
      </div>)}</dl>
    </section>;
  }
  // The saves the SRD's way: a line each ("CON save +2", a kind that differs after it on the same line), and under it,
  // small, what it holds out against (Bearing.line and against).
  static Saves({ member: m }: { member: MemberRow }) {
    const saves = m.sheet?.saves ?? [];
    if (!saves.length) { return null; }
    return <section className="saves-of" aria-label="Saves"><h3>Saves</h3>
      <ul className="saves">{saves.map(b => <li key={b.short ?? b.label}><span className="line">{b.line ?? b.label}</span>
        {b.against && <small>{Typography.curl(`vs ${b.against}`)}</small>}</li>)}</ul></section>;
  }
  // Who they are: told by what stands out in them, and under it every graded word they have, by its quarter, small
  // (CharacterSheet.persona).
  static Persona({ member: m }: { member: MemberRow }) {
    const told = m.sheet?.persona;
    return told ? <section className="persona" aria-label="Who they are"><h3>Who they are</h3>
      <p>{Typography.curl(told.told)}</p>
      <dl className="graded">{told.words.map(q => <div key={q.quarter}><dt>{q.quarter}</dt>
        <dd>{q.words.join(', ')}</dd></div>)}</dl></section> : null;
  }
  // What the blow's line and the body already say, not said again in the Fighting column.
  static readonly banded: ReadonlySet<string> = new Set(['Hit points', 'Strikes with', 'To land a blow', 'To act first',
    'Armour', 'Can carry']);
  static signed(n: number): string { return n >= 0 ? `+${n}` : `−${-n}`; }
  // How they fight and are fought besides what the battle band and the body say, as the rules will read them.
  static Fighting({ member: m }: { member: MemberRow }) {
    const rows = (m.sheet?.fighting ?? []).filter(b => !CharacterPage.banded.has(b.label));
    if (!rows.length) { return null; }
    return <section className="fighting"><h3>Fighting</h3>
      <dl className="rows">{rows.map(b => <div key={b.label}>
        <dt>{b.label}</dt><dd>{Typography.curl(b.value)}</dd></div>)}</dl>
    </section>;
  }
  // Where they stand in the world, as far as the sheet holds it now: what they were before (the background), where
  // what is told of who they are does not say it already; the company's bonds (the book's fifth tier: BondsShown, each
  // by name, word and step); and the company's goals while no scribe keeps a journal. Station, distinctions and the
  // name heard are the design's later slices.
  static Stands({ app, member: m, screen }: { app: ReaderApp; member: MemberRow; screen: Screen }) {
    const bonds = screen.bonds ?? [], goals = !Surfaces.has(screen, 'the_journal');
    const was = m.background?.toLowerCase(), once = was && !m.sheet?.persona?.told.toLowerCase().includes(was);
    if (!once && !bonds.length && !goals) { return null; }
    return <section className="stands" aria-label="Where they stand in the world">
      {once && <p className="once">{Typography.curl(`Once ${Words.article(was)}.`)}</p>}
      {bonds.length > 0 && <section className="bonds"><h3>Bonds</h3><p className="skill-line">{bonds.map((b, i) =>
        <span key={b.id}>{i > 0 && ' · '}{Typography.curl(b.line)}</span>)}</p></section>}
      {goals && <CompanyGoals.View frame={app.state.frame!} />}
    </section>;
  }
}
