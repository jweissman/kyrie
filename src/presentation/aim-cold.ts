import type { Operator } from 'kyr-lang';
import { AimAnswer, type Answer } from './aim-answer';
import type { AimCase } from './aim-case';
import { CompanySenses } from './company-senses';
import { PlayerFrame } from './player-frame';
import { Processes } from '../process';
import type { Candidate } from './promotion';
import { RefusalReading } from './refusal-reading';
import { Undertakings } from './undertakings';

// Whom the aim goes to is here and will not deal with the company, and something on the page would bring them round:
// that is its step, gold, with why they will not beside it. Sent with the founder's things to Myriil, who had taken a
// mage's coin in the spring that by noon was a leaf, a mage had read at her counter that what the aim waited on was
// still to be found, her every price drawn shut and why, and was led off to a mill (OR-13665).
export class AimCold {
  static cold(c: AimCase): Answer | undefined {
    const about = Processes.of(c.campaign, Undertakings.followed(c.campaign)!).about;
    const refused = RefusalReading.read(c.campaign).find(r => about.has(r.host) || c.lead.next.includes(r.host));
    const step = refused && this.softens(c, refused.host);
    if (!step) { return undefined; }
    const name = CompanySenses.label(c.campaign, refused.host), who = `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
    const why = refused.reason ?? '', shut = `${who} will not `;
    return AimAnswer.gold(c.acts, step, why.startsWith(shut) ? why : `${shut}serve you yet.${why && ` ${why}`}`);
  }
  // The first row that brings them round, and risks nothing.
  private static softens(c: AimCase, host: string): Candidate | undefined {
    const by = new Set(PlayerFrame.of(c.campaign).rows.filter(r => this.eases(r.action, host)).map(r => r.choice.id));
    return c.open.find(x => !!x.command && by.has(x.command) && !x.barred && !AimAnswer.risky(x));
  }
  // Whether an act ends their refusal, or settles what it came of (roles.kyr's brought_round), read from what it does.
  private static eases({ success }: Operator, host: string): boolean {
    return success.some(s => (s.kind === 'retract' && s.call.name === 'refusesService'
      || s.kind === 'assert' && s.call.name === 'sweetened') && s.call.args[0] === host);
  }
}
