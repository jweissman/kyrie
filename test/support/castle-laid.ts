import { expect } from 'bun:test';
import type { Structure } from 'kyr-cartographer';
import { Journey } from '../../src/session/journey';
import { PlaySession } from '../../src/session/play-session';
import { Structures } from '../../src/topology/structures';
import { Laid } from './laid';

// A castle, come to and not yet gone into: walked from there by the gate, and again by the crawl.
export class CastleLaid {
  private constructor(readonly s: PlaySession, readonly j: Journey, readonly record: Structure,
    readonly rooms: ReadonlyMap<string, string>) {}
  static of(s: PlaySession): CastleLaid {
    const { module } = s.campaign, [key, record] = Object.entries(module.laid!)[0]! as [string, Structure];
    return new CastleLaid(s, Journey.of(s, true), record, Structures.at(module, `${key}__keep`)!.rooms);
  }
  // To a room, by the ways that are open; and what is seen and said at the last of it.
  async to(room: string): Promise<string> {
    const from = [...this.rooms].find(([, id]) => id === Laid.at(this.s))![0];
    for (const next of Laid.through(this.record, from, room)) {
      await this.j.play(`To ${this.record.rooms.find(r => r.id === next)!.name}$`);
      expect(Laid.at(this.s)).toBe(this.rooms.get(next)!);
    }
    return this.told();
  }
  told(): string { return `${this.j.latest} ${this.j.seen()}`; }
  knows(fact: string): boolean {
    return this.s.campaign.world.related('knows', 'party').some(r => r.args[1]!.endsWith(`__${fact}`));
  }
  // The names on the country's map, of what has been made out.
  marked(): string[] {
    return Laid.country(this.s).marks.map(m => m.name).filter(name => !name.endsWith('not yet made out'));
  }
  // Every place of the country that the company knows the way to, or is told of.
  led(): ReadonlySet<string> {
    const { world } = this.s.campaign;
    const known = world.related('knows', 'party').map(r => r.args[1]!);
    return new Set(known.flatMap(fact => world.related('leadsTo', fact).map(l => l.args[1]!)));
  }
}
