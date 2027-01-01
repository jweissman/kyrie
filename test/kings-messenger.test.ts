import { describe, expect, it } from 'bun:test';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaTellings } from '../scripts/arenas/arena-told';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { Messenger } from '../src/world/messenger';
import { ArenaDress } from '../web/arenas/arena-dress';
import { ArenaMessenger } from '../web/arenas/arena-messenger';
import { ArenaNotes } from '../web/arenas/arena-notes';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import { ArenaTalks } from '../web/arenas/arena-talks';
import type { Arena, Person } from '../web/arenas/arena-types';
import { ArenaUses, type Act } from '../web/arenas/arena-uses';

// The king's messenger (DR-689, OR-14146): five letters from the throne to the great gate, walked with no page.
const { told } = Messenger;
const laid = (kind: string): Arena =>
  ArenaTellings.of(ArenaSheets.sheet(ArenaBook.all.laid(kind, 'one'))) as unknown as Arena;
const plain = ['hall-of-the-tree', 'under-the-hall'].map(laid), arenas = ArenaMessenger.of(plain, told);

class Walked {
  readonly person = new ArenaPerson();
  private readonly plays = Object.fromEntries(arenas.map(a => [a.kind, new ArenaPlay(a, this.person)]));
  play = this.plays[told.begins.place]!;
  constructor() { this.play.enters(); }
  static who(id: string): { person: Person; arena: string } {
    const arena = arenas.find(a => a.people?.some(p => p.id === id))!;
    return { arena: arena.kind, person: arena.people!.find(p => p.id === id)! };
  }
  // To somebody, by the stair where they are on another floor; whether they are then the one that is faced.
  to(id: string): string | undefined {
    const { arena, person } = Walked.who(id);
    if (arena !== this.play.arena.kind) {
      const way = this.play.arena.spawns!.find(w => w.to?.arena === arena)!, [x, y, w, h] = way.through!;
      const [dx, dy] = ([[-1, 0], [0, -1], [1, 0], [0, 1]] as const)[way.facing]!;
      this.goes([x + w * (0.5 + 0.35 * dx), y + h * (0.5 + 0.35 * dy)]);
      const { to } = this.play.leads!;
      this.play = this.plays[to!.arena]!;
      this.play.enters(to!.way);
    }
    this.goes(person.at);
    return this.play.faced?.name;
  }
  private goes(at: readonly [number, number]): void {
    this.play.to(at);
    for (let n = 0; n < 3000 && this.play.walk.moving && !this.play.leads; n++) { this.play.tick(); }
  }
  use(): { act?: Act; said: string } {
    const { play, person } = this, act = ArenaUses.of(play.faced!, play.arena, { arenas, person, game: told })?.act;
    if (act?.does === 'letter') { person.letter(act); }
    return { act, said: act && 'held' in act ? act.held.says.join(' ') : '' };
  }
}

describe('the king\'s messenger', () => {
  it('has somebody at each end of every letter, dressed, on open floor', () => {
    const all = arenas.flatMap(a => a.people ?? []);
    expect(all.map(p => p.id).sort()).toEqual(Messenger.people.map(p => p.id).sort());
    expect(told.letters.flatMap(l => [l.from, l.to]).filter(id => !all.some(p => p.id === id))).toEqual([]);
    expect(all.filter(p => !(p.wears in ArenaDress.round))).toEqual([]);
    const crowded = arenas.flatMap(a => (a.people ?? []).filter(({ at: [x, y] }) => (a.pointed ?? [])
      .some(({ what, at: [l, t, w, h] }) => what !== 'room' && what !== 'way'
        && x > l - 0.3 && x < l + w + 0.3 && y > t - 0.3 && y < t + h + 0.3)));
    expect(crowded.map(p => p.id)).toEqual([]);
  });
  it('is carried from the throne to the gate by five letters, each given by hand to whoever it is for', () => {
    const w = new Walked();
    expect(w.to('king')).toBe('person/king');
    expect(w.use().said).toContain(told.letters[0]!.cover);
    for (const { id, to, answer } of told.letters) {
      expect([id, w.person.carries(id), w.to(to)]).toEqual([id, true, `person/${to}`]);
      expect(w.use().said).toContain(answer[0]!);
      expect([id, w.person.gave(id)]).toEqual([id, true]);
    }
    expect(ArenaTalks.carried(w.person, told)).toBeUndefined();
    const gate = arenas[0]!.spawns!.find(s => s.id === told.ends.way)!;
    expect(gate).toMatchObject({ shut: 'barred', told: { says: told.ends.says } });
    expect([gate.to, gate.through, gate.key]).toEqual([undefined, undefined, undefined]);
  });
  it('has its way told by anybody else, who keeps no letter of another\'s', () => {
    for (const [i, letter] of told.letters.entries()) {
      const person = new ArenaPerson();
      for (const l of told.letters.slice(0, i)) { person.letter({ takes: l.id }); person.letter({ gives: l.id }); }
      person.letter({ takes: letter.id });
      for (const one of arenas.flatMap(a => a.people ?? []).filter(p => p.id !== letter.to)) {
        const { act } = ArenaTalks.of(one, person, told), way = act && 'held' in act ? act.held.says.at(-1)! : '';
        expect([one.id, letter.id, act?.does]).toEqual([one.id, letter.id, 'read']);
        expect(way).toBe(one.near?.[letter.to] ?? `${one.out ? `${one.out} ` : ''}${letter.way}`);
      }
    }
  });
  // The sides of the hall that are told of, by where the ways are.
  it('is told a way that is there', () => {
    const [hall] = plain as [Arena], { at: [l, t, w, h] } = hall.pointed!.find(p => p.name.endsWith('hall'))!;
    const middle = ([x, y]: readonly [number, number]): string[] => [x < l + w * 0.3 ? 'west' : x > l + w * 0.7 ? 'east' : 'middle',
      y < t + h * 0.5 ? 'north' : 'south'];
    const room = (name: string): [number, number] => {
      const [x, y, wide] = hall.pointed!.find(p => p.what === 'room' && p.name.endsWith(name))!.at;
      return [x + wide / 2, y];
    };
    const at: Record<string, readonly [number, number]> = { to_the_cook: room('kitchen'), to_the_keeper_of_books: room('gallery'),
      to_the_chaplain: room('chapel'), to_the_keeper_of_the_tombs: hall.spawns!.find(s => s.id === 'stair')!.at,
      to_the_warden: room('arcade') };
    for (const { id, way } of told.letters) {
      expect([id, middle(at[id]!).filter(word => !way.includes(word))]).toEqual([id, []]);
    }
  });
  it('leaves the hall as it is for whoever only walks there', () => {
    const [hall] = plain as [Arena], person = new ArenaPerson();
    const { act } = ArenaTalks.of(hall.people!.find(p => p.id === 'king')!, person);
    expect(act).toMatchObject({ does: 'read', held: { says: [Messenger.people[0]!.says] } });
    expect(hall.errands!.some(e => e.id === 'kings_letter')).toBe(true);
    expect(arenas.flatMap(a => a.errands ?? []).filter(e => e.id.endsWith('letter'))).toEqual([]);
  });
  it('is looked at by whoever they come near, who turns back to their work', () => {
    const { play } = new Walked(), [king] = play.folk.all;
    play.walk.set([king!.person.at[0] + 2, king!.person.at[1]]);
    for (let i = 0; i < 60; i++) { play.tick(); }
    expect(Math.abs(Math.sin(king!.facing))).toBeLessThan(0.05);
    play.walk.set([king!.person.at[0], king!.person.at[1] + 12]);
    for (let i = 0; i < 60; i++) { play.tick(); }
    expect([play.folk.turning, Math.abs(king!.facing - Math.PI / 2) < 0.02]).toEqual([false, true]);
  });
  it('keeps the notes that are made on the way, and reads them out as one list', () => {
    const kept: Record<string, string> = {};
    const store = { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; } };
    const note = { title: 'The cook', of: 'person/cook', arena: 'hall-of-the-tree', at: [15, 114.5] as const };
    new ArenaNotes(store).keep({ ...note, word: 'too near the table' });
    const again = new ArenaNotes(store);
    again.keep({ ...note, title: 'Barrel', of: 'kitchen/barrel@25,22', word: 'good' });
    expect(new ArenaNotes(store).text).toBe('- The cook (hall-of-the-tree, person/cook, from 15.0 114.5): too near the table\n'
      + '- Barrel (hall-of-the-tree, kitchen/barrel@25,22, from 15.0 114.5): good');
    kept[Object.keys(kept)[0]!] = 'spoilt';
    expect([new ArenaNotes(store).many, new ArenaNotes().many]).toEqual([0, 0]);
  });
});
