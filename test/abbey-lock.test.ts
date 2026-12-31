import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import type { PlaySession } from '../src/session/play-session';
import { Structures } from '../src/topology/structures';
import { HonestPlayer } from './support/honest-player';
import { Laid } from './support/laid';

// The story of the great abbey (data/situations/great-abbey/lock.kyr; OR-13860): a key that opens nothing, and what was
// locked with it once, told a part at a time by the rooms of a building that is another in every country. What is done
// with the lock is seen there after.
class Told {
  private readonly at: NonNullable<ReturnType<typeof Structures.at>>;
  readonly j: Journey;
  readonly gone: string[] = [];
  private constructor(readonly s: PlaySession) {
    const { module } = s.campaign;
    this.at = Structures.at(module, `${Object.keys(module.laid!)[0]!}__church`)!;
    this.j = Journey.of(s, true);
  }
  static async start(seed: string): Promise<Told> {
    const { s, site } = await Laid.start(seed, 'abbey');
    await Laid.come(s, site);
    const t = new Told(s);
    await t.j.play('Into the abbey');
    return t;
  }
  private get here(): string {
    const at = this.s.campaign.world.one('at', 'party')!;
    return [...this.at.rooms].find(([, id]) => id === at)![0];
  }
  // To a room by the word that the situation has for it, by whatever rooms lie between in this country.
  async to(room: string): Promise<void> {
    for (const next of Laid.through(this.at.record, this.here, room)) {
      await this.j.play(`To ${this.at.record.rooms.find(r => r.id === next)!.name}`);
    }
    expect(this.here).toBe(room);
    this.gone.push(room);
  }
  // From the porter's key to the founder's stone.
  async learned(): Promise<void> {
    await this.j.play('Talk to', 'about the black key');
    await this.to('cloister');
    await this.j.play('^Show \\S+ the black key');
    await this.to('vestry');
    await this.j.play('to the bottom of the oak press');
    await this.to('church');
    await this.j.play('^Show \\S+ the lock');
    await this.to('crypt');
    await this.j.play('unworn side of the stone');
    expect(this.j.latest).toContain('THEY HAD ARRIVED');
  }
  knows(fact: string): boolean {
    return this.s.campaign.world.related('knows', 'party').some(r => r.args[1]!.endsWith(`__${fact}`));
  }
  async nextDay(): Promise<void> { await this.j.play('Wait until dark', 'Wait until first light', 'Wait an hour'); }
}

describe('the lock of the abbey', () => {
  it('is found by going through the building, and hung on the gate is read there by whoever comes', async () => {
    const t = await Told.start('holly');
    await t.to('frater');
    expect(t.j.seen()).toContain('Nine bowls stand upside down');
    await t.to('gate');
    await t.learned();
    await t.to('church');
    await t.j.play('for his mind on the lock');
    expect(t.knows('would_lay')).toBe(true);
    await t.to('cloister');
    await t.j.play('about the nine', 'the lock, to be hung on the gate');
    expect(new Set(t.gone)).toEqual(new Set(['frater', 'gate', 'cloister', 'vestry', 'church', 'crypt']));
    await t.to('gate');
    expect(t.j.seen()).toContain('SHUT ONCE, FOR ONE NIGHT');
    await t.j.play('about the lock on the gate');
    expect(t.j.latest).toContain('for letting somebody in');
    await t.nextDay();
    expect(t.j.seen()).toContain('where people have put their hands');
    await t.to('frater');
    expect(t.j.seen()).toContain('stand the right way up');
    await t.to('church');
    await t.j.play('how the nights have been');
    expect(t.j.latest).toContain('I do not know how to add those together');
  }, 120_000);
  it('is led to by the page from the gate, until both who would have it have been heard', async () => {
    const t = await Told.start('rowan'), h = new HonestPlayer(t.s);
    let moves = 0;
    while (!(t.knows('would_hang') && t.knows('would_lay')) && moves < 30) { await h.step(); moves++; }
    expect([t.knows('would_hang'), t.knows('would_lay'), t.j.holds('decided', 'party')]).toEqual([true, true, false]);
  }, 120_000);
  it('laid away again, it leaves a lamp at the gate and a white leaf in the book', async () => {
    const t = await Told.start('rowan');
    await t.learned();
    await t.to('church');
    await t.j.play('for his mind on the lock', 'the lock, to be laid away');
    await t.to('gate');
    expect(t.j.seen()).not.toContain('A lamp burns');
    await t.nextDay();
    expect(t.j.seen()).toContain('A lamp burns in the arch of the gate');
    await t.j.play('found no door for the key');
    await t.to('cloister');
    expect(t.j.seen()).toContain('One leaf of it has been left white');
    await t.j.play('about the white leaf');
    expect(t.j.latest).toContain('I can wait, as she did.');
    await t.to('frater');
    expect(t.j.seen()).toContain('Nine bowls stand upside down');
  }, 120_000);
});
