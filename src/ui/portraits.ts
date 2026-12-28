import { PresentationResources, type Face, type Portrait } from '../ports/presentation-resources';
import type { CampaignView } from '../campaign-view';
import type { TargetRow } from '../presentation/screen-types';
import type { MemberRow } from '../presentation/screen-types';
import { LikenessFrames } from '../presentation/likeness-frame';

// The painting each person is met in, the same wherever they are met, and no one else of their country's (see
// Sittings): small and large, where the face sits, and its credit.
export class Portraits {
  // In a fight, each foe who is someone (a person of the world, painted where they are met) by their own likeness, as
  // the company is by theirs (M19-78: a person fought had been a creature's painting, or none);
  // and each of a band by one of their own (Sittings.band). Keyed by member.
  static foes(campaign: CampaignView): Map<string, Face> {
    const out = new Map<string, Face>(), sittings = PresentationResources.sittings();
    const likeness = PresentationResources.likeness();
    for (const actor of campaign.actors.filter(a => !a.player)) {
      const painting = sittings.painted(campaign, actor.id) ? sittings.of(campaign, actor.id) : undefined;
      const each = painting ? actor.members.map(m => [m, painting] as const)
        : actor.members.length > 1 ? [...sittings.band(campaign, actor.id, actor.called)] : [];
      for (const [member, id] of each) { out.set(member, { id, src: likeness.src(id), medium: likeness.src(id) }); }
    }
    return out;
  }
  // The painting one who joined the company was met in (by the group they joined as, as the place they were met in
  // shows them), for their page and for how their portrait presents: Leif, met as a man with a lute in the taproom, had
  // been a woman bard on his own page, his name saying nothing of him (the owner's fresh session, 7 November).
  // A member's painting, where they have one of their own, and the likeness every client draws them by, held round by
  // its face (LikenessFrames): their painting's, else their calling's portrait's.
  // One of the owner's sitters (Face.figure) is their painting too, whatever else they were met in (DR-487).
  static on(met: Portrait | undefined, face: Face | undefined): Pick<MemberRow, 'portrait' | 'likeness'> {
    const portrait = face?.figure ? PresentationResources.likeness().portrait(face.id) : met;
    const likeness = LikenessFrames.of({ ...portrait ? { portrait } : {}, ...face ? { face } : {} });
    return { ...portrait ? { portrait } : {}, ...likeness ? { likeness } : {} };
  }
  // A member's likeness chosen at creation, and the portrait of their calling: none of the canon's for a setting of
  // its own (OR-9209, as Sittings.painted: Tethys's company had been the old masters' aristocrat).
  static own(campaign: CampaignView, likeness: string | undefined): string | undefined {
    return campaign.canonless ? undefined : likeness;
  }
  static face(campaign: CampaignView, m: Parameters<ReturnType<typeof PresentationResources.companyPortraits>['member']>[0],
    { pronoun, likeness }: { pronoun?: string; likeness?: string }, taken: Set<string>): Face | undefined {
    return campaign.canonless ? undefined : PresentationResources.companyPortraits()
      .member(m, { ...pronoun ? { pronoun } : {}, ...likeness ? { likeness } : {} }, taken);
  }
  static met(campaign: CampaignView, ref: string | undefined): string | undefined {
    const world = campaign.world, joined = ref && world.relates('joinedAs') ? world.one('joinedAs', ref) : undefined;
    const sittings = PresentationResources.sittings();
    return joined && sittings.painted(campaign, joined) ? sittings.of(campaign, joined) : undefined;
  }
  static of(campaign: CampaignView, id: string): TargetRow['portrait'] {
    const sittings = PresentationResources.sittings();
    const painting = sittings.painted(campaign, id) ? sittings.of(campaign, id) : undefined;
    return painting ? PresentationResources.likeness().portrait(painting) : undefined;
  }
  // Someone's painting on their row, or that they would be painted and none left is theirs (TargetRow.faceless).
  // campaign: where they are one person, of the peoples who are painted one by one.
  static shown(portrait: Portrait | undefined, campaign: CampaignView | false | undefined, { id }: { id: string }):
    Pick<TargetRow, 'portrait' | 'faceless'> {
    if (portrait) { return { portrait }; }
    return campaign && PresentationResources.sittings().painted(campaign, id) ? { faceless: true } : {};
  }
  // A member of the company's one face, wherever they are drawn (their page, the roster, a fight, the scene they are
  // in): the likeness they were met in or chosen at creation, else the portrait of their calling (see MemberRow).
  static member(m: Pick<MemberRow, 'portrait' | 'face'>): Face | undefined {
    const p = m.portrait;
    return m.face?.figure ? m.face : p ? { id: p.src, src: p.src, medium: p.src } : m.face;
  }
  // Each member's one face, by their id, for a fight's panels.
  static company(party: readonly MemberRow[]): [string, Face][] {
    return party.flatMap(m => { const face = this.member(m); return face ? [[m.id, face] as [string, Face]] : []; });
  }
  // Whoever has joined, drawn on the scene by the face their member row has, the one their page, the roster and every
  // fight draw them by (member), else their people's emblem as they were met; and which member they are, so that
  // every client finds the one row (OR-1070: Gesk, a lizardfolk who joined at Gatesend, had been a bare glyph on the
  // scene, his people's emblem in the taproom, and the ascetic's painting on his page and in a fight). One who follows
  // and has not joined (one in custody, a child brought home) keeps the face they are met in.
  // emblemed: whether a people has an emblem of its own (Emblems.has).
  static joined(rows: TargetRow[], campaign: CampaignView, party: readonly MemberRow[],
    emblemed: (raceId: string) => boolean): TargetRow[] {
    const read = campaign.readout;
    return rows.map(row => {
      const creature = read.inhabitants[row.id]?.[0] ?? `${row.id}_person`, m = row.companion
        ? party.find(x => x.id === creature) : undefined;
      if (!m) { return row; }
      const raceId = read.creatures.find(c => c.id === creature)?.raceId;
      const face = this.member(m), at = face?.at ?? [0.5, 0.3];
      const portrait = m.portrait ?? (face && { src: face.medium, large: face.src, focus: Math.round(at[1] * 100),
        across: Math.round(at[0] * 100) });
      const rest = { ...row }; delete rest.portrait; delete rest.emblem;
      const emblem = raceId && emblemed(raceId) ? raceId : undefined;
      // One of the company down (no hit points left) is drawn down, never standing beside their own line at nothing
      // (OR-10068: Wenna and the pedlar Thamior, felled in a fight, were drawn as if unhurt).
      return { ...rest, member: m.id, ...portrait ? { portrait } : emblem ? { emblem } : {},
        ...m.hp > 0 || rest.state ? {} : { state: 'down' as const } };
    });
  }
}
