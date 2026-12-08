import type { SkillRow } from '../../src/presentation/character-sheet';
import { Fragment, useState } from 'react';
import type { MemberRow, Screen } from '../../src/presentation/screen-types';
import type { Choice } from '../../src/presentation/choice-list';
import type { CharacterSheet, DevelopmentOption } from '../../src/presentation/character-sheet';
import type { ReaderApp } from './reader-app';
import type { LikenessFrame } from '../../src/presentation/likeness-frame';
import { Typography } from '../../src/presentation/typography';
import { Counted } from '../../src/counted';
import { Act, type Draw } from './stage/act';
import { Told } from './stage/told';
import { Words } from '../../src/presentation/words';
import { Surfaces } from '../../src/presentation/surfaces';
import { CompanyGoals } from './company-goals';
import { PackGrid } from './pack-grid';

// The character: the kernel of the game (the owner, 4 December), composed by what a player asks of it at a glance
// (doc/design/character-page.md): who they are and how they stand, a band across the head (their likeness held round
// by its face, the name and their line, what is changing them, the measures of harm, power and the next level, and the
// company by their faces beside them); their temper in six words; then what they can do now, how they fight and hold
// out, and what they carry, side by side; the figures behind the words only once earned (act II: the_figures).
// Everything on it is worked out by the rules the game plays by (see CharacterSheets), so what it says is what a fight
// or a check will read. A level's development, when there is one to spend, comes before the columns. With more than
// one in the company, each is a page of their own, chosen by their faces.
export class CharacterPage {
  // What is done from the sheet, told on it when done: by the act's name, which the page had read off its words
  // ("Have …", "Raise …", "Take up …": AR-05).
  static readonly grows: ReadonlySet<string> = new Set(['raise_quality', 'learn_skill', 'learn_spell', 'take_feat',
    'prepare_spell', 'field_spell']);
  static View({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, screen = frame.screen, draw = Act.draw(app);
    const m = screen.party.find(x => x.id === app.state.member) ?? screen.party[0]!;
    const sections = app.menu.sections, exchange = frame.leaf.exchange;
    const members = sections.find(s => s.id === 'members')?.choices ?? [];
    const acts = sections.find(s => s.id === 'acts')?.choices ?? [];
    return (
      <article className="character" data-region="party" aria-label={`${m.name}: character`}>
        <header className={`head-of${m.likeness ? ' faced' : ''}`}>
          {m.likeness && <CharacterPage.Likeness frame={m.likeness} className="likeness" img="sat" />}
          <div className="who-is">
            <h2 className="who">{Typography.curl(m.name)}</h2>
            <p className="line-of">{Words.upper(Words.article(m.line))}, level {m.level}{m.background
              ? `, once ${Words.article(m.background.toLowerCase())}` : ''}</p>
            <CharacterPage.Standing member={m} />
            {m.sheet?.specialty && <CharacterPage.Specialty who={m.name} specialty={m.sheet.specialty} />}
            {m.sheet?.born && <CharacterPage.Born born={m.sheet.born} />}
          </div>
          <div className="side">
            {members.length > 0 && <CharacterPage.Roster members={members} party={screen.party} here={m.id} draw={draw} />}
            <CharacterPage.Gauges member={m} />
          </div>
        </header>
        {exchange?.act && CharacterPage.grows.has(exchange.act) && <Told.Happened exchange={exchange} />}
        <CharacterPage.Battle member={m} />
        <CharacterPage.Qualities member={m} />
        <CharacterPage.Development member={m} draw={draw} choices={sections.find(s => s.id === 'development')?.choices ?? []} />
        <div className="sheet-grid">
          <CharacterPage.Can member={m} swaps={sections.find(s => s.id === 'prepare')?.choices ?? []} draw={draw} />
          <CharacterPage.Fighting member={m} />
          <div className="kit"><CharacterPage.Carries app={app} member={m} screen={screen} />
            {acts.length > 0 && <section><h3>What can be done</h3><Act.List choices={acts} draw={draw} className="column" />
            </section>}</div>
        </div>
        <CharacterPage.Persona member={m} />
        <CharacterPage.Figures member={m} />
        <CharacterPage.Bonds screen={screen} />
        {!Surfaces.has(screen, 'the_journal') && <CompanyGoals.View app={app} />}
      </article>
    );
  }
  // A likeness in its round frame, held by its face as the engine frames it (LikenessFrames: the painting covers the
  // frame at the face's point and is drawn larger about the point that brings the face to the middle).
  static Likeness({ frame: f, className, img }: { frame: LikenessFrame; className: string; img?: string }) {
    return <span className={className} aria-hidden="true"><img className={img} src={f.src} alt="" decoding="async"
      style={{ objectPosition: f.position, transformOrigin: f.origin, transform: `scale(${f.zoom})` }} /></span>;
  }
  // Who of the company the page is of, chosen by their faces (OR-308, the owner's playtests of 23-24 November: the
  // roster had taken some 40% of the page to choose among four): a small row of likenesses at the head's right, above
  // the measures, in the page's own flow (nothing floats over text: it had floated over the pack at the foot), the one
  // shown ringed; each its name beneath it where there is room, and to a reader; one with no portrait painted their
  // initial. The choices are the menu's own (the members section), drawn by their faces.
  static Roster({ members, party, here, draw }: { members: Choice[]; party: MemberRow[]; here: string; draw: Draw }) {
    return <nav className="members roster" aria-label="The company">{members.map(c => {
      const x = party.find(p => p.id === c.id);
      return <Act.View key={c.id} choice={c} draw={draw} variant="glyph" said={`${c.label}, ${c.note ?? ''}`}
        className={`member${c.id === here ? ' here' : ''}`}>
        {x?.likeness ? <CharacterPage.Likeness frame={x.likeness} className="face" />
          : <span className="face initial" aria-hidden="true">{c.label.charAt(0)}</span>}
        <span className="n">{c.label}</span></Act.View>;
    })}</nav>;
  }
  // A spell of a level the member has no slot for is still to come, and says so (the cold playtest read second- and
  // third-level spells beside a first-level mage's, and could not tell which could be cast).
  static yet(m: MemberRow, price: string): string {
    const level = Number(/^(\d)(?:st|nd|rd|th)-level slot$/.exec(price)?.[1] ?? 0);
    return level > (m.maxSlots ?? []).length ? ' · not yet' : '';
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
  // A level's development: what it is, and each way of spending it with what it would change. Without one, how far
  // the next level is and what it will bring.
  static Development({ member: m, draw, choices }: { member: MemberRow; draw: Draw; choices: Choice[] }) {
    const d = m.development;
    // How far the next level is, where the measure above does not say it (ready for a level, at the highest).
    if (!d) {
      if (m.toward && !m.toward.ready) {
        return m.next?.length ? <p className="progress">{Typography.curl(`Level ${m.toward.level} brings ${m.next
          .join(', ')}.`)}</p> : null;
      }
      return m.progress ? <p className="progress">{Typography.curl(m.progress)}.</p> : null;
    }
    const chosen = (o: DevelopmentOption) => choices.find(c => c.command === o.command);
    const skills = d.options.filter(o => o.kind === 'skill'), qualities = d.options.filter(o => o.kind === 'quality');
    return (
      <section className="development" aria-label="Development">
        <h3>{d.left === 1 ? 'A development to spend' : `${d.left} developments to spend`}</h3>
        <p className="how">Taken at once, and for good.</p>
        {skills.length > 0 && <><p className="label">A skill</p><ul className="options">{skills.map(o =>
          <CharacterPage.Option key={o.id} option={o} choice={chosen(o)} draw={draw} />)}</ul></>}
        <p className="label">A point of a quality</p>
        <ul className="options">{qualities.map(o => <CharacterPage.Option key={o.id} option={o} choice={chosen(o)}
          draw={draw} />)}</ul>
      </section>
    );
  }
  static Option({ option: o, choice, draw }: { option: DevelopmentOption; choice?: Choice; draw: Draw }) {
    return (
      <li className={`option ${o.kind}`}>
        {choice ? <Act.View choice={choice} draw={draw} className="take">{choice.label}</Act.View>
          : <span className="take still">{o.name}{o.why && <span className="why"> · {Typography.curl(o.why)}</span>}</span>}
        {o.kind === 'quality' && <span className="from-to">{o.text}</span>}
        {o.kind === 'skill' && o.text && <p className="what">{Typography.curl(o.text)}</p>}
        <ul className="changes">{o.changes.map(c => <li key={c}>{Typography.curl(c)}</li>)}
          {(o.opens ?? []).map(w => <li key={w} className="opens">Opens {Typography.curl(w)}</li>)}</ul>
      </li>
    );
  }
  // How much harm they can still take, and how far they are from the next level, as two measures.
  static Gauges({ member: m }: { member: MemberRow }) {
    const [got, of] = m.toward && !m.toward.ready ? [m.toward.have, m.toward.need] : [m.experience, 0];
    return (
      <div className="gauges">
        <p className="gauge"><span className="label">Hit points</span><b>{m.hp}</b><span className="of"> of {m.maxHp}</span>
          <span className="bar" aria-hidden="true"><i className={m.hp < m.maxHp ? 'hurt' : undefined}
            style={{ width: `${m.maxHp ? (m.hp / m.maxHp) * 100 : 0}%` }} /></span></p>
        {m.maxMana > 0 && <p className="gauge"><span className="label">Power points</span><b>{m.mana}</b>
          <span className="of"> of {m.maxMana}</span><span className="bar" aria-hidden="true"><i className="mana"
            style={{ width: `${(m.mana / m.maxMana) * 100}%` }} /></span></p>}
        {of > 0 && <p className="gauge"><span className="label">To level {m.level + 1}</span><b>{got}</b>
          <span className="of"> of {of}</span><span className="bar" aria-hidden="true"><i className="experience"
            style={{ width: `${Math.min(100, (got / of) * 100)}%` }} /></span></p>}
      </div>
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
  // The six qualities in a row, each by its name and what the engine says of it: its graded word on the ordinary sheet,
  // its score and what a check on it adds once the figures are earned (OR-7410: never both; QualityRow.said). No box,
  // no abbreviation (OR-307).
  static Qualities({ member: m }: { member: MemberRow }) {
    const sheet = m.sheet;
    if (!sheet) { return null; }
    return <dl className={`values${sheet.figures ? ' figures' : ''}`} aria-label="Qualities">{sheet.qualities.map(q =>
      <div key={q.id}><dt>{q.name}</dt><dd>{q.said}</dd></div>)}</dl>;
  }
  // Who they are (eco's persona): the four quarters of their graded words as the world holds them, each word alone and
  // in its quarter's order (CharacterSheet.persona), kept whole at a line's end: a portrait in words, never a table of
  // figures, with or without the figures earned.
  static Persona({ member: m }: { member: MemberRow }) {
    const quarters = m.sheet?.persona;
    if (!quarters) { return null; }
    return <section className="persona" aria-label="Who they are"><h3>Who they are</h3>
      <dl className="quarters">{quarters.map(q => <div key={q.id}><dt>{q.name}</dt>
        <dd>{q.words.map((w, i) => <Fragment key={w.id}>{i ? ', ' : ''}<span>{w.word}</span></Fragment>)}</dd>
      </div>)}</dl>
    </section>;
  }
  // The figures, once earned (act II): what each quality bears on, by its score, as the reference says it.
  static Figures({ member: m }: { member: MemberRow }) {
    const sheet = m.sheet;
    if (!sheet?.figures) { return null; }
    return <section className="figures-of" aria-label="The figures"><h3>What the qualities bear on</h3>
      <dl className="rows">{sheet.qualities.map(q => <div key={q.id}><dt>{q.name} <b>{q.said}</b></dt>
        <dd>{Typography.curl(q.rests)}</dd></div>)}</dl></section>;
  }
  // Their fight in figures, first under the head (the owner, 9 December: battle numbers to the front): the blow and its
  // average, the die it needs, the armour, the hit points and who goes first; then their best in a fight, each with its
  // own figures (BattleLines).
  static Battle({ member: m }: { member: MemberRow }) {
    const b = m.sheet?.battle;
    if (!b) { return null; }
    // Hit points are the head's gauge, and the weapon is the Blow: neither said twice.
    const figures: [string, string][] = [['Blow', `${b.blow} · ${b.average} avg`], ['Hits on', `${b.hits}+`],
      ['Armour', `${b.armour}`], ['First', CharacterPage.signed(b.first)]];
    return <section className="battle" aria-label="In a fight">
      <dl className="figures">{figures.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <ul className="best">{b.best.filter(x => x.kind !== 'weapon').map(x => <li key={x.name}><b>{x.name}</b> <span>{Typography.curl(x.does)}</span>
        {x.average !== undefined && <small>{x.average} avg</small>}
        {x.left !== undefined && <small>{x.left} left</small>}</li>)}</ul>
    </section>;
  }
  // What the battle band and the head already say, not said again in the Fighting column.
  static readonly banded: ReadonlySet<string> = new Set(['Hit points', 'Strikes with', 'To land a blow', 'To act first']);
  static signed(n: number): string { return n >= 0 ? `+${n}` : `−${-n}`; }
  // How they fight and how they save, as the rules will read them. A save whose kinds differ says each figure once with
  // the kinds it holds against (Bearing.parts), never the figure, then the kinds again beneath it.
  static Fighting({ member: m }: { member: MemberRow }) {
    const sheet = m.sheet;
    if (!sheet) { return <section className="fighting" />; }
    return <section className="fighting"><h3>Fighting</h3>
      <dl className="rows">{sheet.fighting.filter(b => !CharacterPage.banded.has(b.label)).map(b => <div key={b.label}>
        <dt>{b.label}</dt><dd>{Typography.curl(b.value)}</dd></div>)}</dl>
      <h3>Saves</h3>
      <dl className="rows saves">{sheet.saves.map(b => <div key={b.quality ?? b.label}>
        <dt>{b.quality ?? Words.upper(b.against ?? b.label)}</dt>
        <dd>{(b.parts ?? [{ value: b.value, against: b.quality ? b.against ?? '' : '' }]).map(p => <span key={p.value}
          className="part"><b>{p.value}</b>{p.against && <small>{Typography.curl(p.against)}</small>}</span>)}</dd>
      </div>)}</dl>
    </section>;
  }
  // What they can do and know: techniques and spells as names, one read at a time beneath them; what is prepared
  // today; skills in a line.
  static Can({ member: m, swaps, draw }: { member: MemberRow; swaps: Choice[]; draw: Draw }) {
    const [read, setRead] = useState<string>(), sheet = m.sheet, shown = m.abilities.find(a => a.id === read);
    return <section className="can"><h3>Can do</h3>
      <ul className="chips">{m.abilities.map(a => <li key={a.id}><button type="button" data-action="ability" aria-pressed={a.id === read}
        onClick={() => setRead(a.id === read ? undefined : a.id)}>{a.name}
        {a.price && <small>{a.price}{CharacterPage.yet(m, a.price)}</small>}</button></li>)}</ul>
      {shown && <p className="read"><b>{shown.name}.</b> {Typography.curl(shown.text)}</p>}
      <CharacterPage.Prepared member={m} swaps={swaps} draw={draw} />
      {sheet && <CharacterPage.Skills heading="Knows" skills={sheet.skills.filter(k => !k.means)} />}
      {sheet && <CharacterPage.Skills heading="Holds" skills={sheet.skills.filter(k => k.means)} />}
    </section>;
  }
  // The book's fifth tier, bonds: whom the company holds a bond with, each by name, the one word they are said by and the
  // step their standing has come to (the engine's rows: BondsShown).
  static Bonds({ screen }: { screen: Screen }) {
    if (!(screen.bonds ?? []).length) { return null; }
    return <section className="bonds"><h3>Bonds</h3><p className="skill-line">{screen.bonds!.map((b, i) =>
      <span key={b.id}>{i > 0 && ' · '}{Typography.curl(b.line)}</span>)}</p></section>;
  }
  // What they know (a craft learned) and, apart, what they hold (a means: a light, an oath they have been given).
  static Skills({ heading, skills }: { heading: string; skills: SkillRow[] }) {
    if (!skills.length) { return null; }
    return <><h3>{heading}</h3><p className="skill-line">{skills.map((k, i) =>
      <span key={k.id}>{i > 0 && ' · '}{k.name}</span>)}</p></>;
  }
  // What they carry: what is in hand and worn first, then the rest, the same things together.
  // On the page whole (OR-1492), the grid of what they carry, each thing chosen beside it with what can be done with
  // it (PackGrid: the pack's page had been a tab of its own); a line of names only where there is no grid to draw.
  static Carries({ app, member: m, screen }: { app: ReaderApp; member: MemberRow; screen: Screen }) {
    const section = app.menu.sections.find(s => s.id === `pack:${m.id}`);
    if (section) {
      return <section className="carries"><PackGrid.Owner app={app} draw={Act.draw(app)} section={section}
        items={screen.items} /><p className="how">{CharacterPage.purse(screen)}</p></section>;
    }
    const gear = CharacterPage.counted(screen.items.filter(i => i.owner === m.id));
    const used = gear.filter(g => g.item.equipped), rest = gear.filter(g => !g.item.equipped);
    const named = (xs: typeof gear) => xs.map(({ item: i, count }) =>
      Words.upper(count > 1 ? Words.many(count, Words.bare(i.name)) : Words.bare(i.name))).join(' · ');
    return <section className="carries"><h3>Carries</h3>
      {used.length > 0 && <p className="in-hand">{named(used)}</p>}
      {rest.length > 0 ? <p className="gear-line">{named(rest)}</p> : !used.length && <p className="none">Nothing.</p>}
    </section>;
  }
  // The spells prepared today, each with what could be prepared in its place (an hour's study or prayer), chosen
  // there: on the place's page it had been a fold three deep, "Prepare spells › In place of Bless (first-level slot) ›
  // Dark Bolt" (play 9: M17-25).
  static Prepared({ member: m, swaps, draw }: { member: MemberRow; swaps: Choice[]; draw: Draw }) {
    if (!(m.spells ?? []).length) { return null; }
    const offered = new Set<Choice>();
    return <section className="prepared"><h3>Prepared today</h3><ul>{m.spells!.map((x, i) => {
      const swap = swaps.find(c => c.label.startsWith(`In place of ${x.name} (`) && !offered.has(c));
      if (swap) { offered.add(swap); }
      return <li key={`${x.name}${i}`}><b>{x.name}</b><span className="from">{` level ${x.level}${x.ready ? '' : ', spent'}`}</span>
        {(swap?.children ?? []).length > 0 && <div className="instead"><span className="label">Or prepare instead</span>
          <Act.List choices={swap!.children!} draw={draw} className="small swaps" /></div>}</li>;
    })}</ul></section>;
  }
  // The company's coin and rations, under what is carried.
  static purse(screen: Screen): string {
    const p = screen.purse;
    return `${p.coin} ${p.currency ?? 'coin'} · ${p.rations} ${p.rations === 1 ? 'ration' : 'rations'}`
      + `${p.other.length ? ` · ${p.other.join(', ')}` : ''}`;
  }
  // What is carried, the same things together (three torches, not a torch three times), what is in use apart.
  static counted<T extends { name: string; equipped?: boolean }>(items: T[]): { item: T; count: number }[] {
    return Counted.together(items);
  }
}
