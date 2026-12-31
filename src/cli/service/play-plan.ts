import { z } from 'zod';
import { Content } from '../../content';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { CountryDesigns, type CountryDesign } from '../../world/country-design';
import { Origins } from '../../world/origins';
import type { Region } from '../../world/region-writer';
import { WorldDrawings } from '../../world/world-drawings';
import { KingdomBook } from './books/kingdom-book';
import { PlanChoices, type Adventure, type Refused } from './plan-choices';
import { PlanMatch, type Held, type Near } from './plan-match';
import { PlaySetup } from './play-setup';

type Drawing = Awaited<ReturnType<typeof WorldDrawings.of>>;
interface Drawn { seed: string; country: CountryDesign; drawing: Drawing; region: Region; adventures: Adventure[];
  origins: { id: string; title: string; choice: string }[] }

// A story planned before a word of it is played, and the world shaped to hold it before it is drawn (OR-14001, DR-675).
// Asked nothing, it says all that can be asked. Asked for a story, it draws the country nearest to it and says what of
// it is there, what is not and the nearest to that; nothing is begun, and start_session draws the same country again.
export class PlayPlan {
  private static words(most: number) { return z.string().trim().min(1).max(most); }
  static readonly asked = z.strictObject({
    story: this.words(1200).optional()
      .describe('The story hoped for, its people and its turn. Private: kept as the room\'s first note'),
    wants: z.array(this.words(120)).max(8).optional()
      .describe('What it needs, a few words each: a place, someone, its first trouble'),
    seed: PlaySetup.seed.optional().describe('Omit for a country nobody has seen'),
    country: z.strictObject({ terrain: this.words(40).optional(), people: this.words(40).optional(),
      faith: this.words(40).optional(),
      adventures: z.array(this.words(80)).max(4).optional() }).optional()
      .describe('In any words; what cannot be is said, with the nearest'),
    origin: this.words(40).optional().describe('Where and why the life begins'),
    opening: this.words(40).optional(),
  });
  static async read(input: Record<string, unknown>) {
    const asked = this.asked.parse(input);
    return Object.keys(asked).length ? this.planned(asked) : { ...PlanChoices.all(),
      next: 'Call again with a story, what it wants and the country it is set in. Only an origin has to wait for the country.' };
  }
  // The country a room is in, or a plan came to, as its narrator's book of it.
  static async kingdom(seed: string, design: CountryDesign = {}): Promise<string> {
    const { region, adventures, origins } = await this.draw(seed, design);
    return KingdomBook.write({ region, adventures, origins });
  }
  private static async planned({ story, wants = [], origin, opening, ...asked }: z.infer<typeof PlayPlan.asked>) {
    const { country, refused } = PlanChoices.country(asked.country ?? {});
    const seed = asked.seed ?? crypto.randomUUID().slice(0, 8);
    const drawn = await this.fitted(seed, country, refused);
    const { region, origins } = drawn, near = new PlanMatch(this.holds(drawn));
    const begins = this.one('origin', origin, origins, refused);
    const opens = this.one('opening', opening, PlanChoices.openings(), refused);
    const start = { world: seed, country: drawn.country, ...begins ? { origin: begins } : {},
      ...opens ? { opening: opens } : {}, ...story ? { plan: story } : {} };
    return { country: { name: region.name, terrain: region.terrain, people: region.ancestry,
      peoples: region.peoples ?? [region.ancestry], faith: region.domain, deity: region.deity,
      towns: region.settlements.map(s => s.name), wonder: region.wonder.description,
      adventures: drawn.adventures.map(({ id, title }) => ({ id, title })) },
    origins, ...wants.length ? { wants: wants.map(want => this.answered(want, near.near(want))) } : {},
    refused: refused.map(r => this.among(r, region)), start,
    next: 'Study the kingdom with this start\'s world and country. Ask the player who they are, then start_session with this start and their character.' };
  }
  private static answered(want: string, found: Near[]) {
    return found.length ? { want, near: found.map(({ lines: _lines, ...f }) => f) }
      : { want, near: [], instead: 'Nothing here is said in those words. Read the adventures and openings (plan_story with nothing asked) for one that means it, and ask for that by its id. Else a person may tell of it as told, or a ruling make a small part of it when the player tries' };
  }
  // A people who keep no country may live in this one all the same.
  private static among(r: Refused, { peoples = [], name }: Region): Refused {
    const there = peoples.find(p => r.asked.toLowerCase().includes(KingdomBook.people(p)));
    return there ? { ...r, nearest: `${KingdomBook.people(there)}, who live in ${name} among its people` } : r;
  }
  private static one(what: string, said: string | undefined,
    of: readonly { id: string; title: string; choice?: string; about?: string }[],
    refused: Refused[]): string | undefined {
    if (!said || of.some(o => o.id === said)) { return said; }
    const held = of.map(o => ({ kind: what, id: o.id, name: o.title, said: o.choice ?? o.about ?? '' }));
    const near = new PlanMatch(held).near(said, 1)[0];
    refused.push({ asked: said, why: `no ${what} here is that; there are ${of.map(o => o.id).join(', ')}`,
      ...near?.id ? { nearest: near.id } : {} });
    return near?.id;
  }
  // The country with every adventure it can hold, and why it cannot hold the rest.
  private static async fitted(seed: string, country: CountryDesign, refused: Refused[]): Promise<Drawn> {
    const { adventures = [], ...land } = country, held: string[] = [];
    for (const id of adventures) {
      const asked = { ...land, adventures: [...held, id] };
      const why = CountryDesigns.unplaced(asked, await this.drawing(seed, asked));
      if (why) { refused.push({ asked: id, why }); } else { held.push(id); }
    }
    return this.draw(seed, { ...land, ...held.length ? { adventures: held } : {} });
  }
  private static drawing(seed: string, country: CountryDesign): Promise<Drawing> {
    return WorldDrawings.of(seed, NodeBundleSource.shared, CountryDesigns.ask(country));
  }
  // What the country calls the places an adventure stands at, by the names the adventure has for them.
  private static called({ region, placements }: Drawing, scenario: string) {
    const p = placements.find(x => x.scenario === scenario), places = [...region.settlements, ...region.sites];
    return p && new Map(Object.entries(p.bindings).flatMap(([role, id]) =>
      places.filter(x => x.id === id).map(x => [role, x.name] as const)));
  }
  private static async draw(seed: string, country: CountryDesign): Promise<Drawn> {
    const drawing = await this.drawing(seed, country), { region, placements } = drawing;
    const known = await Origins.load(NodeBundleSource.shared);
    const origins = Origins.choices(known, region, placements, Content.vocabulary())
      .map(({ id, title, choice }) => ({ id, title, choice }));
    const adventures = PlanChoices.adventures(id => this.called(drawing, id));
    return { seed, country, drawing, region, origins, adventures };
  }
  // Everything of the country a want may be near to.
  private static holds({ region: r, adventures, origins }: Drawn): Held[] {
    return [...adventures.map(a => ({ kind: 'adventure', id: a.id, name: a.title, said: `${a.story} ${a.about.join('; ')}` })),
      ...KingdomBook.near(r).map(p => ({ kind: 'up the road', name: p.name, said: `${p.side}, ${p.hours} hours: ${p.far}`,
        lines: [p.heard] })),
      ...r.settlements.map(s => ({ kind: 'town', name: s.name, said: `a ${s.size} living by ${s.trade}`,
        lines: [`${s.innkeeper} the innkeeper of ${s.inn}`, `${s.priest} the priest of the shrine`, `${s.merchant} the ${s.merchantType}`,
          `${s.traveller}, a ${s.calling}`] })),
      ...r.sites.map(s => ({ kind: 'wild place', name: s.name, said: `a ${s.kind}, ${s.hours} hours off` })),
      ...(r.history?.makers ?? []).map(m => ({ kind: 'the old makers', name: m.epithet, said: m.craft, lines: [m.belief, m.fate] })),
      ...r.history?.successors ? [{ kind: 'who came after', name: r.history.successors.name,
        said: `${r.history.successors.were}; they made ${r.history.successors.made}`, lines: [r.history.successors.fall] }] : [],
      ...origins.map(o => ({ kind: 'origin', id: o.id, name: o.title, said: o.choice })),
      ...PlanChoices.held().filter(h => h.kind === 'opening' || !adventures.some(a => a.id === h.id))
        .map(h => h.kind === 'opening' ? h : { ...h, kind: 'adventure not here, to be asked for by its id' })];
  }
}
