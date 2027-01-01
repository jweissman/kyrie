import { Conditions } from '../ports/conditions';
import { AimAnswer, type Said } from './aim-answer';
import { CompanyLodging } from './company-lodging';
import type { GlancePage } from './glance-page';
import type { Promoted, Turn } from './glance-types';
import { Homeward } from './homeward';
import { Laden } from './laden';
import { Promotion, type Candidate } from './promotion';
import type { Screen } from './screen-types';
import { Served } from './served';

type Member = Screen['party'][number];
type Party = Pick<Screen, 'party' | 'path' | 'place'>;
// Why the company should turn back, whose hurt it is (you: of the one who plays), as it is said, and the row here that
// is next for it, where there is one.
export interface Turning extends Omit<Turn, 'choice'> { you?: boolean; act?: Candidate }

// Where the company is in its outing, and whether it should turn back: one reading, made once a page (GlancePage.
// turning) and asked by whatever leads, says or explains it (OR-13282). It had been worked out in nine places, each by
// its own measure of a hurt and its own search for what mends it.
// - Hurt, below ground and out of doors, is under half their hit points, for the one who plays; a friend's is a reason
//   to turn back at a third or at their last point (an heir led straight back from the healer with Hob at one of
//   twelve went down with him into the hall of the bones, and neither came up: OR-11106; two of vomogisa's three at
//   four of fourteen and four of ten went round five rooms of it, told nothing: OR-13730). At home it is under three
//   quarters, whoever's: nobody sets out again half mended, but for an aim that will not wait (Laden.presses), or
//   whose hour a bed would sleep past (NightAhead). No less than that is one: what is known of a fight ahead
//   is said by its own row.
// - More than they can carry, of what somebody at home would buy, is the other (Laden.home).
// It comes before any way of a site's, or of an aim that goes on into one, and before a journey. Never before what is
// done where the company stands; and before a step into the next place under a town, or out of doors, only as what
// mends them there or a bed next door, no longer way home: from the old drain a warrior was led three rooms up to the
// corn-store's straw and down again, with nothing known against the undercroft and a rest to be had in it (OR-13412).
export class Outing {
  static readonly hurt = 'You are hurt: rest before you go on into what you have not seen.';
  // Whoever needs mending, the one who plays first, for the rows that mend them. Never the dead, whom no bed and no
  // dressing mends: a thief of s22, whole, her friend dead beside her, was led to Nab Pollard's bed by day and by night
  // until the life was over (OR-11696).
  static needing(actor: string | undefined, screen: Party, home = this.home(screen)): Member[] {
    const me = this.me(actor, screen);
    return screen.party.filter(m => (home ? 4 * m.hp < 3 * m.maxHp : 2 * m.hp < m.maxHp)
      && !Conditions.dead(m.conditions)).toSorted((a, b) => Number(b === me) - Number(a === me));
  }
  // Whose hurt turns the company back.
  static who(actor: string | undefined, screen: Party, home = this.home(screen)): Member | undefined {
    const me = this.me(actor, screen);
    return this.needing(actor, screen, home)
      .find(m => m.hp > 0 && (m === me || home || m.hp === 1 || 3 * m.hp <= m.maxHp));
  }
  private static me(actor: string | undefined, { party }: Party): Member | undefined {
    return party.find(m => m.ref === actor) ?? party[0];
  }
  // In a town, on its own ground: not under it, nor in a site about it.
  private static home({ path, place }: Omit<Party, 'party'>): boolean {
    return path.some(p => p.kind === 'settlement') && !path.some(p => p.kind === 'site') && !place.underground;
  }
  static turning({ campaign, screen, rows, s }: Pick<GlancePage, 'campaign' | 'screen' | 'rows' | 's'>):
    Turning | undefined {
    const cands = rows.led.filter(c => !c.held), up = !!s.past && !s.past.led;
    const home = this.home(screen) && !up && !Laden.presses({ campaign });
    const who = this.who(campaign.playerActor, screen, home);
    if (!who) { return Laden.home({ campaign, screen }, cands); }
    const act = Homeward.mend(campaign, screen, cands, { who: who.id, dying: !!s.dying });
    const you = who === this.me(campaign.playerActor, screen);
    const said = you ? this.hurt : this.hurt.replace('You are', `${who.name.split(', ')[0]} is`);
    return { why: 'hurt', who: who.id, ...you ? { you } : {}, ...act ? { act } : {},
      said: act?.kind === 'tend' ? said.replace('rest before', 'see to it before')
        : Homeward.asks.test(act?.for ?? '') ? said.replace(/:.*/, this.asked) : said };
  }
  private static readonly asked = ', and no healer is known: somebody here may know of one.';
  // The record as every client is given it, its row as the page draws it (Served: a bed is taken at its own row).
  static drawn({ why, who, said, act }: Turning, page: GlancePage): Turn {
    return { why, ...who ? { who } : {}, said, ...act ? { choice: Served.of(this.row(act), page).choice } : {} };
  }
  // Hurt, before the aim's step, gold, where that is to go on, or where it has none. sited: whether the aim goes on
  // into a site.
  static first(turn: Turning | undefined, screen: Pick<Screen, 'exits' | 'path' | 'place'>,
    at: { acts: Promoted[]; cands: readonly Candidate[]; sited: () => boolean }): Said | undefined {
    const act = turn?.why === 'hurt' ? turn.act : undefined, gold = at.acts.find(a => a.continues);
    const step = gold && at.cands.find(c => c.choice === gold.choice);
    const into = step?.exit ? screen.exits.find(e => e.id === step.exit) : undefined;
    if (!act || !(into || step?.kind === 'travel' || !gold)) { return undefined; }
    const about = !!into && !screen.path.some(p => p.kind === 'site') && !at.sited();
    const near = !into?.visited && (!this.goes(act) || act.whys.includes('night') || this.home(screen));
    return about && !near && (this.goes(act) || CompanyLodging.mends(act)) ? undefined
      : AimAnswer.before(at.acts, act, turn!.said);
  }
  private static goes(c: Candidate): boolean { return !!c.exit || c.kind === 'travel'; }
  // The act that mends them here, for whoever is held where they stand (WayPast).
  static here(turn: Turning | undefined): Candidate | undefined {
    return turn?.why === 'hurt' && turn.act && !this.goes(turn.act) ? turn.act : undefined;
  }
  // With no aim's step to come before, first and plain, since gold is an aim's alone (OR-10542: at four of fourteen,
  // come up out of the workings, the stair's two ways had led in the order they are listed, and a company that followed
  // the page went straight in again and stopped). What else is to be done here leads as before, and a way back from a
  // danger, out of a site or to a bed is that way already.
  private static readonly homing: readonly Promoted['why'][] = ['retreat', 'out', 'night'];
  static led(turn: Turning | undefined, acts: Promoted[]): Promoted[] {
    const [first] = acts, act = turn?.act;
    // A sale in the town the company stands in has its own place among the four (Laden.led).
    if (!act || !first || !(first.exit || first.choice.startsWith('travel:')) || this.homing.includes(first.why)
      || act.choice === first.choice || act.whys.includes('spoils')) { return acts; }
    const led = acts.find(a => a.choice === act.choice && !this.goes(act)) ?? this.row(act);
    return [led, ...acts.filter(a => a.choice !== act.choice)].slice(0, Promotion.all);
  }
  static row(act: Candidate): Promoted {
    return this.goes(act) ? Promotion.wayOut(act)
      : Promotion.ledFor(act, act.whys.includes('spoils') ? 'spoils' : 'hurt');
  }
}
