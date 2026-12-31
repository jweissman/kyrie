import { createHash } from 'node:crypto';
import { z } from 'zod';
import { Creation } from '../../../web/engine/creation';
import { CompanyChoices } from '../../campaign/company-choices';
import type { CountryCache } from '../../campaign/country-cache';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { Costs } from '../../costs';
import { ItemCatalog } from '../../item-catalog';
import { Creation as RulesCreation } from '../../rules/creation';
import { CountryDesigns, type CountryDesign } from '../../world/country-design';
import { WorldDrawings } from '../../world/world-drawings';
import { PlaySpecialization } from '../play-specialization';
import { PlayCreation } from './play-creation';
import { PlayTool } from '../play-tool';
import { PlayerView } from '../../presentation/player-view';
import { FirstTurns } from '../../world/first-turns';
import type { FirstTurn } from '../../first-turn';
import { StockOpenings } from '../../world/stock-openings';
import type { PlaySession } from '../../session/play-session';
import type { Begun } from './room-opening';
import type { ServiceManifest } from './session-repository';

const word = z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/);
// Control characters spelled as ranges, not \p{Cc}: MCP clients compile these patterns outside JavaScript.
const controls = String.raw`\x00-\x1f\x7f-\x9f`;
const name = z.string().trim().min(1).max(40).regex(new RegExp(String.raw`^[^{}"\\/${controls}]+$`));
const calling = z.string().trim().min(1).max(161).regex(/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)?$/);
const specialization = z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_ -]+$/);
const character = z.object({ name: name.optional(), ancestry: word.optional(), calling: calling.optional(),
  specialization: specialization.describe('Specialization id, name or title; catalog can list them').optional(),
  background: word.optional(), standing: word.describe('Generated worlds only').optional() }).strict();
const opening = z.enum(StockOpenings.named)
  .describe('A stock opening begun in first (plan_story says which); none unless named').optional();
// Written into the world as they are said: no sentence of its own, and nothing the language would read.
const words = z.string().trim().min(1).regex(new RegExp(String.raw`^[^{}"\\${controls}]+$`));
const turn = z.strictObject({ id: z.enum(FirstTurns.ids), who: name.optional(), role: words.max(80).optional(),
  pronouns: z.enum(['she', 'he', 'they']).optional(), other: name.optional(), what: words.max(100).optional(),
  where: words.max(60).optional(), happened: words.max(280).optional(), found: words.max(280).optional(),
  then: words.max(160).optional() })
  .describe('What the life opens on: one person who wants one thing (plan_story lists them, and says what each word is for). What is left out is drawn');
const country = z.object({ terrain: word.optional(), people: word.optional(), faith: word.optional(),
  adventures: z.array(word).min(1).max(4).describe('Scenario ids placed first (plan_story lists them)')
    .optional() }).strict()
  .describe('Generated worlds only: the land, its people, their faith, its adventures (plan_story says what can be)');
const seed = z.string().trim().min(1).max(100).regex(new RegExp(String.raw`^[^/\\${controls}]+$`));
type Character = NonNullable<ServiceManifest['character']>;
interface Asked { chain?: string; countries?: CountryCache; country?: CountryDesign; turn?: FirstTurn }
export class PlaySetup {
  static readonly seed = seed;
  static readonly turn = turn;
  static readonly words = words;
  static readonly draft = z.object({ seed, character: character.optional() }).strict();
  static readonly country = z.object({ seed, country: country.optional() }).strict();
  static readonly creation = this.country.extend({ choices: PlayCreation.choices.optional() });
  static readonly schema = z.object({
    sessionId: word.max(64).describe('Reuse this room id on retry').optional(),
    name: name.describe('Name for the saved campaign').optional(),
    world: seed.describe('The seed its country is drawn from; omit for a country nobody has seen').optional(),
    origin: word.describe('Where and why the life begins (plan_story lists them)').optional(), opening,
    turn: turn.optional(),
    chain: z.enum(['salvage', 'carry', 'recover'], { error: 'Invalid chain: expected salvage, carry or recover' }).optional(),
    character: character.describe('Who is played: ask the player. A calling at least').optional(),
    creation: z.strictObject({ choices: PlayCreation.choices }).optional()
      .describe('Who is played, by the choices of creation_flow, in place of character'),
    country: country.optional(),
    plan: z.string().trim().min(1).max(1200).describe('What the narrator hopes for, from plan_story: the room\'s first private note').optional(),
  }).strict();

  private static chosen(c: z.infer<typeof character> = {}): Character {
    const ancestry = c.ancestry ?? 'human';
    const ordinary = { name: 'Wren', ...c, ancestry, calling: c.calling ?? 'warrior' };
    const chosen = c.specialization || c.calling?.includes('/') || CompanyChoices.refused(this.member(ordinary))
      ? PlaySpecialization.chosen(c.calling, c.specialization, ancestry) : { calling: ordinary.calling };
    const choice = { ...ordinary, ...chosen };
    const refused = CompanyChoices.refused(this.member(choice));
    if (refused) { throw new Error(`Invalid character: ${refused}`); }
    if (!ItemCatalog.canon.ancestry(choice.ancestry)?.classes.includes(RulesCreation.classId(choice.calling))) {
      throw new Error(`Invalid character: ${choice.ancestry} cannot be ${choice.calling}`);
    }
    if (c.standing && !Creation.catalog().standings?.some(s => s.id === c.standing)) {
      throw new Error('Invalid character standing');
    }
    return choice;
  }
  private static member(c: Character) {
    return { name: c.name, raceId: c.ancestry, classId: c.calling,
      ...c.background ? { backgroundId: c.background } : {}, ...c.standing ? { standing: c.standing } : {},
      ...c.specialization ? { traits: [c.specialization] } : {} };
  }
  static create(input: unknown) {
    const given = this.draft.parse(input), character = this.chosen(given.character);
    return { world: given.seed, character, rolled: Creation.rolled(given.seed, character.calling) };
  }
  static flow(input: unknown) { return PlayCreation.preview(this.creation.parse(input)); }
  // countries: those the service's rooms are opened in, kept (CountryCache).
  static async begin(input: Record<string, unknown>, countries?: CountryCache): Promise<Begun> {
    const options = this.schema.parse(input), { opening, chain, country: design, turn } = options;
    // Whoever is met first is met on a road: a life asked to open so, and not told why it comes, comes by one.
    const origin = options.origin ?? (turn ? 'wanderer' : undefined);
    if (!options.character === !options.creation) {
      throw new Error('Say who is played: a character with a calling, or creation from creation_flow, one of the two. Ask the player');
    }
    if (options.character && !options.character.calling && !options.character.specialization) {
      throw new Error('A character has a calling: ask the player (catalog lists them)');
    }
    const world = options.world ?? crypto.randomUUID().slice(0, 8);
    const refused = design && (CountryDesigns.refused(design) ?? await this.unplaced(world, design));
    if (refused) { throw new Error(`Invalid country: ${refused}`); }
    const generated = { origin, opening, chain, countries,
      ...design ? { country: design } : {}, ...turn ? { turn } : {} };
    const made = options.creation ? await PlayCreation.make(world, design, options.creation.choices) : undefined;
    const lead = made ? undefined : this.chosen(options.character);
    const session = made ? await this.fromFlow(world, made, generated) : await this.generated(world, lead!, generated);
    const { drawn } = session.transcript;
    return { session, prepared: session.campaign.cameInto ?? session.campaign.copy(), plan: options.plan,
      manifest: this.manifest(session, { name: options.name ?? world, world, origin: drawn?.origin,
        opening: drawn?.opening, turn: drawn?.turn, character: lead,
        specified: Object.keys(options).filter(k => k !== 'sessionId'),
        generated: [...options.world ? [] : ['world'], 'country', ...origin ? [] : ['origin']] }) };
  }
  // What a room says of itself, however its life was begun.
  static manifest(session: PlaySession, of: Omit<ServiceManifest, 'seed' | 'unsupported'>): ServiceManifest {
    return { ...of, seed: session.seed, unsupported: [],
      company: PlayerView.observe(session.campaign).party.map(m => {
        const specialization = RulesCreation.classOf(m.classId)?.specializations?.find(id =>
          session.campaign.creatureStore.get(m.id).traits?.includes(id));
        return { id: m.id, name: m.name, ancestry: m.raceId, calling: m.classId, background: m.backgroundId,
          ...specialization ? { specialization } : {} };
      }),
      moduleDigest: Costs.time('module digest', () => createHash('sha256')
        .update(JSON.stringify(session.campaign.module)).digest('hex')) };
  }
  // A chosen adventure this country cannot hold is refused before anything is begun (its drawing is kept:
  // WorldDrawings).
  private static async unplaced(world: string, design: CountryDesign): Promise<string | undefined> {
    if (!design.adventures) { return undefined; }
    const drawing = await WorldDrawings.of(world, NodeBundleSource.shared, CountryDesigns.ask(design));
    return CountryDesigns.unplaced(design, drawing);
  }
  private static async generated(world: string, lead: Character, options: Pick<ServiceManifest, 'opening' | 'origin'>
    & Asked) {
    const as = [lead.ancestry, lead.calling, lead.name, lead.background].filter(Boolean).join('/');
    const begun = await PlayTool.start({ ...PlayTool.parse([]), ...options, world, as, standing: lead.standing,
      specialization: lead.specialization });
    return begun.journey.session;
  }
  private static async fromFlow(world: string, made: Awaited<ReturnType<typeof PlayCreation.make>>,
    options: Pick<ServiceManifest, 'opening' | 'origin'> & Asked) {
    const starting = made.starting();
    const begun = await PlayTool.start({ ...PlayTool.parse([]), ...options, world,
      origin: options.origin ?? starting.origin }, undefined, starting.party[0]);
    return begun.journey.session;
  }
}
