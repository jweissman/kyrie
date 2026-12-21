import type { Campaign, CampaignEvent } from '../campaign/campaign';
import { Typography } from './typography';

type Line = { text: string; kind: string; by?: string; source?: string };

// Combat declarations still mix words and directions. Scripted events carry their own
// lines from the command. An identical cry in a fight must never claim them.
export class SaidBy {
  static of(campaign: Pick<Campaign, 'module'>, event: Pick<CampaignEvent, 'combat'>): Map<string, string> {
    const out = new Map<string, string>();
    if (event.combat.length) { for (const [text, who] of this.fighting(campaign)) { SaidBy.set(out, text, who); } }
    return out;
  }
  private static set(out: Map<string, string>, text: string, who?: string): void {
    if (who) { out.set(text, who); out.set(Typography.curl(text), who); }
  }
  // The words a person says in a fight, as their Person declares them, by whom: kept by module.
  private static readonly words = new WeakMap<object, Map<string, string>>();
  private static fighting(campaign: Pick<Campaign, 'module'>): Map<string, string> {
    const module = campaign.module, kept = this.words.get(module);
    if (kept) { return kept; }
    const made = new Map<string, string>(), people = new Map(module.entities.map(e => [e.id, e]));
    for (const c of module.initial) {
      if (c.kind !== 'assert' || !['warning', 'onslaught', 'plea'].includes(c.call.name)) { continue; }
      const [who, words] = c.call.args, person = people.get(who!), line = people.get(words!);
      if (person && line?.type === 'fact') { made.set(line.name, person.name.split(', ')[0]!); }
    }
    this.words.set(module, made);
    return made;
  }
  // A line in its parts: each quotation their speech, each run of words between an event; a line with no declared
  // speaker as it was.
  static parted<L extends Line>(line: L, by: Map<string, string>): L[] {
    const who = !line.source && ['event', 'change', 'fight'].includes(line.kind) ? by.get(line.text) : undefined;
    if (!who) { return [line]; }
    const text = Typography.curl(line.text), out: L[] = [];
    const quote = /‘([^’]*(?:’\w[^’]*)*)’/g;
    let at = 0;
    for (const m of text.matchAll(quote)) {
      this.between(out, line, text.slice(at, m.index));
      out.push({ ...line, kind: 'speech', text: `‘${m[1]!.trim()}’`, by: who });
      at = m.index + m[0].length;
    }
    if (!at) { return [line]; }
    this.between(out, line, text.slice(at));
    return out.length ? out : [line];
  }
  // What is around the words, kept where it tells more than that they were said ("she says").
  private static between<L extends Line>(out: L[], line: L, words: string): void {
    const t = words.replace(/^[\s,.]+|\s+$/g, '').replace(/^(?:\w+ )?(?:says|said|calls|whispers)\b[^.]*\.?\s*/, '');
    if (t && !/^(?:he|she|they|it) (?:says|said|calls|whispers)\.?$/i.test(t)) {
      out.push({ ...line, text: t.charAt(0).toUpperCase() + t.slice(1) });
    }
  }
}
