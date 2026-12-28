import portraits from '../../data/paintings/pcs.json';
import folk from '../../data/generation/scenes/folk.json';
import { CompanySitters, type Joining } from './company-sitters';
import { Likeness } from './likeness';
import { Sitters } from './sitters';
import type { World } from 'kyr-lang';
import type { Face } from '../ports/presentation-resources';
export type { Face } from '../ports/presentation-resources';

export type Presentation = 'man' | 'woman';
// How a portrait presents its sitter, as looked at: a man, a woman, or neither (a lizard in armour says nothing of it).
export type Shown = Presentation | 'neither';
// One portrait of a player character, as recorded by looking at it (data/paintings/pcs.json): what it shows, not
// what its sheet was labelled.
export interface PcPortrait { id: string; class: string; ancestry: string; presentation: Shown; usable: boolean;
  file: string; medium: string; source: string; crop: number[]; at: number[]; notes?: string }
// Whom a portrait is wanted for: their calling, people and background, how they present where anything says, and a
// key that is theirs alone.
export interface Sitting { classId?: string; raceId?: string; backgroundId?: string; presentation?: Presentation;
  key: string }
// The portrait as the page shows it is the installed presentation port's Face. The selector stays setting-owned.

// The portrait of a member of the company: one of the owner's sitters (CompanySitters, DR-487), for a people any of
// them shows. For every other people, and for someone met who is not of the folk the old masters painted (see
// Sittings), one of the paintings of player characters (data/paintings/pcs.json), of their calling, their people and
// their presentation; one of no calling painted as the aristocrat or the commoner their background makes them. Where
// a people has several of one calling and presentation (humans, elves and dwarves: the owner's sheets of 29 November),
// the one that is theirs is drawn by who they are, so that the same person has the same portrait in every save and
// every session. Where nothing painted fits (a gnome, an ancestry unsaid) there is none, and the page shows the first
// letter of their name or their people's emblem instead.
export class CompanyPortraits {
  static readonly all = (portraits as { portraits: PcPortrait[] }).portraits;
  static readonly usable = this.all.filter(p => p.usable);
  // The peoples painted.
  static readonly peoples = new Set(this.usable.map(p => p.ancestry));
  // Those with a beast's head, as looked at: whose portraits show somebody as neither a man nor a woman. No human
  // child's painting is one of theirs (Sittings.fit).
  static readonly beasts = new Set(this.usable.filter(p => p.presentation === 'neither').map(p => p.ancestry));
  // Backgrounds of birth or the court, painted as the aristocrat when there is no calling to paint.
  static readonly courtly = new Set(['aristocrat', 'noble', 'royalty', 'courtier']);
  // The general types, painted for those of no calling and never for a calling's own.
  static readonly general = new Set(['aristocrat', 'commoner']);
  // A calling no sheet paints, painted as the one nearest it: a mystic, taught over years of stillness in a hermitage,
  // as the monk.
  static readonly near: Record<string, string> = { mystic: 'monk' };
  // A given name the country's folk give only to men or only to women (data/generation/scenes/folk.json).
  static readonly names = this.given();
  // The portraits by their id.
  private static readonly byId = new Map(this.all.map(p => [p.id, p]));
  // A portrait given someone the world paints in one (a likeness of this kind: see Sittings) is named so.
  static readonly prefix = 'pcs/';
  // A member of the company as the game holds them, with what the world says of them: their pronouns (on the entity
  // that stands for them) and the likeness chosen for them at creation or met in, where either is said. Drawn by their
  // name, as creation draws the life it makes (CreationPortrait), so that the face chosen is the face that sets out.
  // taken: the faces given the company so far, not given again where the paintings have another (a hired sword had worn
  // the player's own face: Mission 20's second round); the face given is added to it.
  static member(m: { id: string; name: string; raceId: string; classId?: string; backgroundId?: string },
    said: { pronoun?: string; likeness?: string }, taken = new Set<string>()): Face | undefined {
    // A child met as a child stays so once they come along: in the painting they were met in, never a grown sitter's.
    if (said.likeness && Likeness.sitter(said.likeness)?.years) { return undefined; }
    if (CompanySitters.peoples.has(m.raceId)) { return this.sitter(m, said, taken); }
    // One met in one of these portraits keeps it once they have joined (Gesk, a lizardfolk met at Gatesend).
    const met = this.named(said.likeness);
    if (met) { taken.add(met.id); return this.face(met); }
    const presentation = this.presentation({ ...said, name: m.name });
    const face = this.of({ ...m.classId ? { classId: m.classId } : {}, raceId: m.raceId,
      ...m.backgroundId ? { backgroundId: m.backgroundId } : {}, ...presentation ? { presentation } : {},
      key: m.name || m.id }, taken);
    // Only that face for them, and given already: their own likeness instead, where they have one (the soldier hired).
    if (face && taken.has(face.id) && said.likeness) { return undefined; }
    if (face) { taken.add(face.id); }
    return face;
  }
  // As the sitter they were met as or chose to be, else as the best of those who fit them and nobody of the company is
  // (DR-487): by the same name and calling at the making as on the road.
  private static sitter(m: { id: string; name: string; raceId: string; classId?: string; backgroundId?: string },
    said: { pronoun?: string; likeness?: string }, taken: Set<string>): Face | undefined {
    const id = said.likeness && Sitters.is(said.likeness) ? said.likeness
      : CompanySitters.of(this.joining(m, said), taken);
    if (!id) { return undefined; }
    taken.add(id);
    return this.sat(id);
  }
  private static joining(m: { id: string; name: string; raceId: string; classId?: string; backgroundId?: string },
    said: { pronoun?: string; likeness?: string }): Joining {
    const sex = this.presentation({ ...said, name: m.name });
    return { name: m.name, raceId: m.raceId, ...m.classId ? { classId: m.classId } : {},
      ...m.backgroundId ? { backgroundId: m.backgroundId } : {}, ...sex ? { sex } : {}, key: m.name || m.id };
  }
  // The sitters a life could be given instead of its own (OR-12619), its own first; none of a people nobody has sat
  // for.
  static faces(m: { id: string; name: string; raceId: string; classId?: string; backgroundId?: string },
    said: { pronoun?: string }): string[] {
    return CompanySitters.peoples.has(m.raceId) ? CompanySitters.ofCalling(this.joining(m, said)) : [];
  }
  // A sitter as a face.
  static sat(id: string): Face {
    const { src, large, focus, across } = Likeness.portrait(id);
    return { id, src: large, medium: src, figure: `paintings/figure/${id}.webp`, at: [across / 100, focus / 100] };
  }
  // One of a people who came at a foe's call, nobody the world holds and no one of a company: never a sitter's.
  static stranger(m: { id: string; raceId: string; classId?: string }, taken: ReadonlySet<string>): Face | undefined {
    const face = this.of({ ...m.classId ? { classId: m.classId } : {}, raceId: m.raceId, key: m.id }, taken);
    return face && !taken.has(face.id) ? face : undefined;
  }
  // The portrait for whom it is wanted: of their calling (or station) and people; of how they present, else (where
  // their people has none of their calling so) of neither, else of the other (a people painted only as women lends its
  // women's portraits to its men); among those, one not taken if any is, else (fresh: none) one taken already.
  static of(who: Sitting, taken: ReadonlySet<string> = new Set(), fresh = false): Face | undefined {
    const chosen = this.chosen(who, taken, fresh);
    return chosen && this.face(chosen);
  }
  static chosen(who: Sitting, taken: ReadonlySet<string> = new Set(), fresh = false): PcPortrait | undefined {
    const kind = this.kind(who), ancestry = who.raceId;
    if (!kind || !ancestry) { return undefined; }
    const theirs = this.usable.filter(p => p.class === kind && p.ancestry === ancestry);
    const fit = this.order(who).map(as => theirs.filter(p => p.presentation === as)).find(f => f.length) ?? [];
    const left = fit.filter(p => !taken.has(p.id));
    return this.draw(left.length || fresh ? left : fit, who.key);
  }
  // How they are looked for, in turn: as they present (unsaid, drawn from who they are), as neither, as the other.
  static order(who: Pick<Sitting, 'presentation' | 'key'>): Shown[] {
    const as = who.presentation ?? (this.hash(who.key) % 2 ? 'woman' : 'man');
    return [as, 'neither', as === 'man' ? 'woman' : 'man'];
  }
  // The one of several that is theirs: the one whose id, with their key, hashes highest. A portrait painted later
  // takes someone's place only where it hashes higher still; every other keeps the one they had.
  static draw<T extends { id: string }>(fit: readonly T[], key: string): T | undefined {
    let best: T | undefined, score = -1;
    for (const p of fit) {
      const h = this.hash(`${key}:${p.id}`);
      if (h > score) { score = h; best = p; }
    }
    return best;
  }
  static face(p: PcPortrait): Face {
    return { id: p.id, src: p.file, medium: p.medium, at: [p.at[0]!, p.at[1]!] };
  }
  // A portrait by the name a sitting gives it (pcs/<id>), where it is one of these.
  static named(id?: string): PcPortrait | undefined {
    return id?.startsWith(this.prefix) ? this.byId.get(id.slice(this.prefix.length)) : undefined;
  }
  // What they are painted as: their calling (or the nearest painted), where the paintings have it; with none, or a
  // commoner's, the aristocrat if they were born or bred to the court and the commoner if not.
  // Whether their own people's sheets paint their calling at all, in any presentation (where none does, someone met is
  // painted by the old masters by their work instead: Sittings).
  static covers(who: Pick<Sitting, 'classId' | 'backgroundId' | 'raceId'>): boolean {
    const kind = this.kind(who);
    return !!kind && this.usable.some(p => p.class === kind && p.ancestry === who.raceId);
  }
  static kind(who: Pick<Sitting, 'classId' | 'backgroundId'>): string | undefined {
    const resolved = CompanySitters.called(who), calling = this.near[resolved] ?? resolved;
    if (calling !== 'commoner' && calling !== 'noble') {
      return !this.general.has(calling) && this.usable.some(p => p.class === calling) ? calling : undefined;
    }
    // A noble (born to a house, no calling) is painted as the court's.
    return calling === 'noble' || this.courtly.has(who.backgroundId ?? '') ? 'aristocrat' : 'commoner';
  }
  // The words a member of the company is spoken of in, as the world says them: those of the group they are. One who
  // joined is the group they joined as (a recruit's own "he"); the one who came alone is the company, as creation
  // chose (see CompanyChoices.pronounce). None where the world says none, as for the three of an authored company.
  static said(world: World, ref: string): string | undefined {
    if (!world.relates('pronouns')) { return undefined; }
    const joined = world.relates('joinedAs') ? world.one('joinedAs', ref) : undefined;
    const group = joined ?? (world.relates('memberOf') ? world.one('memberOf', ref) : undefined);
    return world.one('pronouns', ref) ?? (group ? world.one('pronouns', group) : undefined);
  }
  // Of those words, the one a fight speaks of them by: he, she or they (Barks).
  static spoken({ world }: { world: World }, ref: string): string | undefined {
    return /pron_(he|she|they)$/.exec(this.said(world, ref) ?? '')?.[1];
  }
  // How someone presents, from what the world says of them: their pronouns; else the sitter of a likeness chosen for
  // them at creation; else a given name only men or only women are given. Nothing said, nothing assumed.
  static presentation(said: { pronoun?: string; likeness?: string; name?: string }): Presentation | undefined {
    const pronoun = /pron_(he|she)$/.exec(said.pronoun ?? '')?.[1];
    if (pronoun) { return pronoun === 'he' ? 'man' : 'woman'; }
    const sitter = said.likeness ? Likeness.sitter(said.likeness)?.sex : undefined;
    return sitter ?? this.names.get((said.name ?? '').split(' ')[0]!);
  }
  private static given(): Map<string, Presentation> {
    const lists = Object.values((folk as unknown as { given: Record<string, Record<string, string[]>> }).given);
    const seen = new Map<string, Set<Presentation>>();
    for (const list of lists) {
      for (const [pronoun, as] of [['he', 'man'], ['she', 'woman']] as const) {
        for (const name of list[pronoun] ?? []) { seen.set(name, (seen.get(name) ?? new Set()).add(as)); }
      }
    }
    return new Map([...seen].filter(([, as]) => as.size === 1).map(([name, as]) => [name, [...as][0]!]));
  }
  private static hash(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 16777619); }
    // Stirred once more, so that the lowest bit says something of the whole name (alone it is the parity of the
    // letters: "Member 3|party_3" and every other such key drew alike).
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
    return h >>> 0;
  }
}
