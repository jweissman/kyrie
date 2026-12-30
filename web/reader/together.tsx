import { useState, type CSSProperties, type ReactNode } from 'react';
import { HealthMeter } from './health-meter';
import { Hurt } from '../../src/presentation/hurt';
import { PresentationResources, type Face } from '../../src/ports/presentation-resources';

// The company as one picture (DR-487; the owner, 27 December: "so that we can compose the party cleanly in combat and
// backstage scenes"): whoever goes with the player stands beside the others on one ground, each the sitter who is them
// (together.css). A fight's cards stand so (FightCard), and the company backstage: over whichever of them is shown
// (SheetRows.Roster), and on its own page.
// hp, maxHp: their health, a meter under the words of whoever is hurt; none said of one who only stands there.
export interface Stander { id: string; name: string; line?: string | undefined; face?: Face | undefined; src?: string | undefined;
  hp?: number; maxHp?: number;
  // down: they are fallen, and drawn grey.
  down?: boolean }
export class Together {
  // Someone given no name has no words at their feet (TitleCompany).
  // here: whose page this is, standing forward of the others; pick: what is over each, to choose them by.
  static View({ company, here, pick }: { company: readonly Stander[]; here?: string | undefined; pick?: (id: string) => ReactNode }) {
    const { ground, places } = Together.composed(company);
    return <ul className="together" aria-label="The company" style={ground}>
      {company.map((m, i) => <li key={m.id} className={`fighter${m.id === here ? ' forward' : ''}${m.down ? ' down' : ''}`} style={places[i]}>
        <Together.Face name={m.name} face={m.face} src={m.src} />
        {m.name && <div className="about"><p className="n"><b>{m.name}</b></p>{m.line && <p className="line">{m.line}</p>}
          <HealthMeter.View left={Hurt.left({ hp: m.hp ?? 0, maxHp: m.maxHp ?? 0 })} /></div>}
        {pick?.(m.id)}</li>)}</ul>;
  }
  // One composition wherever a company stands (DR-610; Stances): each has the place their own figure takes, by how far it
  // reaches and never by its picture's frame, their face where it falls in it, and stands before or behind the next as
  // the paintings' edges ask. span: all of the places, in figures' widths.
  static composed(company: readonly { face?: Face | undefined }[]): { ground: CSSProperties; places: CSSProperties[] } {
    const stand = PresentationResources.companyPortraits()
      .together(company.map(({ face }) => face?.figure && !face.mirrored ? face.id : undefined));
    const cols = stand.map(s => `minmax(0, max(calc(var(--fig) * ${s.wide}), var(--least)))`);
    const span = stand.reduce((sum, s) => sum + s.wide, 0);
    return { ground: { '--many': String(company.length), '--span': String(Math.round(span * 1000) / 1000),
      '--side-cols': String(cols.join(' ')) } as CSSProperties,
      places: stand.map(s => ({ '--aside': String(s.aside), '--depth': String(s.depth) }) as CSSProperties) };
  }
  // Someone's likeness: one of the owner's sitters by their figure alone, all at one distance; else a portrait held
  // by its face, a beast's or a monster's plate whole; else the first letter of their name. src: a likeness with no
  // face said of it. A double of someone's by their portrait, turned about.
  static Face({ name, face, src }: { name: string; face?: Face | undefined; src?: string | undefined }) {
    const [failed, fail] = useState(false), figure = face?.mirrored ? undefined : face?.figure;
    const from = figure ?? face?.medium ?? src, painted = !!from && !failed;
    const whole = !!face && painted && /(^|\/)(animals|monsters)\//.test(face.medium);
    const held = face?.at && !whole && !figure ? { objectPosition: `${Math.round(face.at[0] * 100)}% 0%` } : undefined;
    return <span className={`face${painted ? `${whole ? ' whole' : figure ? ' figure' : ''}${face?.mirrored ? ' mirrored' : ''}` : ' plate'}`} aria-hidden="true">
      {painted ? <img src={from} alt="" decoding="async" onError={() => fail(true)} style={held} />
        : <b>{name.replace(/^(the|an?) /i, '').charAt(0).toUpperCase()}</b>}</span>;
  }
}
