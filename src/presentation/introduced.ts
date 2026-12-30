import type { Screen, TargetRow } from './screen-types';
import type { Glance } from './glance-types';
import type { Exchange, ExchangeLine } from './narrator';
import { Typography } from './typography';

interface Told { exchange?: Exchange; glanced?: { unsaid?: string[] } }

// A danger the glance has just named is not named again by what it does as the company comes: "The rats under the
// corn-store are here, each a brown rat of the barns … / The rats under the corn-store stand their ground and watch
// you." (cold play 5, CL-37's 19). The glance's line introduces it; what follows of it in the telling of the arrival
// is said of it as "They" or "It". Someone of a people keeps their name (their pronoun is theirs to say).
export class Introduced {
  // Nor said to be here and nothing else, where the telling under it opens with them: "The robbers' captain is here."
  // had stood over "The robbers' captain stands and watches you". What stops the company (halts) names them, and is
  // told in its place, before what lies about them, and not again under it (said). Whatever else could be fought there
  // is said to be there after it (besides), unless its own warning is told under it.
  static warned<G extends Pick<Glance, 'life'>>(glance: G, leaf: Told & { moved?: boolean },
    screen: Pick<Screen, 'people'>): G {
    const life = glance.life, row = life?.bare && leaf.moved && leaf.glanced
      ? screen.people.find(p => p.id === life.subject) : undefined;
    const warns = (leaf.exchange?.lines ?? []).filter(l => l.halts);
    const warning = row && warns.find(l => l.text.startsWith(this.label(row)));
    if (!warning) { return glance; }
    const besides = (life!.besides ?? []).filter(({ subject }) => {
      const other = screen.people.find(p => p.id === subject);
      return !other || !warns.some(l => l.text.startsWith(this.label(other)));
    });
    return { ...glance, life: { ...life, text: [warning.text, ...besides.map(b => b.text)].join(' '), besides } };
  }
  private static label(row: TargetRow): string {
    const name = row.name.split(', ')[0]!;
    return Typography.curl(`${name.charAt(0).toUpperCase()}${name.slice(1)} `);
  }
  // What the glance leaves unsaid (a warning's wait the page holds) stays as it is, to be left out by its words.
  static said<T extends Told>(all: T, glance: Pick<Glance, 'life'>, screen: Pick<Screen, 'people'>): T {
    const life = glance.life, leaf = this.unsaid(all, l => !!l.halts
      && [l.text, ...life?.besides?.map(b => b.text) ?? []].join(' ') === life?.text);
    const row = life?.danger ? screen.people.find(p => p.id === life.subject) : undefined;
    if (!life || !row || !leaf.exchange) { return leaf; }
    return this.unsaid(row.kind === 'person' ? leaf : this.they(leaf, life, row), l => this.coming(l, row.id));
  }
  // One of a level's wanderers come to where the company comes: it is here, and the glance says so, so that its coming
  // goes unsaid ("The dead of the mound are here … Something is coming along the passage toward you: the dead of the
  // mound." had stood on one page, and only one of them could be so). By the rule that brought it (DeepSites), never
  // by its words.
  static coming(line: Pick<ExchangeLine, 'source'>, who: string): boolean { return line.source === `rule:${who}_wanders`; }
  private static unsaid<T extends Told>(leaf: T, by: (line: ExchangeLine) => boolean): T {
    const lines = (leaf.exchange?.lines ?? []).filter(by).map(l => l.text);
    return lines.length && leaf.glanced ? { ...leaf, glanced: { ...leaf.glanced,
      unsaid: [...new Set([...leaf.glanced.unsaid ?? [], ...lines])] } } : leaf;
  }
  private static they<T extends Told>(leaf: T, life: NonNullable<Glance['life']>, row: TargetRow): T {
    const label = this.label(row);
    if (!life.text.startsWith(label)) { return leaf; }
    const they = row.many ? 'They ' : 'It ', unsaid = new Set(leaf.glanced?.unsaid ?? []);
    const lines = leaf.exchange!.lines.map(l => l.kind === 'event' && l.text.startsWith(label) && !unsaid.has(l.text)
      ? { ...l, text: `${they}${l.text.slice(label.length)}` } : l);
    return { ...leaf, exchange: { ...leaf.exchange, lines } };
  }
}
