import type { Screen, TargetRow } from './screen-types';
import type { Glance } from './glance-types';
import type { Exchange, ExchangeLine } from './narrator';
import { Typography } from './typography';

// A danger the glance has just named is not named again by what it does as the company comes: "The rats under the
// corn-store are here, each a brown rat of the barns … / The rats under the corn-store stand their ground and watch
// you." (cold play 5, CL-37's 19). The glance's line introduces it; what follows of it in the telling of the arrival
// is said of it as "They" or "It". Someone of a people keeps their name (their pronoun is theirs to say).
export class Introduced {
  // What the glance leaves unsaid (a warning's wait the page holds) stays as it is, to be left out by its words.
  static said<T extends { exchange?: Exchange; glanced?: { unsaid?: string[] } }>(leaf: T, glance: Glance,
    screen: Pick<Screen, 'people'>): T {
    const life = glance.life, row = life?.danger ? screen.people.find(p => p.id === life.subject) : undefined;
    if (!life || !row || !leaf.exchange) { return leaf; }
    return this.come(row.kind === 'person' ? leaf : this.they(leaf, life, row), row);
  }
  // One of a level's wanderers come to where the company comes: it is here, and the glance says so, so that its coming
  // goes unsaid ("The dead of the mound are here … Something is coming along the passage toward you: the dead of the
  // mound." had stood on one page, and only one of them could be so). By the rule that brought it (DeepSites), never
  // by its words.
  private static come<T extends { exchange?: Exchange; glanced?: { unsaid?: string[] } }>(leaf: T, row: TargetRow): T {
    const came = (leaf.exchange?.lines ?? []).filter(l => this.coming(l, row.id)).map(l => l.text);
    return came.length && leaf.glanced ? { ...leaf, glanced: { ...leaf.glanced,
      unsaid: [...new Set([...leaf.glanced.unsaid ?? [], ...came])] } } : leaf;
  }
  static coming(line: Pick<ExchangeLine, 'source'>, who: string): boolean { return line.source === `rule:${who}_wanders`; }
  // Whether a line tells this already, whoever it is of named in it or put as "They" (why a journey stopped, over the
  // warning that stopped it: "The beetles stand their ground and watch you" stood twice on one page, OR-11699).
  static tells(line: string, said: string): boolean {
    const of = Typography.curl(line), rest = /^(?:They|It) ([^.!?]+)/.exec(of)?.[1], why = Typography.curl(said);
    return of.includes(why) || (!!rest && why.endsWith(` ${rest}`));
  }
  private static they<T extends { exchange?: Exchange; glanced?: { unsaid?: string[] } }>(leaf: T,
    life: NonNullable<Glance['life']>, row: TargetRow): T {
    const name = row.name.split(', ')[0]!, label = Typography.curl(`${name.charAt(0).toUpperCase()}${name.slice(1)} `);
    if (!life.text.startsWith(label)) { return leaf; }
    const they = row.many ? 'They ' : 'It ', unsaid = new Set(leaf.glanced?.unsaid ?? []);
    const lines = leaf.exchange!.lines.map(l => l.kind === 'event' && l.text.startsWith(label) && !unsaid.has(l.text)
      ? { ...l, text: `${they}${l.text.slice(label.length)}` } : l);
    return { ...leaf, exchange: { ...leaf.exchange, lines } };
  }
}
