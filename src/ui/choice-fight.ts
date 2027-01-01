import type { Operator } from 'kyr-lang';
import { DangerSense, type Danger } from '../presentation/danger-sense';
import { ForecastCause } from '../presentation/forecast-cause';
import { ChoiceList } from '../presentation/choice-list';
import { Words } from '../presentation/words';
import { LedFight } from '../presentation/led-fight';
import type { Act } from '../presentation/screen-types';
import { type Failing, Provocation } from '../process';
import type { Odds } from '../rules/checks';

export type Reckoned = NonNullable<Act['reckoned']>;
// The fight a choice begins, as the company reckons it (DangerSense, by the reckon it is given): one its success sets
// on the company (a challenge taken up), and what it draws out of the next room, reckoned by what is heard there and
// said without naming what has not been seen (OR-2092: a lone mage of four hit points had drawn the forecourt's dead
// out of the robbers' camp unwarned, and died to them). And one only its failure sets on the company (words to a band
// that talks), said so, where that fight could end a life (OR-2091: the robbers' captain's parley, at an even chance,
// had killed a thief at one blow when it failed).
export class ChoiceFight {
  // The company's own doubles, in a glass (Resolve reflection): nobody of the world's, so that no band's row reckoned
  // them, and the one fight of its evening with no red on its row was four on four (returner-v3-3, P165; OR-12265).
  // Played out, a company against itself is always one it could lose (one, two and four of them were played), and is
  // said so with no fight played for its row.
  static readonly doubles: Reckoned = { danger: 'grave', mortal: true, never: true,
    text: 'They are as strong as you are, and you may well lose. The glass takes the wounds: nobody is hurt by it.' };
  // The fight its success begins (foe) or its failure (failing), as Provocation reads them from the act.
  // And the band a way goes into that falls on whoever comes in, heard from here (arrival: Provocation.arrival): said
  // as heard, as what is drawn out is (OR-2662), however the fight would go. Said only where it could be lost, the way
  // down to a revenant that one alone was warned of had nothing on it for three, and it fell on them
  // (impatient-presser-v3-8, P104; OR-12811). One the company should win is marked as heard there (heard), no fight
  // the aim keeps from: marked as one, the adit's old wolves had turned talirawe's gold round at its mouth.
  static of(action: Operator, at: { foe?: string; failing?: Failing; arrival?: string; signed?: boolean },
    reckon: (group: string, assault?: boolean) => Reckoned | undefined,
    could?: (group: string, coming?: boolean) => boolean): Reckoned | undefined {
    const { foe, failing, arrival } = at, drawn = Provocation.draws.has(action.schema ?? action.id);
    const begun = foe ? reckon(foe) : undefined;
    // Whose fight it is goes with it, so that another band's in the same room is not read as this one's odds changed
    // for no cause (what is drawn out of the camp, once those nearest are down: OR-11681).
    if (foe && begun) { return { ...begun, band: foe, ...drawn ? { text: ChoiceFight.hear(begun) } : {} }; }
    // As it falls on the company coming in, on the moment it gives (DangerSense.assault, OR-8981).
    const met = arrival ? reckon(arrival, true) : undefined;
    if (arrival && met) {
      return { ...met, band: arrival, text: ChoiceFight.hear(met, at.signed),
        ...ChoiceFight.asks(met) || LedFight.kept(met, false) ? {} : { heard: true as const } };
    }
    // A failure that comes to a fight is the band falling on the company, reckoned as it would (assault): the row's
    // attack is the other question, the page's "A fight:" (OR-10211).
    // Nothing is said of one that no reckoning of asks of the company, and that is asked first, by fewer fights
    // (could: DangerSense.asks): a man on the road, a hard fight that nobody would fall in, had been played out
    // whole both ways, 384 fights, for a row with no word of him on it (OR-13133).
    const after = failing && (!could || could(failing.band, true) || could(failing.band))
      && ChoiceFight.fallen(failing.band, reckon);
    if (!after || !ChoiceFight.asks(after)) { return undefined; }
    // Said as the other fight it is, beside the attack's: theirs, begun by them on the company (impatient-presser-v3-3,
    // P92: "Should be won" on the attack and "A hard fight … you could fall" on the word, read as one fight reckoned
    // twice). Its band's word after the failure, never before it (Marks.fight), and in one sentence with it, which had
    // been two, its chances a third time in their short words (OR-14109).
    return { ...after, band: failing.band, failed: true,
      text: `${ChoiceFight.falls}${failing.now ? '' : ', unless you go at once'}: ${after.fallen ?? after.text}` };
  }
  // The same in the row's few words, whatever fight it would be (OR-14109): what a failure brings, and how hard a one
  // it is, as a foe's own row says it. Of one that could not be lost it asks how the fight here would go (reckon), and
  // for its row alone, as its band's own row does.
  static brings({ band, now }: Failing, reckoned: Reckoned | undefined,
    reckon?: (group: string, assault?: boolean) => Reckoned | undefined): string {
    const danger = (reckoned?.failed ? reckoned : reckon?.(band))?.danger;
    const hard = danger && (danger === 'hard' ? 'a hard one' : ChoiceList.chances[danger]);
    return [now ? Words.fought : 'fail, and you go or fight', hard].filter(Boolean).join(': ');
  }
  // A band that falls on the company first is no kinder a fight than the same one struck at: where the two readings lie
  // either side of a line, the worse is said of both (goblins "more than you can take" on the attack, and "could be
  // lost" on the word that would set them on it).
  private static fallen(band: string, reckon: (group: string, assault?: boolean) => Reckoned | undefined):
    Reckoned | undefined {
    const on = reckon(band, true), struck = on && reckon(band), order = ForecastCause.order;
    return struck && order.indexOf(struck.danger) > order.indexOf(on.danger) ? struck : on;
  }
  // A band known to be where a way goes: named where it was seen there, else said as heard (WayPast). By the one
  // question of going in, as the heard band's is (arrival), so that it changes only with the world, and says why.
  static past({ band, who }: { band: string; who?: string }, reckon: (group: string, assault?: boolean) => Reckoned
    | undefined): Reckoned | undefined {
    const met = reckon(band, true);
    return met && { ...met, band, text: who ? `${who} in there. ${met.text}` : ChoiceFight.hear(met) };
  }
  // The same of the place a way goes to, where anybody is known there. heard: what is heard there, said as it is, but
  // one seen there is named: Captain Rook, met in the yard, had been "what is in there" again once he was heard.
  static known(to: string | undefined, { past, reckon }: { past?: (place: string) => { band: string; who?: string }
    | undefined; reckon?: (group: string, assault?: boolean) => Reckoned | undefined }, heard?: Reckoned):
    Reckoned | undefined {
    const met = to && reckon && (!heard || heard.band) ? past?.(to) : undefined;
    const named = met && reckon && (!heard || (heard.band === met.band && met.who)) ? this.past(met, reckon)
      : undefined;
    return named ? { ...heard, ...named } : heard;
  }
  // Whether the row is a risk, as an attack is, and so never the danger's lead (Affordances.gentle): a fight it begins,
  // and words whose failure could end a life unless the page says they are likely or sure to come off (odds: the
  // check's, as its row says them, ChoiceWording.of, never read back from the row's words, OR-9547: talking a band
  // round "· likely" is led, at "· an even chance" it is not).
  private static readonly falls = 'Fail, and they fall on you first';
  static risky(r: Reckoned, odds?: Odds): boolean { return !r.failed || this.toss(odds); }
  // Whether words come off less often than likely. Where their failure is a fight, however it would go, they are the
  // player's to choose, and never led before the blow (Affordances.threat).
  static toss(odds?: Odds): boolean { return odds !== 'sure' && odds !== 'likely'; }
  // Where it could be lost, or fell the one who plays (as Marks.asks has it): any other is the words' own risk.
  private static asks(r: Reckoned): boolean { return r.danger === 'grave' || r.danger === 'deadly' || !!r.mortal; }
  // As heard, or by its sign where it lies in wait and makes no sound, with why it changed (ForecastCause).
  private static hear(r: Reckoned, signed = false): string {
    const by = r.apt ? ChoiceFight.apt : ChoiceFight.doubtful(r) ? ChoiceFight.doubt : ChoiceFight.heard[r.danger];
    const said = (signed ? by.replace('By the sound of it', 'By the look of it') : by)
      + (r.long && !DangerSense.grave.has(r.danger) ? ChoiceFight.long : '');
    return r.cause ? ForecastCause.told(said, r.cause) : said;
  }
  // One the page it opens will say is long says so first, naming nobody (OR-13502); not one
  // they would lose, of which that is enough.
  static readonly long = ' It would be long: your weapons would barely bite.';
  // A hard fight the company would win less than three times in four: never said to be likely won, heard as met
  // (OR-10431; DangerSense's judge, by the odds its words claim).
  private static doubtful(r: Reckoned): boolean { return r.danger === 'hard' && (r.odds?.[0] ?? 1) < DangerSense.likely; }
  // One that the one who plays may well fall in, as the same fight met is said (ReckonedWords).
  static readonly apt = 'By the sound of it, you could beat what is in there, but you may well fall.';
  static readonly doubt = 'By the sound of it, you could beat what is in there, but it could go against you.';
  static readonly heard: Record<Danger, string> = {
    deadly: 'By the sound of it, what is in there is more than you can take.',
    grave: 'By the sound of it, you may well lose to what is in there.',
    hard: 'By the sound of it, you would likely beat what is in there, but you could fall.',
    fair: 'By the sound of it, you should beat what is in there.',
    slight: 'By the sound of it, what is in there is no match for you.' };
}
