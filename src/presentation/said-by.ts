import type { Campaign, CampaignEvent } from '../campaign/campaign';
import { Typography } from './typography';

type Line = { text: string; kind: string; by?: string };

// Whose words a world's line quotes (OR-7919): an Event `said by` someone tells its quoted speech as their speech, by
// name, and what is around it as the event it is. Morrow's threat through the grate had been narration in every
// client and in the radio script ("NARRATOR. ‘Light down there? Good.’ A man's voice…"). Only a declared speaker
// parts a line: speech is never guessed from the prose.
export class SaidBy {
  // The lines of a command's world's words that have a speaker, by their words, and that speaker's name.
  // And a person's own words in a fight (Warns, Comes, Pleads: "Morrow throws down his axe. 'Enough!'"), theirs.
  // speakers: each Event line heard and who it is said by (RuleWords.by), by their id.
  static of(campaign: Campaign, event: CampaignEvent, speakers: Map<string, string>): Map<string, string> {
    const out = new Map<string, string>();
    for (const [text, by] of speakers) {
      SaidBy.set(out, text, campaign.module.entities.find(e => e.id === by)?.name.split(', ')[0]);
    }
    if (event.combat.length) { for (const [text, who] of this.fighting(campaign)) { SaidBy.set(out, text, who); } }
    return out;
  }
  private static set(out: Map<string, string>, text: string, who?: string): void {
    if (who) { out.set(text, who); out.set(Typography.curl(text), who); }
  }
  // The words a person says in a fight, as their Person declares them, by whom: kept by module.
  private static readonly words = new WeakMap<object, Map<string, string>>();
  private static fighting(campaign: Campaign): Map<string, string> {
    const module = campaign.module, kept = this.words.get(module);
    if (kept) { return kept; }
    const made = new Map<string, string>(), people = new Map(module.entities.map(e => [e.id, e]));
    for (const e of module.entities) {
      const who = /^(.+)_(?:warning|onslaught|plea)(?:_\d+)?$/.exec(e.id)?.[1], person = who && people.get(who);
      if (person && e.type === 'fact' && /['‘]/.test(e.name)) { made.set(e.name, person.name.split(', ')[0]!); }
    }
    this.words.set(module, made);
    return made;
  }
  // A line in its parts: each quotation their speech, each run of words between an event; a line with no declared
  // speaker as it was.
  // What someone says, whether answering or of their own accord (a companion's word on coming somewhere), is speech:
  // a telling or an event that begins with their words, whoever's they are.
  static parted<L extends Line>(line: L, by: Map<string, string>): L[] {
    const who = ['event', 'telling', 'change', 'fight'].includes(line.kind) ? by.get(line.text) : undefined;
    if (!who) {
      return [['telling', 'event'].includes(line.kind) && /^['‘"“]/.test(line.text) ? { ...line, kind: 'speech' } : line];
    }
    const text = Typography.curl(line.text), out: L[] = [];
    const quote = /‘([^’]*(?:’\w[^’]*)*)’/g;
    let at = 0;
    for (const m of text.matchAll(quote)) {
      this.between(out, line, text.slice(at, m.index));
      out.push({ ...line, kind: 'speech', text: `‘${m[1]!.trim()}’`, by: who });
      at = m.index + m[0].length;
    }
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
