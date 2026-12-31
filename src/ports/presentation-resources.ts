import type { CardPicture } from './card-picture';
import type { CreatureStore } from '../creature-store';
import type { ItemCatalog } from '../item-catalog';
import type { LandChart, Module, World } from 'kyr-lang';
import type { Structure } from 'kyr-cartographer';
import { Installed } from './installed';

// figure: their figure alone at the company's one distance, where they are one of the owner's sitters (DR-487,
// scripts/sitters-figures.py): any six of them stand side by side as one picture. mirrored: turned about, as a glass
// shows them (a double of someone's, in a fight).
export interface Face { id: string; src: string; medium: string; figure?: string; at?: [number, number];
  mirrored?: true }
// focus: where the face sits down, across: where it sits across, each a percentage of the painting's height or width.
// card: where the thing is a card of the arcana, its face as every page draws a card (CardPictures, OR-8188).
// cut: a sitter's figure alone, its field let through, for the place to be seen behind them.
// paint: where the paint is in that cut-out, by which a page sets the figure and never by its picture's frame (DR-548).
export interface Portrait { src: string; large: string; cut?: string; paint?: Paint; focus: number; across?: number;
  credit?: string; card?: CardPicture }
// The figure's edges and the crown of the head, each a fraction of the picture's width or height, and how wide the
// picture is for its height.
// cut: the sides of the picture the paint is cut straight by. side: the side the figure stands to, so that a cut lies
// where the page itself ends: the left for one cut most on the left, else the right.
export interface Paint { left: number; crown: number; right: number; foot: number; wide: number;
  cut?: 'left' | 'right' | 'both'; side: 'left' | 'right' }
// kinds: what each emblem of the set is drawn for, where it stands for several things by their kind.
export interface EmblemSet { about?: string; kinds?: Record<string, string[]>; paths: Record<string, string>;
  text?: Record<string, string> }
// The owner's drawn emblems (OR-7170): a sheet of nine cut to ink on nothing, each cell under web/reader/paintings at
// `path`, its category `set:cell` and said by its word; a sheet of plates (the wonders) is each a singular thing's.
export interface DrawnSheet { sheet: string; set: string; path: string; kind?: 'emblem' | 'plate'; cells: string[];
  words?: Record<string, string> }
export interface EmblemTable { sets: Record<string, EmblemSet>; drawn?: { about?: string; sheets: DrawnSheet[] } }
export interface PaintingLook { form?: string; shows?: string; light?: string; season?: string; weather?: string }
export interface PaintingFitTable { rules: unknown[]; paintings: Record<string, PaintingLook> }
export interface LikenessResources {
  readonly ids: ReadonlySet<string>;
  src(id: string): string;
  portrait(id: string): Portrait | undefined;
}
export interface CompanyPortraitResources {
  said(world: World, ref: string): string | undefined;
  // standing: what a life being made is born to; one in play has the likeness its making gave it. seen: of a life being
  // made, who stood across the title before it, a little likelier to be theirs (CompanySitters.played).
  member(member: { id: string; name: string; raceId: string; classId?: string; backgroundId?: string;
    standing?: string },
    said: { pronoun?: string; likeness?: string; seen?: readonly string[] }, taken?: Set<string>): Face | undefined;
  // The likenesses a member could have instead of the one they are given, theirs first; none where there is no choice.
  faces(member: Parameters<CompanyPortraitResources['member']>[0],
    said: { pronoun?: string; seen?: readonly string[] }): string[];
  // The face of one who is of no company and nobody the world holds (one who came at a foe's call).
  stranger(member: { id: string; raceId: string; classId?: string }, taken: ReadonlySet<string>): Face | undefined;
  // A company to stand together with nobody named, from left to right, the same for the same key (Spread); none where
  // nobody has sat for one.
  spread(key: string): TitleSpread;
  // How a company stands as one picture, each by their figure's id, or by nothing where they have none (Stances).
  together(ids: readonly (string | undefined)[]): Standing[];
}
// The company a title drew: what it was drawn by, in a word or two, who they are, and what their pictures are called.
export interface TitleSpread { by: string; company: Face[]; called: string[] }
// Somebody's place in a company standing together, in parts of their figure's width: how wide, and how far their face
// is from the middle of it to the right; and how many stand before them, as a negative number, nobody nought.
export interface Standing { wide: number; aside: number; depth: number }
export interface CreaturePortraitResources {
  // varied: the variations of the one shown, besides their kind's own.
  face(catalog: ItemCatalog, raceId: string, varied?: readonly string[]): Face | undefined;
  of(catalog: ItemCatalog, raceId: string, varied?: readonly string[]): Portrait | undefined;
}
// What the paintings read of a world to know who its people are: named here, so that the port, which the rules and the
// fights stand over, reaches no campaign (OR-8703). A CampaignView has it all.
export interface Peopled {
  readonly world: World;
  readonly module: Readonly<Module>;
  readonly canonless: boolean;
  readonly plainFaces?: boolean;
  readonly playerActor: string | undefined;
  readonly readout: { readonly seed: string; readonly inhabitants: Readonly<Record<string, readonly string[]>>;
    readonly creatures: CreatureStore['live'] };
  // The placements that may wait, each with its modules (PendingPlacements).
  readonly waits: readonly { id: string; modules: string[]; last?: true }[] | undefined;
}
// Everyone's painting, written out: each person's id, and their painting's or none.
export type Hung = readonly (readonly [string, string | null])[];
export interface SittingResources {
  painted(campaign: Peopled, id: string): boolean;
  of(campaign: Peopled, id: string): string | undefined;
  // Each of a band in its fight by a painting of their own, by member (BandFaces).
  band(campaign: Peopled, id: string, called?: string): ReadonlyMap<string, string>;
  // Everyone of the world as it stands given their painting, ahead of the first page to show anyone: a few at a step.
  ready(campaign: Peopled): Iterable<void>;
  // Everyone's as worked out for the world as it stands, to be kept with it (a world made ahead); and those kept, given
  // back to that world without being worked out again.
  written(campaign: Peopled): Hung;
  given(campaign: Peopled, hung: Hung): void;
}
export interface FigureCell { sheet: string; at: number; of: number }
export interface ItemPlateResources {
  of(world: World, item: string, catalog: ItemCatalog): Portrait | undefined;
  kind(kind: string, catalog: ItemCatalog): Portrait | undefined;
}
// The setting's scenery (data/paintings/scenery.json): which painting for which kind of place and country, by season,
// and what kind of place a scene is by its words.
export interface SceneryTable {
  views: Record<string, string[]>; within: Record<string, string[]>; approaches: Record<string, string[]>;
  winter: string[]; spring: string[]; summer: string[]; autumn: string[]; winterOpen: string[];
  places: Record<string, string | string[]>; kinds: unknown[]; generic: string[];
}
// A banned expression or construction of the setting's editorial (data/editorial/prose-lint.json), with why.
export interface ProseLintEntry { phrase?: string; pattern?: string; why: string; evidence: string }
// What the screen reads of the world's own making, which only the setting's world knows (given by the roots' boots:
// Kyrie.boot's readings, src/world/screen-readings.ts): a country's terrain in the words a journey says it in, a
// region's land as its author set its places, and what a thing that points says from where the company stands.
export interface WorldReadings {
  terrain(terrain: string): string;
  chart(module: Module, region: string): LandChart | undefined;
  points(world: World, kind: string): string | undefined;
}
export interface PresentationDomain {
  // The setting's Atlas, as the Mercy text of its ontology (Emphasis reads it: data/rules/atlas.mercy); none, every
  // act neutral and said by nothing.
  atlas: string;
  voiceIds: readonly string[];
  voice<T>(id: string): T | undefined;
  emblems: EmblemTable;
  paintingFit: PaintingFitTable;
  likeness: LikenessResources;
  companyPortraits: CompanyPortraitResources;
  creaturePortraits: CreaturePortraitResources;
  sittings: SittingResources;
  itemPlates: ItemPlateResources;
  // A calling's small figure, one cell of a sheet of them, light on dark; none where the setting draws none.
  calling(id: string): FigureCell | undefined;
  scenery: SceneryTable;
  proseLint: readonly ProseLintEntry[];
  // The quarters of a town by id, each with the roles of the places it holds (data/generation/town/quarters.json).
  quarters: Record<string, { roles: string[] }>;
  // The buildings kept as records, each drawn and walked from its own (data/structures, DR-665).
  structures: readonly Structure[];
  // What crossing a stretch of open ground takes, in minutes (the land's tracts: a meadow's).
  openGround: number;
  readings: WorldReadings;
}

// Presentation resources belong to the installed setting. Readers keep plain behaviour when none has been installed:
// no lines, no emblems or paintings, and no fit rule that refuses a painting.
export class PresentationResources {
  private static readonly ids = new Set<string>();
  private static noVoice<T>(): T | undefined { return undefined; }
  private static noSrc(id: string): string { return `paintings/${id}.webp`; }
  private static noPortrait(): Portrait | undefined { return undefined; }
  private static noSaid(): string | undefined { return undefined; }
  private static noMember(): Face | undefined { return undefined; }
  private static noFaces(): string[] { return []; }
  private static noFace(): Face | undefined { return undefined; }
  private static noSpread(): TitleSpread { return { by: '', company: [], called: [] }; }
  private static evenly(ids: readonly unknown[]): Standing[] {
    return ids.map(() => ({ wide: .4, aside: 0, depth: 0 }));
  }
  private static noCreature(): Portrait | undefined { return undefined; }
  private static unpainted(): boolean { return false; }
  // No one is painted.
  private static unready(): Iterable<void> { return []; }
  private static noSitting(): string | undefined { return undefined; }
  private static noneHung(): Hung { return []; }
  private static unhung(): void { /* no one is painted */ }
  private static noBand(): ReadonlyMap<string, string> { return new Map(); }
  private static noItem(): Portrait | undefined { return undefined; }
  private static noCalling(): FigureCell | undefined { return undefined; }
  private static noKind(): Portrait | undefined { return undefined; }
  private static sameTerrain(terrain: string): string { return terrain; }
  private static noChart(): LandChart | undefined { return undefined; }
  private static noPoints(): string | undefined { return undefined; }
  private static current(): PresentationDomain { return Installed.optional('presentation') ?? absent; }
  static provide(parts: Partial<PresentationDomain>): void {
    Installed.provide('presentation', { ...absent, ...this.current(), ...parts });
  }
  static domain(): PresentationDomain { return this.current(); }
  static voice<T>(id: string): T | undefined { return this.current().voice(id); }
  static readonly atlas = (): string => this.current().atlas;
  static readonly emblems = (): EmblemTable => this.current().emblems;
  static readonly paintingFit = (): PaintingFitTable => this.current().paintingFit;
  static readonly likeness = (): LikenessResources => this.current().likeness;
  static readonly companyPortraits = (): CompanyPortraitResources => this.current().companyPortraits;
  static readonly creaturePortraits = (): CreaturePortraitResources => this.current().creaturePortraits;
  static readonly sittings = (): SittingResources => this.current().sittings;
  static readonly itemPlates = (): ItemPlateResources => this.current().itemPlates;
  static calling(id: string): FigureCell | undefined { return this.current().calling(id); }
  static readonly scenery = (): SceneryTable => this.current().scenery;
  static readonly proseLint = (): readonly ProseLintEntry[] => this.current().proseLint;
  static readonly quarters = (): Record<string, { roles: string[] }> => this.current().quarters;
  static readonly structures = (): readonly Structure[] => this.current().structures;
  static readonly openGround = (): number => this.current().openGround;
  static readonly readings = (): WorldReadings => this.current().readings;
  static defaults(): PresentationDomain {
    return {
      atlas: '',
      voiceIds: [],
      voice: this.noVoice,
      emblems: { sets: {} },
      paintingFit: { rules: [], paintings: {} },
      likeness: { ids: this.ids, src: this.noSrc, portrait: this.noPortrait },
      companyPortraits: { said: this.noSaid, member: this.noMember, stranger: this.noMember, faces: this.noFaces,
        spread: this.noSpread, together: this.evenly },
      creaturePortraits: { face: this.noFace, of: this.noCreature },
      sittings: { painted: this.unpainted, of: this.noSitting, band: this.noBand, ready: this.unready,
        written: this.noneHung, given: this.unhung },
      itemPlates: { of: this.noItem, kind: this.noKind },
      calling: this.noCalling,
      scenery: { views: {}, within: {}, approaches: {}, winter: [], spring: [], summer: [], autumn: [], winterOpen: [],
        places: {}, kinds: [], generic: [] },
      proseLint: [],
      quarters: {},
      structures: [],
      openGround: 60,
      readings: { terrain: this.sameTerrain, chart: this.noChart, points: this.noPoints },
    };
  }
}
const absent = PresentationResources.defaults();
