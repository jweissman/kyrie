import type { Entity } from 'kyr-lang';
import type { Screen } from './screen-types';
import type { Continuance } from './aim-continuity';
import type { Promoted } from './glance-types';
import { AimBesides } from './aim-besides';
import { Promotion, type Candidate } from './promotion';
import { SiteOutsides } from './site-outsides';

// One alone, the aim's next step into a site and someone standing here who would go along: they are asked first, before
// the way in. The page had led two led lives of sixteen past Hob at the stair and into the barrow under it, out again
// when what was there was beyond one alone, and only then to him (OR-11102). Asked, and not come along, they are no
// step again until something has changed (LedAgain.hold, as for any act), and the way in is the aim's. Never before a
// way already walked: home with word of the stones, one had been led to hire a companion at the stair for the woods
// come through alone an hour before.
export class AimFriend {
  // alone: whether the one who plays goes alone; been: whether they have been to a place; who: someone's name as the
  // company knows it.
  static first<T extends { acts: Promoted[]; continuance?: Continuance }>(screen: Screen, cands: readonly Candidate[],
    led: T, { alone, been, byId, who }: { alone: boolean; been: (place: string) => boolean;
      byId: Map<string, Entity>; who: (id: string) => string }):
    T | { acts: Promoted[]; continuance: Continuance } {
    const next = led.continuance, way = next && 'witness' in next && alone
      ? cands.find(c => c.choice === next.witness)?.exit : undefined;
    const to = way && screen.exits.find(e => e.id === way)?.destination.id;
    const friend = to && !been(to) ? cands.find(c => c.kind === 'talk' && !c.held && !c.barred && c.whys.includes('companion')) : undefined;
    if (!to || !friend) { return led; }
    const site = SiteOutsides.siteOf(byId, to);
    if (!site || site === SiteOutsides.siteOf(byId, screen.place.id)) { return led; }
    const rest = led.acts.filter(a => a.choice !== friend.choice).map(a => AimBesides.plain(a));
    return { acts: Promotion.continued([this.asking(Promotion.gild(friend)), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: friend.choice, need: true,
        said: `You are alone, and ${byId.get(site)?.name ?? site} is next: ask ${who(friend.subject ?? '')} to go with you first.` } };
  }
  // The help led, in the aim's gold; a talk with them, for the asking to come along inside it.
  static asking(a: Promoted): Promoted {
    const ask = a.for ? undefined
      : a.inside?.find(x => x.whys?.includes('companion') || x.aspects.includes('companionship'));
    return { ...a, continues: true, aspects: ['undertaking', ...a.aspects.filter(x => x !== 'undertaking')],
      ...ask ? { for: ask.command } : {} };
  }
}
