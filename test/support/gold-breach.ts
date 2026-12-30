import { Undertakings } from '../../src/presentation/undertakings';
import type { Glance, Promoted } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';
import { AimCare } from '../../src/presentation/aim-care';
import { GoldSaid } from '../../src/presentation/gold-said';
import { Guarded } from '../../src/presentation/guarded';
import { PerkAsked } from '../../src/presentation/perk-asked';
import { Knowing } from '../../src/presentation/knowing';
import { DangerSense } from '../../src/presentation/danger-sense';
import type { Campaign } from '../../src/campaign/campaign';
import { AimAside } from '../../src/presentation/aim-aside';
import { type Objective, EntityIndex, ModuleWriter } from 'kyr-lang';
import { Keepers, Processes } from '../../src/process';

// The gold's contract read at one turn, apart from GoldRounds (which begins whole lives), so that a fragment's spec on
// a declared horizon reads it at every move (the hole's knot, OR-7913).
export class GoldBreach {
  // The gold's contract at a turn (OR-8752; the owner's reframe of 19 December): with an aim followed, exactly one of
  // a witnessed gold step (step, gilded: its row drawn, and the one gold), a grave but led step (led: its row drawn,
  // and no gold), or a stated frontier (said); with none followed, none, but where one of the company is down, whose
  // care is gold aim or none (AimContinuity.unaimed, the lead's ruling of 2 December), or an aim is held, whose light
  // in the dark is (AimKindle, OR-8551). What breaks it, else nothing. And the trust it carries (the impatient
  // presser's third cold run, families 2 and 5; OR-8094): the gold is never on a row whose own words say it risks the
  // one who goes (fatal), never a journey on past one who warns the company off where it stands (barred), and a
  // frontier is drawn, never a stop without a word (unsaid).
  static of(c: Campaign, g: Glance, screen: Screen): string | undefined {
    const k = g.continuance, followed = Undertakings.followed(c), gold = g.acts.filter(a => a.continues);
    const drawn = k && 'witness' in k && g.acts.some(a => a.choice === k.witness);
    const owed = Undertakings.held(c).length > 0 || AimCare.down(c, screen).length > 0;
    const named = followed ? new Set(Processes.of(c, followed).about) : new Set<string>();
    const trust = this.fatal(c, gold, screen) ?? this.barred(c, gold, { screen, named }) ?? this.unsaid(g)
      ?? this.greyed(g, gold);
    if (trust) { return trust; }
    if (!followed) { return k && !owed ? `no aim followed nor held, yet ${k.kind}` : undefined; }
    if (!k) { return `${followed.id} followed, and no step, lead nor frontier`; }
    if (k.kind === 'frontier') { return k.said?.trim() ? this.blank(c, k.said, followed) : 'a frontier that says nothing'; }
    if (!drawn) { return `${k.kind} by ${k.witness}, which is not drawn`; }
    if (k.kind === 'led') { return gold.length ? `led by ${k.witness}, yet ${gold.length} gold` : undefined; }
    return gold.length === 1 && gold[0]!.choice === k.witness ? undefined
      : `${k.kind} by ${k.witness}, gold ${gold.map(a => a.choice).join(', ') || 'none'}`;
  }
  // "What it waits on is still to be found" is true only where nothing the company knows bears on the aim (OR-10378):
  // never of one that names a place, or waits on the company to have been to one, whose own reason is the frontier's.
  private static blank(c: Campaign, said: string, followed: Objective): string | undefined {
    if (said !== AimAside.unfound) { return undefined; }
    const byId = EntityIndex.of(c.module.entities).byId;
    const at = [...Processes.of(c, followed).about, ...Undertakings.waits(c).reached]
      .find(id => ['room', 'site', 'level', 'settlement'].includes(byId.get(id)?.space?.kind ?? ''));
    return at && `${followed.id} names ${at}, and the page says only that what it waits on is still to be found`;
  }
  // The gold led in by a way, and the place it came to denies the aim (OR-10378: gold to the store from the green, and
  // in the store nothing for it; gold out to the green, and there no map to go on by): what stands there stood when it
  // was led. before: the turn before, its gold a way or a journey; now: what the page says where the company came.
  static denied(c: Campaign, before: { gold?: string; aim?: string; at: string }, g: Glance): string | undefined {
    const k = g.continuance, aim = Undertakings.followed(c)?.id, at = Knowing.here(c);
    if (!before.gold || k?.kind !== 'frontier' || aim !== before.aim || at === before.at) { return undefined; }
    const denies = [AimAside.unfound, AimAside.idled].includes(k.said) || k.said.startsWith(AimAside.unmapped);
    return denies ? `gold on ${before.gold} from ${before.at}, and at ${at} the page denies it: ${k.said}` : undefined;
  }
  // The way the gold leads by now, as denied reads it at the next turn.
  static led(c: Campaign, g: Glance): { gold?: string; aim?: string; at: string } {
    const gold = g.acts.find(a => a.continues && /^(go\(|enter\(|travel:)/.test(a.command ?? '')), aim = Undertakings.followed(c)?.id;
    return { at: Knowing.here(c) ?? '', ...gold ? { gold: gold.label } : {}, ...aim ? { aim } : {} };
  }
  // The marks the gold never carries: a trap risked, what cannot be undone, a way with no coming back to what is
  // beyond the company (Guarded.hostile); and a fight asked again before it is taken (it could be lost, or could fell
  // the one who plays: Marks.asks). A drop looked down first, nothing below it that could, is the aim's way on, and
  // its row says what it is (the gold goes on to where the aim is: World › One thread of gold to the help goes down
  // one).
  static readonly grave: ReadonlySet<string> = new Set(['trap', 'grave']);
  private static fatal(c: Campaign, gold: Promoted[], screen: Screen): string | undefined {
    const ends = (a: Promoted) => screen.exits.some(e => e.id === a.exit && Guarded.hostile(c, e.destination.id));
    const bad = gold.find(a => a.marks.some(m => this.grave.has(m.kind) || (m.kind === 'fight' && m.ask)
      || (m.kind === 'one-way' && ends(a))));
    return bad && `gold on ${bad.label}, which says: ${bad.marks.map(m => m.said).join(' ')}`;
  }
  // Warned off where it stands, the gold answers the warning (done toward them, a way within the place's hex): never a
  // journey set out on as though no one stood there (AimStandoff, Engaged.rows). Nor a way into a room held by a band
  // the company reckons it could lose to (grave or deadly: Guarded, AimAside.guarded; the page leads into none, and
  // says what stands), but where the aim followed names that room or that band: its confrontation, met there (Morrow's
  // yard, where words may answer him), is the aim's own.
  private static barred(c: Campaign, gold: Promoted[], at: { screen: Screen; named: Set<string> }): string | undefined {
    const { screen, named } = at;
    const on = screen.warned && gold.find(a => a.command?.startsWith('travel:'));
    if (on) { return `gold on ${on.label}, a journey past ${screen.warned!.by}, who warns the company off`; }
    const into = gold.flatMap(a => {
      const to = /^(go|enter)\(/.test(a.command ?? '') ? screen.exits.find(e => e.id === a.exit)?.destination.id : undefined;
      // Known to be there: the room been to, or the band heard from its door (the row's heard mark). A room never
      // entered, nothing heard, is not one the page can lead round (Guarded.keeper reads the room been to):
      // Cloudtower's ring-room, its wyvern grave since the reckoning plays plain blows too (OR-10310), first gone into.
      const known = !!to && (a.marks.some(m => m.kind === 'heard')
        || c.world.test(ModuleWriter.call('been', c.playerActor ?? 'party', to)));
      const band = known && !named.has(to) && Keepers.bands(c, to).find(g => !Knowing.tolerates(c, g) && !named.has(g)
        && DangerSense.grave.has(DangerSense.there(c, g)?.danger ?? 'slight'));
      return band ? [`gold on ${a.label}, into ${Guarded.named(c, band)}, a fight beyond the company`] : [];
    });
    return into[0];
  }
  // Nor gold on a row drawn grey, as done with or as going where there is nothing new (OR-12533).
  private static greyed(g: Glance, gold: Promoted[]): string | undefined {
    const spent = new Set(g.spent), idle = new Set(g.idle);
    const grey = gold.find(a => spent.has(a.choice) || idle.has(/^(?:exit|travel):([^/]+)/.exec(a.choice)?.[1] ?? ''));
    return grey && `gold on ${grey.label}, which the page draws grey`;
  }
  private static unsaid(g: Glance): string | undefined {
    const k = g.continuance;
    // Nor a way the page names as the aim's, at a risk, with no row to take it by (OR-12370).
    // Among those led with, and among the first four of the offer as well, where the way out had taken its place
    // (OR-12531); but where the four ask a perk, whose page it is until one is taken.
    const risks = (a: Promoted) => [true, false].some(goes => Guarded.risky(a.label, goes) === (k?.was ?? k?.said))
      && (!g.offer || PerkAsked.asking(g.offer.primary) || g.offer.primary.some(o => o.choice === a.choice));
    if (k?.said?.startsWith(Guarded.on) && !g.acts.some(risks)) {
      return `a way at a risk with no row: ${k.said}`;
    }
    return k?.kind === 'frontier' && GoldSaid.stops(k) && !g.need?.includes(k.said)
      ? `a frontier the page does not draw: ${k.said}` : undefined;
  }
}
