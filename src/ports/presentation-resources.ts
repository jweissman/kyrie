import type { Campaign } from '../campaign/campaign';
import type { ItemCatalog } from '../item-catalog';
import type { World } from 'kyr-lang';
import { Installed } from './installed';

export interface Face { id: string; src: string; medium: string; at?: [number, number] }
// focus: where the face sits down, across: where it sits across, each a percentage of the painting's height or width.
export interface Portrait { src: string; large: string; focus: number; across?: number; credit?: string }
export interface EmblemSet { about?: string; paths: Record<string, string>; text?: Record<string, string> }
// The owner's drawn emblems (OR-7170): a sheet of nine cut to ink on nothing, each cell under web/reader/paintings at
// `path`, its category `set:cell` and said by its word; a sheet of plates (the wonders) is each a singular thing's.
export interface DrawnSheet { sheet: string; set: string; path: string; kind?: 'emblem' | 'plate'; cells: string[];
  words?: Record<string, string> }
export interface EmblemTable { sets: Record<string, EmblemSet>; drawn?: { about?: string; sheets: DrawnSheet[] } }
export interface PaintingLook { shows?: string; light?: string; season?: string; weather?: string }
export interface PaintingFitTable { rules: unknown[]; paintings: Record<string, PaintingLook> }
export interface LikenessResources {
  readonly ids: ReadonlySet<string>;
  src(id: string): string;
  portrait(id: string): Portrait | undefined;
}
export interface CompanyPortraitResources {
  said(world: World, ref: string): string | undefined;
  member(member: { id: string; name: string; raceId: string; classId?: string; backgroundId?: string },
    said: { pronoun?: string; likeness?: string }, taken?: Set<string>): Face | undefined;
}
export interface CreaturePortraitResources {
  face(catalog: ItemCatalog, raceId: string): Face | undefined;
  of(catalog: ItemCatalog, raceId: string): Portrait | undefined;
}
export interface SittingResources {
  painted(campaign: Campaign, id: string): boolean;
  of(campaign: Campaign, id: string): string | undefined;
  // Who sits for which painting, worked out for the module as it stands now (between frames, after a take-up), so that
  // the next frame drawn finds it worked out (OR-7614): the same as it would work it out then.
  ready?(campaign: Campaign): void;
}
export interface ItemPlateResources {
  of(world: World, item: string, catalog: ItemCatalog): Portrait | undefined;
  kind(kind: string, catalog: ItemCatalog): Portrait | undefined;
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
  private static noFace(): Face | undefined { return undefined; }
  private static noCreature(): Portrait | undefined { return undefined; }
  private static unpainted(): boolean { return false; }
  private static noSitting(): string | undefined { return undefined; }
  private static noItem(): Portrait | undefined { return undefined; }
  private static noKind(): Portrait | undefined { return undefined; }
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
  static defaults(): PresentationDomain {
    return {
      atlas: '',
      voiceIds: [],
      voice: this.noVoice,
      emblems: { sets: {} },
      paintingFit: { rules: [], paintings: {} },
      likeness: { ids: this.ids, src: this.noSrc, portrait: this.noPortrait },
      companyPortraits: { said: this.noSaid, member: this.noMember },
      creaturePortraits: { face: this.noFace, of: this.noCreature },
      sittings: { painted: this.unpainted, of: this.noSitting },
      itemPlates: { of: this.noItem, kind: this.noKind },
    };
  }
}
const absent = PresentationResources.defaults();
