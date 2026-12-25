import { SceneScript, SceneSockets, type Socket } from 'kyr-lang';
import { BundleManifests } from '../campaign/bundle-manifests';
import type { BundleSource } from '../campaign/bundle-source';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { OverlayBundleSource } from '../campaign/overlay-bundle-source';
import { SingleModule } from '../campaign/single-module';
import { StagedSituations } from '../campaign/staged-situations';

export interface Played { source: BundleSource; campaign: string; filled: [string, string][]; as: string }
interface Filled { id: string; name: string }
// The small world a brick is played in by itself (OR-10365): a hut with a road past it, a neighbour at each, and a
// company of one with five coins. A brick says in its front matter what it needs of where it stands (SceneSockets), and
// each socket is filled from what is here: the first place is the hut and the next the road; people stand by turns in
// the hut and on the road; a way is the way between; a thing, or an item to be taken up, lies in the hut; a mark is a
// relation of this world's own. A socket for another brick is drawn from the library's table, as it is wherever a brick
// stands. One maker for the author's `scene play` and for the specs of the bricks (test/small/bricks), so that both
// meet a brick on one ground.
export class BrickWorld {
  private static readonly places = ['hut', 'road'] as const;
  private static readonly people = [['nell', 'Nell Rook', 'a tinker', 'she'], ['abel', 'Abel Moss', 'a chandler', 'he'],
    ['joan', 'Joan Pike', 'a carter', 'she'], ['wat', 'Wat Fell', 'a drover', 'he']] as const;
  // The hut and the road, two neighbours or as many as are asked for, and whatever else is said of it (a staging).
  static of(more: string, people = 2): string {
    const who = this.people.slice(0, Math.max(2, people)).map(([id, name, role, pronoun], i) =>
      `Person ${id} "${name}" at ${this.places[i % 2]!} { Role "${role}". Peaceable. Pronouns ${pronoun}. }`);
    return `Place hut "the hut" is room at 1, 0 outdoors.
  Place road "the road" is room at 0, 0 outdoors.
  Passage road_way "the road" is path between hut and road taking 5 minutes.
  ${who.join('\n  ')}
  Company party "You" of 1 at hut.
  Initially Set quantity(party, gold) to 5.
  ${more}`;
  }
  // The brick a script says it is, staged in the hut with every socket filled; and what each was filled with, by name.
  // One this world has nothing for is left unbound, and the staging says so in its own words.
  static stage(id: string, sockets: readonly Socket[]): { kyr: string; filled: [string, string][] } {
    const taken = { place: 0, group: 0, passage: 0, thing: 0, item: 0 }, bound: string[] = [];
    const filled: [string, string][] = [], own: string[] = [];
    const stands = SceneSockets.place(sockets);
    for (const s of sockets.filter(x => !x.any)) {
      const to = this.fill(s, taken, own);
      if (!to) { continue; }
      if (s.id !== stands) { bound.push(`${s.id} bound to ${to.id}.`); }
      filled.push([s.id, to.name]);
    }
    const kyr = `${own.join('\n  ')}\n  Stage played ${JSON.stringify(id)} of ${id} at hut { ${bound.join(' ')} }`;
    return { kyr: this.of(kyr, taken.group), filled };
  }
  private static fill(s: Socket, taken: Record<string, number>, own: string[]): Filled | undefined {
    const n = taken[s.type] = (taken[s.type] ?? 0) + 1;
    switch (s.type) {
      case 'place': { const id = this.places[n - 1]; return id && { id, name: `the ${id}` }; }
      case 'group': {
        const who = this.people[n - 1], where = n % 2 ? 'in the hut' : 'on the road';
        return who && { id: who[0], name: `${who[1]}, ${where}` };
      }
      case 'passage': return n === 1 ? { id: 'road_way', name: 'the way from the hut to the road' } : undefined;
      case 'thing':
        own.push(`Entity ${s.id}_here: thing ${JSON.stringify(s.name)}.`);
        return { id: `${s.id}_here`, name: s.name };
      case 'item':
        own.push(`Kind ${s.id}_kind ${JSON.stringify(s.name)} is gear.`,
          `Item ${s.id}_here ${JSON.stringify(s.name)} is ${s.id}_kind at hut.`);
        return { id: `${s.id}_here`, name: s.name };
      case 'relation': own.push(`Relation ${s.id}_here(group).`); return { id: `${s.id}_here`, name: 'a mark' };
      default: return undefined;
    }
  }
  // A script played by itself in this world, its text laid over the library's under its own id: a brick; or any other
  // that asks for a company or for whoever it is bound to, on all the shared rules. None where a script asks for
  // neither, whose own Kyr makes its company.
  static played(file: string, text: string, base: BundleSource = NodeBundleSource.shared): Played | undefined {
    const { front } = SceneScript.read(text, file), sockets = SceneSockets.of(front.bound);
    if (!front.id || (!front.order && !front.company && !sockets.length)) { return undefined; }
    const as = base.resolve(StagedSituations.script(front.id)), { kyr, filled } = this.stage(front.id, sockets);
    const laid: Record<string, string> = { [as]: text };
    if (!front.order) {
      laid[base.resolve(StagedSituations.path(front.id))] = JSON.stringify({ ...BundleManifests.of(text, as),
        rules: ['world', 'bonds'] });
    }
    return { ...SingleModule.source(kyr, { base: new OverlayBundleSource(base, laid) }), filled, as };
  }
}
