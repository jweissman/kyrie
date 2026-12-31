import { Journey } from '../../src/session/journey';
import type { PlaySession } from '../../src/session/play-session';
import { Pursuit } from '../../src/session/pursuit';
import { Structures } from '../../src/topology/structures';
import { Laid } from './laid';

// The story of the great abbey (data/situations/great-abbey/lock.kyr; OR-13860): a key that opens nothing, and what was
// locked with it once, told a part at a time by the rooms of a building that is another in every country. What is done
// with the lock is seen there after.
export class AbbeyTold {
  private readonly at: NonNullable<ReturnType<typeof Structures.at>>;
  readonly j: Journey;
  readonly gone: string[] = [];
  private constructor(readonly s: PlaySession) {
    const { module } = s.campaign;
    this.at = Structures.at(module, `${Object.keys(module.laid!)[0]!}__church`)!;
    this.j = Journey.of(s, true);
  }
  static async start(seed: string): Promise<AbbeyTold> {
    const { s, site } = await Laid.start(seed, 'abbey');
    await Laid.come(s, site);
    const t = new AbbeyTold(s);
    await t.j.play('Into the abbey');
    return t;
  }
  get here(): string {
    const at = this.s.campaign.world.one('at', 'party')!;
    return [...this.at.rooms].find(([, id]) => id === at)![0];
  }
  // To a room by the word that the situation has for it, by whatever rooms lie between in this country.
  async to(room: string): Promise<void> {
    for (const next of Laid.through(this.at.record, this.here, room)) {
      await this.j.play(`To ${this.at.record.rooms.find(r => r.id === next)!.name}`);
    }
    this.gone.push(room);
  }
  // From the porter's key to the founder's stone.
  async learned(): Promise<void> {
    await this.found();
    await this.shown();
  }
  // As far as the church, with the lock.
  async found(): Promise<void> {
    await this.j.play('Talk to', 'about the black key');
    await this.to('cloister');
    await this.j.play('^Show \\S+ the black key');
    await this.to('vestry');
    await this.j.play('to the bottom of the oak press');
    await this.to('church');
  }
  async shown(): Promise<void> {
    await this.j.play('^Show \\S+ the lock');
    await this.to('crypt');
    await this.j.play('unworn side of the stone');
  }
  // And both who would have the lock, the copyist first; the company is then with the prior, the lock not yet given up.
  async heard(): Promise<void> {
    await this.to('cloister');
    await this.j.play('about the nine');
    await this.to('church');
    await this.j.play('for his mind on the lock');
  }
  async hung(): Promise<void> {
    await this.to('cloister');
    await this.j.play('the lock, to be hung on the gate');
  }
  async laid(): Promise<void> { await this.j.play('the lock, to be laid away'); }
  // Follow this: an aim of the story's, by its own word.
  follow(aim: string): void { Pursuit.follow(this.s.campaign, `abbeyinside__${aim}`); }
  knows(fact: string): boolean {
    return this.s.campaign.world.related('knows', 'party').some(r => r.args[1]!.endsWith(`__${fact}`));
  }
  async nextDay(): Promise<void> { await this.j.play('Wait until dark', 'Wait until first light', 'Wait an hour'); }
}
