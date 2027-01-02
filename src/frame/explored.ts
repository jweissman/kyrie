import type { Frame } from '../creation/protocol';
import type { Choice } from '../presentation/choice-list';
import type { SceneSubject } from '../presentation/scene';
import { Attending } from '../presentation/attending';
import { ExploredPlaces, type Drawn, type Stood } from './explored-places';
import { TalkLines, type TalkLine } from './talk-lines';

// Somebody here, as the explorer shows them: where they stand, by the arena's name for it (none, where it gives them
// none), and the row by which they are spoken with, where they can be.
export interface Met extends Pick<SceneSubject, 'id' | 'name' | 'note' | 'portrait'>, Partial<Stood> { talk?: Choice }
// A thing here, by its name within its module, with what the page says of it, and every act that it answers to, each
// the page's own row.
export interface Found { id: string; name: string; rows: Choice[]; says: readonly string[] }
// A way out of here, by its name within its module, as the arena's own ways are named, and its row; and the place
// that it goes to.
export interface WayFrom { way: string; to?: string; row: Choice }
// Somebody who goes along with whoever plays. stand: where they are found here, before they do.
export interface With extends Pick<SceneSubject, 'id' | 'name'>, Pick<Stood, 'looks'> { stand?: string }
// What is here. arena: what it is drawn as; none, and the place is its page (DR-731).
export interface Here extends Partial<Pick<Drawn, 'arena' | 'ashore'>> {
  place: { id: string; name: string }; people: Met[]; things: Found[]; ways: WayFrom[] }
// What came of a press: where one now is, and the talk that lies over the place, while there is one. page: what the
// explorer does not draw, and the storybook's page tells: a place with no arena, a fight, an opening, an ending.
export interface Came { here: Here; page: boolean; told: string[]; talk?: Spoken }
export interface Spoken extends Pick<SceneSubject, 'id' | 'name' | 'portrait'> { lines: TalkLine[]; rows: Choice[];
  leave: Choice }

// A life as the explorer plays it (DR-693, DR-731, OR-14352), by three calls: what is here, press a row, and what came
// of it. The first and the last are read from the frame that every client is sent, and the press is the page's own
// (perform), by the row's command: so the explorer offers the rows that the page does, and keeps nothing of the life.
export class Explored {
  static here({ screen, question }: Frame): Here {
    const { id, name } = screen.place, drawn = ExploredPlaces.of(id), scene = question?.resting?.scene;
    const people = (scene?.subjects ?? []).filter(s => s.kind === 'person').map(s => this.met(id, s));
    const things = [...scene?.subjects ?? [], ...scene?.still ?? []].filter(s => s.kind === 'thing')
      .map(s => this.found(s));
    const ways = (question?.ways ?? []).flatMap(w => w.goes).flatMap(row => {
      const way = row.binds?.['way'];
      const own = ExploredPlaces.local(way ?? '');
      return way ? [{ way: drawn?.ways?.[own] ?? own, ...row.to && { to: row.to }, row }] : [];
    });
    return { place: { id, name }, ...drawn && { arena: drawn.arena }, ...drawn?.ashore && { ashore: drawn.ashore },
      people, things, ways };
  }
  // Everybody of the company but whoever plays, in the order that the page has them.
  static along({ screen: { place, party } }: Frame): With[] {
    return party.slice(1).map(({ id: member, name }) => {
      // One of the company is named as a body is, by whose body it is.
      const id = member.replace(/_person$/, ''), { stand } = ExploredPlaces.stand(place.id, id) ?? {};
      return { id, name, looks: ExploredPlaces.looks(id), ...stand !== undefined && { stand } };
    });
  }
  // What the page would be asked to do with a row: the same message, held to the frame it was chosen in.
  static press({ revision }: Frame, row: Choice): { kind: 'perform'; command: string; at?: number } | undefined {
    return row.command && !row.disabled
      ? { kind: 'perform', command: row.command, ...revision !== undefined && { at: revision } } : undefined;
  }
  static came(frame: Frame): Came {
    const here = this.here(frame), { question, leaf } = frame, talk = this.talk(frame);
    const page = !here.arena || !!frame.combat || !!frame.ending || !!question && !['place', 'talk'].includes(question.focus.kind);
    return { here, page, told: (leaf.exchange?.lines ?? []).map(l => l.text), ...talk && { talk } };
  }
  private static talk({ question }: Frame): Spoken | undefined {
    const asked = question?.talk;
    if (!asked) { return undefined; }
    const { id, name, portrait } = asked.talk.subject;
    return { id, name, ...portrait && { portrait }, lines: asked.lines, rows: asked.rows, leave: asked.dismiss };
  }
  private static found({ id, name, says = [], choices }: SceneSubject): Found {
    const rows = Attending.all(choices).filter(c => c.command && !c.disabled && !c.children?.length);
    return { id: ExploredPlaces.local(id), name, rows, says };
  }
  private static met(place: string, { id, name, note, portrait, choices }: SceneSubject): Met {
    const talk = choices.find(c => TalkLines.turns(c));
    return { id, name, ...note && { note }, ...portrait && { portrait }, ...ExploredPlaces.stand(place, id),
      ...talk && { talk } };
  }
}
