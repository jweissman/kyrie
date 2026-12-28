import { Glob } from 'bun';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { Journey } from '../../src/session/journey';
import { PlaySession } from '../../src/session/play-session';
import countries from '../../data/adventures/countries.json';
import { Placed } from './placed';

// What an adventure says of being come to late (its specs/late.json): how many watches the world has run by then, the
// hour its own end comes for a company that only waits there, the names its telling uses (`about`), and what is told to
// a company that left at once and is back `away` watches after.
export interface LateCase {
  watches: number;
  comes: { day: number; hour: number; reached: string };
  left: { away: number; about: string; told: string; reached: string };
}

const host = `Place land "the downs" is wilderness. Place green "the green" is room within land outdoors.
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 14. Initially Set quantity(party, rations) to 60.`;

// A story put into a world some days old, as a country's gate puts it there (a chapter among others), with its company
// on its road, or away from it on the host's green.
export class ComeLate {
  private constructor(private readonly id: string, private readonly entry: string, readonly journey: Journey) {}
  static cases(): { id: string; late: () => Promise<LateCase> }[] {
    return [...new Glob('data/adventures/*/specs/late.json').scanSync('.')].sort()
      .map(f => ({ id: f.split('/')[2]!, late: () => Bun.file(f).json() as Promise<LateCase> }));
  }
  static async start(adventure: string, watches: number): Promise<ComeLate> {
    const c = countries.countries.find(x => x.bundle.startsWith(`${adventure}/`))!, id = `p${c.id}`, dir = `alone/late${id}`;
    const source = new OverlayBundleSource(NodeBundleSource.shared, {
      [`${dir}/host.kyr`]: `Module host "A host for a story come to late" {\n${host}\n}`,
      [`${dir}/module.json`]: JSON.stringify({ version: 1, source: 'host.kyr', rules: ['world', 'bonds'], globals: ['party'],
        exports: { party: 'party' } }),
      [`${dir}/alone.campaign.json`]: JSON.stringify({ version: 1, name: 'A story come to late',
        modules: [{ id: 'host', bundle: 'module.json' }],
        party: [{ name: 'Mira', raceId: 'human', classId: 'warrior' }] }) });
    const session = await PlaySession.start(source.resolve(`${dir}/alone.campaign.json`), 'alone', source);
    const journey = Journey.of(session, true);
    (journey.campaign as unknown as { current: { elapsed: number } }).current.elapsed = watches;
    await journey.play('=+1');
    await journey.campaign.install({ id, bundle: source.resolve(`data/adventures/${c.bundle}`),
      imports: { party: 'host.party' }, chapter: true }, source, false);
    const late = new ComeLate(id, c.entry, journey);
    await late.back();
    return late;
  }
  private async at(place: string): Promise<void> { Placed.at(this.journey, place, false); await this.journey.play('=+1'); }
  back(): Promise<void> { return this.at(`${this.id}__${this.entry}`); }
  leave(): Promise<void> { return this.at('host__green'); }
  // Waited an hour at a time, until an ending is reached or so many watches are gone.
  async wait(most: number): Promise<void> {
    for (let k = 0; k < most && !this.reached.length; k += 6) { await this.journey.play('=+6'); }
  }
  get told(): string[] {
    return this.journey.campaign.history.flatMap(e => [e.response ?? '', ...(e.perceptions ?? []).map(p => p.text)]);
  }
  get reached(): string[] {
    const { world } = this.journey.campaign;
    return world.relates('reached') ? world.related('reached').map(r => r.args[0]!.replace(`${this.id}__`, '')) : [];
  }
  get time(): { day: number; hour: number } {
    const { world } = this.journey.campaign, of = (name: string) => world.number({ kind: 'call', name, args: ['clock'] });
    return { day: of('day'), hour: of('hour') };
  }
}
