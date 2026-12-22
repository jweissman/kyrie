import { EncyclopediaEntry } from '../../../src/ui/encyclopedia-entry';
import { Surfaces } from '../../../src/presentation/surfaces';
import type { Examined } from '../../../src/presentation/attending';
import type { Choice } from '../../../src/presentation/choice-list';
import type { ReaderApp } from '../reader-app';
import { Typography } from '../../../src/presentation/typography';
import { Words } from '../../../src/presentation/words';
import { Act, type Draw } from './act';
import { Stage } from './stage';
import { Told } from './told';
import { CardFace } from '../card-face';

// One thing, looked at. The thing itself first and large (a card drawn as a card, opened whole at a press: CardFace): what it is, what can be seen of it, and what came of the
// last thing done to it; beside it, what can be done with it, by kind of doing (look closer, handle it, work it, take
// from it, and going through it anyway, last and in red). Turning away goes back to the place.
export class ThingStage {
  static View({ app, examined }: { app: ReaderApp; examined: Examined }) {
    const s = app.state, frame = s.frame!, thing = examined.subject, draw = Act.draw(app), exchange = frame.leaf.exchange;
    // What it now looks like is said once, as it is, not again as what came of the last thing done to it.
    const seen = ThingStage.seen(frame.leaf.situation, thing.name, thing.about);
    const fresh = exchange && { ...exchange, lines: Words.untold(exchange.lines, seen) };
    // What came of the last thing done, when it was done here, to this (not leave taken of someone, told under a hook).
    const told = fresh && !frame.leaf.moved && (fresh.lines.length || fresh.notes.length)
      && s.acted === thing.id ? fresh : undefined;
    return (
      <div className="thing" id="page">
        <div className="face">
          {thing.portrait?.card ? <CardFace.View picture={thing.portrait.card} className="likeness" open={thing.name} />
            : thing.portrait && <span className="likeness" aria-hidden="true"><img src={thing.portrait.src} alt=""
              decoding="async" style={{ objectPosition: `50% ${thing.portrait.focus}%` }} /></span>}
          <p className="kicker">Looking at</p>
          <h1 className="n">{Typography.curl(Words.upper(thing.name))}</h1>
          <Stage.When frame={frame} extra={frame.screen.place.name} />
          <Stage.Toasts frame={frame} />
          {thing.note && <p className="r">{Typography.curl(thing.note)}</p>}
          {/* Its entry in the encyclopedia once that is earned, by a library stood in (OR-1243). */}
          {thing.entry && Surfaces.has(frame.screen, 'the_encyclopedia') && <p className="entry"><a className="quiet-word" href={EncyclopediaEntry.href(thing.entry)}
            target="_blank" rel="noopener">{`${thing.entry.name} in the encyclopedia`}</a></p>}
          {seen.map((p, i) => <p key={i} className="seen">
            {Typography.curl(p)}</p>)}
          {s.pending ? <Told.Working pending={s.pending} /> : told && <Told.Happened exchange={told} said app={app} />}
        </div>
        <div className="uses">
          {examined.groups.map(g => <section key={g.title} className={`group${g.title === 'Go through it anyway' ? ' risky' : ''}`}>
            <p className="label">{g.title}</p>
            <ThingStage.Choices choices={g.choices} draw={draw} />
          </section>)}
          <p className="away"><Act.View choice={examined.back} draw={draw}>← Turn back to {Typography.curl(
            frame.screen.place.name)}</Act.View></p>
        </div>
      </div>
    );
  }
  // A kind of doing's choices: as a column, or, where they differ in one part only, that part of each in a row under
  // what they share ("Press the word … on the casket: Starlight · Thunder · Darkness · Cloud").
  static Choices({ choices, draw }: { choices: Choice[]; draw: Draw }) {
    const shared = choices.some(c => c.children || c.note) ? undefined : Words.shared(choices.map(c => c.label));
    if (!shared) { return <Act.List choices={choices} draw={draw} className="column" />; }
    return <>
      <p className="lead">{Typography.curl(`${shared.lead} … ${shared.tail}`.trim())}</p>
      <ul className="acts parts">{choices.map((c, i) => <li key={c.id}><Act.View choice={c} draw={draw} className="part">
        {Typography.curl(shared.parts[i]!)}</Act.View></li>)}</ul>
    </>;
  }
  // What can be seen of it: what is said of it where it stands, and what the place says of it by name, sentence by
  // sentence (a notice nailed up in a taproom is that sentence, not the taproom's colliers and stair).
  static seen(situation: string[], name: string, about?: string): string[] {
    const bare = name.replace(/^(the|a|an|some) /i, '').toLowerCase();
    const said = situation.flatMap(p => p.match(/[^.!?]+[.!?]+['’”]?(\s|$)/g) ?? [p]).map(t => t.trim())
      .filter(t => t.toLowerCase().includes(bare) && !(about && about.includes(t)));
    return [...about ? [about] : [], ...said.length ? [said.join(' ')] : []];
  }
}
