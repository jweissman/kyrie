import { Journey } from '../../src/session/journey';
import type { PlaySession } from '../../src/session/play-session';
import { Pursuit } from '../../src/session/pursuit';
import { Structures } from '../../src/topology/structures';
import { GeneratedWorld } from './generated';
import { Laid } from './laid';

type Who = 'near' | 'porter' | 'schoolman' | 'head';
// The story of the fourteen letters (data/situations/academy-road/road.kyr and great-academy/letters.kyr; OR-13864),
// begun at an inn, by somebody who cannot read, and taken up to an academy that is another in every country, by the
// rooms where the letters were learned. What is done with them is done at the inn, and is seen after in both.
export class AcademyTold {
  private static readonly asked = { near: 'letters_kept', porter: 'brother_talk', schoolman: 'meant',
    head: 'lines_ruled' };
  readonly j: Journey;
  readonly gone: string[] = [];
  private constructor(readonly s: PlaySession, readonly site: string, readonly inn: string) {
    this.j = Journey.of(s, true);
  }
  // In the inn below, the academy heard of.
  static async start(seed: string): Promise<AcademyTold> {
    const { s, site } = await Laid.start(seed, 'academy'), { world, module } = s.campaign;
    const inn = world.one('at', module.actions.find(a => a.id.endsWith('__letters_kept'))!.speaker!)!;
    const t = new AcademyTold(s, site, inn);
    t.below();
    return t;
  }
  // Whoever the letters came to, or somebody of the academy, talked to by who they are, and not by the name drawn for
  // them here.
  async talk(who: Who, ...rows: string[]): Promise<void> {
    await this.j.perform(`talk_to(${this.who(who)})`);
    await this.j.play(...rows);
  }
  who(who: Who): string {
    return this.s.campaign.module.actions.find(a => a.id.endsWith(`__${AcademyTold.asked[who]}`))!.speaker!;
  }
  // How far the inn lies is no matter here.
  below(): void { GeneratedWorld.put(this.s, this.inn.replace('region__', '')); }
  async up(): Promise<void> {
    await Laid.come(this.s, this.site);
    await this.j.play('Into the academy');
  }
  private get laid() {
    const { module } = this.s.campaign;
    return Structures.at(module, `${Object.keys(module.laid!)[0]!}__gate`)!;
  }
  get here(): string {
    const at = this.s.campaign.world.one('at', 'party')!;
    return [...this.laid.rooms].find(([, id]) => id === at)![0];
  }
  // To a room by the word that the situation has for it, by whatever rooms lie between in this country.
  async to(room: string): Promise<void> {
    const { record } = this.laid;
    for (const next of Laid.through(record, this.here, room)) {
      await this.j.play(`To ${record.rooms.find(r => r.id === next)!.name}`);
    }
    this.gone.push(room);
  }
  // The first of the letters read, and all of them carried up to whoever sent them.
  async asked(): Promise<void> {
    await this.talk('near', 'about the country round', 'about the academy', 'the first of the letters');
    await this.up();
  }
  async learned(): Promise<void> {
    await this.talk('porter', '\'s brother$');
    await this.to('kitchen');
    await this.j.play('Look behind the kitchen door');
    await this.to('library');
    await this.j.play('Look through the book of loans');
    await this.to('hall');
    await this.j.play('what he meant by forty As', 'cannot read$');
    await this.to('chancellor');
    await this.j.play('^Tell \\S+ about the letters', 'Read the last of the letters');
  }
  follow(aim: string): void {
    const { objectives = [] } = this.s.campaign.module;
    Pursuit.follow(this.s.campaign, objectives.find(o => o.id.endsWith(`__${aim}`))!.id);
  }
  knows(fact: string): boolean {
    return this.s.campaign.world.related('knows', 'party').some(r => r.args[1]!.endsWith(`__${fact}`));
  }
  async nights(n: number): Promise<void> {
    for (let i = 0; i < n; i++) { await this.j.play('Wait until dark', 'Wait until first light'); }
    await this.j.play('Wait an hour');
  }
}
