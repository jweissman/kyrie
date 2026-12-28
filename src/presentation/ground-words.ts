import type { Scene } from './scene';
import type { Choice } from './choice-list';
import { GroundRules, type GroundsAt } from './ground-rules';
import type { Unjustified } from './glance-types';

// Whether a question's words are no more specific than what the company has met (the Atlas epistemology census, 28
// November: "why can this character formulate this particular inquiry?"). A blue question asked of someone ("Ask …")
// names what it asks after; each word of that, but the words any question is framed in and the name of the one asked,
// is found in what the company has met: what it knows and the aims it holds, the places on its map, whoever and
// whatever is before it, and every line it has been told or shown in this life (the history keeps what it saw). A
// word found nowhere there is something the question knows and the company does not ("Ask about the king-barrow",
// where the company had heard only of the barrow under the beeches). Diagnostic (census and strict modes): it reads
// the whole history, and a production glance does not ask it.
export class GroundWords {
  static readonly frame = new Set(['ask', 'about', 'what', 'whether', 'would', 'come', 'along', 'the', 'and', 'for',
    'with', 'from', 'there', 'here', 'where', 'how', 'who', 'why', 'matter', 'news', 'old', 'folk', 'people', 'place',
    'way', 'know', 'knows', 'they', 'them', 'their', 'she', 'her', 'him', 'his', 'you', 'your', 'say', 'says', 'tell',
    'going', 'been', 'has', 'have', 'into', 'out', 'this', 'that', 'any', 'anything', 'home', 'road', 'join', 'company',
    'hereabouts', 'town', 'work', 'meant', 'thing']);
  static over(at: GroundsAt, scene: Scene): Unjustified[] {
    // Whoever and whatever the scene shows, by name and by what they are (a soldier, a woodwright) too.
    const met = new Set([...this.met(at), ...scene.subjects.flatMap(x => this.words(`${x.name} ${x.note ?? ''}`))
      .map(w => this.stem(w))]), out: Unjustified[] = [];
    for (const sub of scene.subjects) {
      const own = new Set(this.words(sub.name));
      for (const c of GroundWords.all(sub.choices).filter(x => x.teaches && x.command && /^Ask /.test(x.label))) {
        if (!GroundRules.op(at, c.command)?.topic) { continue; }
        const missing = this.words(c.label).filter(w => !this.frame.has(w) && !this.frame.has(w.replace(/s$/, ''))
          && !own.has(w) && !met.has(this.stem(w)));
        if (missing.length) {
          out.push({ id: c.command!, aspect: 'knowledge', label: c.label,
            why: `names ${missing.join(', ')}, which nothing the company has met names` });
        }
      }
    }
    return out;
  }
  static all(choices: readonly Choice[]): Choice[] {
    return choices.flatMap(c => [c, ...this.all(c.children ?? [])]);
  }
  static words(text: string): string[] {
    return text.toLowerCase().split(/[^\p{L}]+/u).filter(w => w.length > 2);
  }
  static stem(w: string): string { return w.replace(/s$/, '').slice(0, 5); }
  // Every word the company has met, by its stem.
  static met(at: GroundsAt): Set<string> {
    const v = GroundRules.view(at), c = at.campaign;
    const texts = [...v.knowledge.map(k => k.text), ...(v.objectives ?? []).map(o => o.text),
      ...v.map.places.map(p => p.name),
      ...v.present.map(p => p.name), ...v.observations.map(o => o.text), ...v.party.map(m => m.name ?? ''),
      ...(at.screen.aims ?? []).map(a => a.text),
      ...c.history.flatMap(e => [e.response ?? '', ...(e.perceptions ?? []).map(p => p.text)])];
    return new Set(texts.flatMap(t => this.words(t)).map(w => this.stem(w)));
  }
}
