import { createHash } from 'node:crypto';
import { z } from 'zod';
import { Creation } from '../../../web/engine/creation';
import { Scenarios } from '../../../web/scenarios';
import { CompanyChoices } from '../../campaign/company-choices';
import type { CountryCache } from '../../campaign/country-cache';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { Costs } from '../../costs';
import { ItemCatalog } from '../../item-catalog';
import { Creation as RulesCreation } from '../../rules/creation';
import { CountryDesigns, type CountryDesign } from '../../world/country-design';
import { WorldDrawings } from '../../world/world-drawings';
import { PlaySituation } from './play-situation';
import { PlaySpecialization } from '../play-specialization';
import { PlayCreation } from './play-creation';
import { PlayTool } from '../play-tool';
import { PlayerView } from '../../presentation/player-view';
import { StockOpenings } from '../../world/stock-openings';
import { PlaySession } from '../../session/play-session';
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
  .describe('A stock opening begun in first (capabilities.design.openings); none unless named').optional();
const country = z.object({ terrain: word.optional(), people: word.optional(), faith: word.optional(),
  adventures: z.array(word).min(1).max(4).describe('Scenario ids placed first (capabilities.design.adventures)')
    .optional() }).strict()
  .describe('Generated worlds only: the land, its people, their faith, its adventures (capabilities.design)');
const seed = z.string().trim().min(1).max(100).regex(new RegExp(String.raw`^[^/\\${controls}]+$`));
type Character = NonNullable<ServiceManifest['character']>;
export class PlaySetup {
  static readonly draft = z.object({ seed, character: character.optional() }).strict();
  static readonly country = z.object({ seed, country: country.optional() }).strict();
  static readonly creation = this.country.extend({ choices: PlayCreation.choices.optional() });
  static readonly schema = z.object({
    sessionId: word.max(64).describe('Reuse this room id on retry').optional(),
    name: name.describe('Name for the saved campaign').optional(),
    campaign: z.string().min(1).max(160).optional(), world: seed.optional(), seed: seed.optional(),
    origin: word.describe('Where and why the life begins (draw_country lists them)').optional(), opening, chain: z.enum(['salvage', 'carry', 'recover'], { error: 'Invalid chain: expected salvage, carry or recover' }).optional(),
    character: character.describe('Replaces the lead of an authored company, retaining the other members').optional(),
    creation: z.strictObject({ choices: PlayCreation.choices }).optional()
      .describe('Replay choices from creation_flow for a generated world'),
    situation: PlaySituation.choices.optional(), country: country.optional(),
    party: z.array(character).min(1).max(6).describe('Entire authored company, in seat order').optional(),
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
  // countries: those the service's rooms are opened in, kept (CountryCache). prepared: the country this one was opened
  // in, before whoever came into it, and before what the host sets up; an authored campaign's is itself as it opens.
  static async begin(input: Record<string, unknown>, countries?: CountryCache) {
    if (input.world !== undefined && typeof input.world !== 'string') {
      throw new Error('Invalid world: expected a seed string');
    }
    const options = this.schema.parse(input), { campaign, origin, opening, chain, party, country: design } = options;
    if (campaign && options.world) { throw new Error('Choose either campaign or world'); }
    if (options.world && options.seed) { throw new Error('Use world alone as the generated seed'); }
    if (party && (!campaign || options.character)) { throw new Error('Choose party alone for an authored campaign'); }
    if (options.creation && (campaign || options.character || party)) {
      throw new Error('Creation flow is for a generated world without character or party overrides');
    }
    if (campaign && (origin || opening || chain || design)) { throw new Error('Invalid generated options for campaign'); }
    const refused = design && (CountryDesigns.refused(design) ?? await this.unplaced(options.world, design));
    if (refused) { throw new Error(`Invalid country: ${refused}`); }
    const listed = Scenarios.list.find(s => s.manifest === campaign);
    if (campaign && !listed) { throw new Error(`No catalog campaign ${campaign}`); }
    const chosenSeed = options.seed ?? options.world ?? listed?.seed ?? 's0';
    const made = options.creation ? await PlayCreation.make(chosenSeed, design, options.creation.choices) : undefined;
    const lead = (!campaign && !made) || options.character ? this.chosen(options.character) : undefined;
    if (campaign && (lead?.standing || party?.some(m => m.standing))) {
      throw new Error('Character standing is supported for generated worlds only');
    }
    if (options.situation && campaign !== PlaySituation.campaign) { throw new Error('Relief requires The Long Man'); }
    const setup = options.situation && PlaySituation.draw({ seed: chosenSeed, situation: options.situation });
    const generated = { origin, opening, chain, countries, ...design ? { country: design } : {} };
    const session = campaign ? await this.authored(campaign, chosenSeed, lead, party) : made
      ? await this.fromFlow(chosenSeed, made, generated) : await this.generated(chosenSeed, lead!, generated);
    const prepared = session.campaign.cameInto ?? session.campaign.copy();
    if (setup) { await PlaySituation.install(session, setup); }
    const drawn = session.transcript.drawn;
    const specified = Object.keys(options).filter(k => k !== 'sessionId');
    if (campaign && !lead && !party) { specified.push('campaignParty'); }
    const manifest: ServiceManifest = { name: options.name ?? listed?.title ?? chosenSeed, seed: session.seed,
      ...campaign ? { campaign } : { world: chosenSeed, origin: drawn?.origin, opening: drawn?.opening },
      specified, character: lead, generated: campaign ? [] : ['country', ...origin ? [] : ['origin']], unsupported: [],
      company: PlayerView.observe(session.campaign).party.map(m => {
        const specialization = RulesCreation.classOf(m.classId)?.specializations?.find(id =>
          session.campaign.creatureStore.get(m.id).traits?.includes(id));
        return { id: m.id, name: m.name, ancestry: m.raceId, calling: m.classId, background: m.backgroundId,
          ...specialization ? { specialization } : {} };
      }),
      moduleDigest: Costs.time('module digest', () => createHash('sha256')
        .update(JSON.stringify(session.campaign.module)).digest('hex')) };
    return { session, manifest, setup, prepared };
  }
  // A chosen adventure this country cannot hold is refused before anything is begun (its drawing is kept:
  // WorldDrawings).
  private static async unplaced(world: string | undefined, design: CountryDesign): Promise<string | undefined> {
    if (!world || !design.adventures) { return undefined; }
    const drawing = await WorldDrawings.of(world, NodeBundleSource.shared, CountryDesigns.ask(design));
    return CountryDesigns.unplaced(design, drawing);
  }
  private static async authored(campaign: string, seed: string, lead?: Character,
    party?: z.infer<typeof character>[]) {
    const members = party?.map(m => this.member(this.chosen(m))) ?? (lead
      ? [this.member(lead), ...(await new Creation().setting(campaign)).party.slice(1)] : undefined);
    return PlaySession.start(campaign, seed, NodeBundleSource.shared, members);
  }
  private static async generated(world: string, lead: Character, options: Pick<ServiceManifest, 'opening' | 'origin'>
    & { chain?: string; countries?: CountryCache; country?: CountryDesign }) {
    const as = [lead.ancestry, lead.calling, lead.name, lead.background].filter(Boolean).join('/');
    const begun = await PlayTool.start({ ...PlayTool.parse([]), ...options, world, as, standing: lead.standing,
      specialization: lead.specialization });
    return begun.journey.session;
  }
  private static async fromFlow(world: string, made: Awaited<ReturnType<typeof PlayCreation.make>>,
    options: Pick<ServiceManifest, 'opening' | 'origin'> & { chain?: string; countries?: CountryCache; country?: CountryDesign }) {
    const starting = made.starting();
    const begun = await PlayTool.start({ ...PlayTool.parse([]), ...options, world,
      origin: options.origin ?? starting.origin }, undefined, starting.party[0]);
    return begun.journey.session;
  }
}
