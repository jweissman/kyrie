import text from '../../../data/generation/deep/time.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import { Canon } from '../../canon/canon';
import { Draw } from '../land/draw';
import type { DeepContent } from './deep-pacing';
import type { DeepGroup, DeepPurpose } from './deep-purposes';
import type { DeepLayout, DeepLevel } from './deep-layout';
import { DeepDanger } from './deep-danger';
import { DeepKnown } from './deep-known';
import { DeepParley } from './deep-parley';
import { DeepRooms } from './deep-rooms';
import { DeepSeconds } from './deep-seconds';
import { DeepSounds } from './deep-sounds';
import { DeepCarried } from './deep-carried';

// Who moves in (id), from where they wait (beyond), on which level, after whom (gone), where (room), and the room's
// place among those they may move into (n).
interface Succession { id: string; beyond: string; level: string; gone: string; room: string; n: number;
  first: boolean }
// A band of newcomers: its id, its kind, the rank it comes in at, the band it follows (none for the first), and who
// stands with it (DeepSeconds), of the level's own rank.
export interface Wave { id: string; group: DeepGroup; rank: number; after?: string;
  second?: Pick<Wave, 'id' | 'group' | 'rank'> }

// What a deep site does while the company is away. Its levels are not emptied for good: on each, bands from deeper
// in wait beyond the workings, one after another. The first dawn after the company has killed a room's dwellers and
// gone off that level, the first band moves in there; once it too is killed, the next comes the dawn after, a rank
// stronger, into the room where the last fell. Each brings what such dwellers carry (DeepCarried), and leaves it
// where it falls: a return finds danger and reward both (OR-1622). A room's dwellers put to flight leave it as their
// dead would: the first band moves in where they were routed as where they died (OR-1864), and so they may lose heart
// (FallAwaited); what the room tells of them is said truly of either.
export class DeepTime {
  static readonly q = JSON.stringify;
  // How many bands wait beyond a level, one after another, under the reference game's woods: its dungeon is the one
  // gone down again and again. Elsewhere one, as before: three in every deep site of a country had put a new world's
  // start from 7.1-8.0 s to 8.8-13.3 s, and there is no realising them when first needed yet (SP-02, OR-1720).
  static readonly waves = 3;
  static lines(purpose: DeepPurpose, layout: DeepLayout, content: DeepContent[], at: { key: string; waves?: number }):
    string[] {
    const { key, waves = 1 } = at;
    return layout.levels.flatMap(level => {
      const held = this.held(level, content), beyond = this.beyond(level);
      const coming = this.coming(purpose, level, content, { key, waves });
      return coming.length ? [...this.kyr('beyond', { beyond, level: level.id }),
        ...coming.flatMap(wave => this.wave(wave, { layout, level, beyond, held, purpose, key }))] : [];
    });
  }
  // The workings beyond a level, where its newcomers wait.
  static beyond(level: DeepLevel): string { return `${level.id}_beyond`; }
  private static held(level: DeepLevel, content: DeepContent[]): DeepContent[] {
    return content.filter(c => c.dwellers && !c.dwellers.elite && c.room.level === level.index);
  }
  // Who comes in on a level, in turn: none where nobody it could follow lives, or where its purpose has no kinds.
  static coming(purpose: DeepPurpose, level: DeepLevel, content: DeepContent[], at: { key: string; waves: number }):
    Wave[] {
    const pool = purpose.dwellers.find(d => d.depth === level.index)?.groups ?? [];
    return this.held(level, content).length && pool.length
      ? this.drawn({ purpose, level, content, key: at.key, pool }, at.waves) : [];
  }
  // Newcomers are of a kind not already on the level, nor one come before them: not a second band of bats, where
  // the depth has others. To the way in, the first are those the purpose says come in from outside (a pack of gnolls
  // out of the hills, OR-1236), where it says any. The first band is drawn as it was before there were more.
  private static drawn(at: { purpose: DeepPurpose; level: DeepLevel; content: DeepContent[]; key: string;
    pool: DeepGroup[] }, count: number): Wave[] {
    const { purpose, level, content, key, pool } = at, rank = DeepDanger.least(level.index);
    const here = new Set(content.filter(c => c.room.level === level.index && c.dwellers)
      .map(c => c.dwellers!.group.label));
    const fresh = pool.filter(g => !here.has(g.label)), incomers = level.index === 0 ? purpose.incomers ?? [] : [];
    const first = new Draw(`${key}:newcomers:${level.index}`).pick(incomers.length ? incomers : fresh.length ? fresh
      : pool);
    const waves: Wave[] = [{ id: `${level.id}_newcomers`, group: first, rank }];
    for (let n = 1; n < count; n++) {
      const used = new Set(waves.map(w => w.group.label));
      const from = [fresh.filter(g => !used.has(g.label)), pool.filter(g => !used.has(g.label)), pool]
        .find(x => x.length)!;
      const group = new Draw(`${key}:newcomers:${level.index}:${n}`).pick(from);
      waves.push({ id: `${level.id}_newcomers${n + 1}`, group, rank: rank + n, after: waves.at(-1)!.id });
    }
    // Of no kind come in with another: by then the level's own are going.
    const met = DeepSeconds.kinds(waves);
    return waves.map(w => {
      const group = DeepSeconds.of(w.group, met, `${key}:${w.id}`);
      return group ? { ...w, second: { id: `${w.id}_beside`, group, rank } } : w;
    });
  }
  private static wave(w: Wave, at: { layout: DeepLayout; level: DeepLevel; beyond: string; held: DeepContent[];
    purpose: DeepPurpose; key: string }): string[] {
    const { layout, level, beyond, held } = at, { id, group, second } = w;
    const kind = group.species ? Canon.creature(group.species).type : undefined;
    return [...this.band(w, beyond),
    ...second ? [...this.band(second, beyond), ...this.kyr('second', { id: second.id, by: id, beyond })] : [],
    // Newcomers of a people, who talk, would rather bargain than fight a company that outmatches them (OR-8103).
    ...group.bargains ?? !!group.ancestry ? this.kyr('bargain', { id, label: group.label, beyond,
      weapon: this.arm(group) }) : [],
    ...DeepParley.spoken(id, group),
    ...this.seen({ id, beyond, level: level.id, entry: DeepKnown.entry(layout, level)?.id,
      temperament: group.temperament }),
    ...w.after ? [...this.moves({ id, beyond, level: level.id, rule: `${id}_follows`,
      when: `dead(${w.after}) and at(${w.after}, ?r) and distinct(?r, ${beyond})`, to: '?r' }),
    // Put to flight, the band before them is gone from the room it held, wherever it ran (deepHeld).
    ...this.moves({ id, beyond, level: level.id, rule: `${id}_follows_routed`,
      when: `routed(${w.after}) and not dead(${w.after}) and deepHeld(${w.after}, ?r)`, to: '?r' })] : [],
    // The first follow whoever the company killed in a room, wherever they fell; those after them, the band before
    // them, into the room it held.
    ...held.flatMap((c, n) => [...this.succession({ id, beyond, level: level.id, gone: w.after ?? c.dwellers!.id,
      room: c.room.id, n, first: !w.after }),
    // Moved in, they are heard as whoever was there before them was.
    ...DeepSounds.lines(layout, { id, room: c.room.id, temperament: group.temperament,
      ...group.species ? DeepSounds.of(group.species) : {} })]),
    ...DeepCarried.lines({ id, beyond, purpose: at.purpose, key: `${at.key}:${id}`,
      kind: kind ?? 'humanoid', depth: level.index })];
  }
  static readonly said = {
    sign: 'The dust at the way onto this floor is trodden fresh, and not by you. New dwellers have come in since you were'
      + ' last down.',
    routed: 'Those you drove off have not come back. Something else has moved in since.',
    settled: 'The newcomers have made this place their own. They have heaped the old bones at the door, and they do not'
      + ' wait to warn.',
    picked: 'The dead you left here have been dragged into a corner and picked over. Something else has moved in since.',
  };
  private static arm(group: DeepGroup): string {
    const outfit = group.species && Canon.creature(group.species).outfit;
    const name = outfit && Canon.item(outfit.weapon)?.name;
    return name ? `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}` : 'a spear';
  }
  private static band({ id, group, rank }: Pick<Wave, 'id' | 'group' | 'rank'>, beyond: string): string[] {
    return this.kyr('band', { id, label: group.label, beyond, role: group.role, count: String(group.count),
      who: DeepRooms.who(group) + DeepRooms.varied(group.variations), rank: String(rank),
      temperament: group.temperament });
  }
  static readonly template = KyrTemplates.parse(text);
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep time');
  }
  // Moved in, they are seen at the way onto the level (OR-1449); and a dawn later, with the company off the level,
  // they have made it their own, and fall on whoever comes in without warning (OR-1460: delay costs). Their words
  // are the template's (data/generation/deep/time.kyrt).
  private static seen(at: { id: string; beyond: string; level: string; entry?: string; temperament: string }):
    string[] {
    const { id, beyond, level, entry, temperament } = at;
    return [...entry ? this.kyr('sign', { id, entry, beyond, sign: this.said.sign }) : [],
      ...temperament === 'savage' ? [] : this.kyr('settles', { id, beyond, level, temperament })];
  }
  // The first band's rules keep the names they had when it was the only one (gone_succeeded), so a kept trace reads
  // them as it did; a later band's are its own, and it comes only where the band before it fell.
  // A band moving in at the first dawn the company is off the level: the first into the room it was written for, one
  // after it into wherever the band before it fell, by one rule, not one a room (a new world's start).
  private static moves(at: { id: string; beyond: string; level: string; rule: string; when: string; to: string }):
    string[] {
    return this.kyr('moves', at);
  }
  private static succession(at: Succession): string[] {
    const { id, beyond, level, gone, room, n, first } = at;
    const seen = first ? `${gone}_succession` : `${id}_after_${n}`;
    const into = { id, beyond, level, to: room };
    return [...first ? [...this.moves({ ...into, rule: `${gone}_succeeded`, when: `dead(${gone})` }),
      ...this.moves({ ...into, rule: `${gone}_succeeded_routed`, when: `routed(${gone}) and not dead(${gone})` })] : [],
      ...this.kyr('succession', { seen, room, gone, id, routed: this.said.routed, settled: this.said.settled,
        picked: this.said.picked })];
  }
}
