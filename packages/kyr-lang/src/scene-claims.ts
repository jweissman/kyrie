import { SceneNames } from './scene-names';
import { SceneValues } from './scene-values';

// What the script's people hold true, said in its front matter (the corpus thread, gap 2 of
// doc/design/worked-example-2026-12-10-fading-hero.md (archived: docs-prune-2026-12-28)): its door to belief.kyr.
// `claims:` each a claim, and who holds
// it and how firmly (`the legend (Garrick Thorne kills wolves; held by the children and the town, firmly)`); `facts:`
// each a fact, and the claim it tells against or bears out (`his hand shakes (Garrick Thorne's sword hand shakes;
// refutes the legend)`, `the pelts (Two wolf pelts hang on his door; bears out the legend)`). Each lowers to
// belief.kyr's own: a claim held (believes, conviction), a fact that refutes or supports it; never a private flag.
export class SceneClaims {
  // How firmly a claim is held, by belief.kyr's degrees: shaken at 1, sure at 2, the firmer at 3.
  static readonly degrees: Record<string, number> = { loosely: 1, shakily: 1, firmly: 2, fervently: 3 };
  static lower(front: Record<string, string>, names: SceneNames, file: string): string[] {
    const out: string[] = [];
    for (const entry of SceneNames.list(front.claims ?? '')) {
      const { id, said, rest } = this.entry(entry, 'claims', file);
      out.push(SceneValues.entity(id, 'claim', said));
      const held = /^held by (.+?)(?:,\s*(\w+))?$/.exec(rest);
      if (rest && !held) { throw new Error(`${file}: claims: ${entry}: who holds it (held by the children, firmly)`); }
      if (!held) { continue; }
      const degree = held[2] ? this.degrees[held[2]] : 2;
      if (degree === undefined) {
        throw new Error(`${file}: claims: ${entry}: ${held[2]}: how firmly, one of ${Object.keys(this.degrees).join(', ')}`);
      }
      for (const words of held[1]!.split(/\s*(?:,|\band\b)\s*/).filter(Boolean)) {
        const who = names.person(words);
        if (!who) { throw new Error(`${file}: claims: ${entry}: ${words}: no one the front matter's cast names`); }
        out.push([SceneValues.initially(SceneValues.assert('believes', who, id)),
          SceneValues.initially(SceneValues.set('conviction', [who, id], degree))].join('\n'));
      }
    }
    for (const entry of SceneNames.list(front.facts ?? '')) {
      const { id, said, rest } = this.entry(entry, 'facts', file);
      out.push(SceneValues.entity(id, 'fact', said));
      for (const part of rest ? rest.split(/\s*,\s*/) : []) {
        const m = /^(refutes|bears out)\s+(.+)$/.exec(part), claim = m && names.belief(m[2]!);
        if (!claim) { throw new Error(`${file}: facts: ${entry}: ${part}: what it refutes or bears out (refutes the legend)`); }
        out.push(SceneValues.initially(SceneValues.assert(m[1] === 'refutes' ? 'refutes' : 'supports', id, claim)));
      }
    }
    // `known:` the facts the company knows from the start, each established (the oubliette's reason for coming,
    // OR-8097:
    // `known: why {reason}`, the opening's slot filled by the life's origin when it is written for it).
    for (const entry of SceneNames.list(front.known ?? '')) {
      const id = this.named(entry);
      out.push([SceneValues.initially(SceneValues.assert('established', id)),
        SceneValues.initially(SceneValues.assert('knows', 'party', id))].join('\n'));
    }
    return out;
  }
  // A fact's name in words, a slot the opening fills kept as it stands (`why {reason}`: why_{reason}).
  private static named(words: string): string {
    return words.split(/(\{\w+\})/).filter(w => w.trim())
      .map(w => /^\{\w+\}$/.test(w) ? w : SceneNames.ident(w)).join('_');
  }
  private static entry(entry: string, key: string, file: string): { id: string; said: string; rest: string } {
    const m = SceneNames.held.exec(entry);
    if (!m) { throw new Error(`${file}: ${key}: ${entry}: the words it is known by, and in parentheses what it says`); }
    return { id: SceneNames.ident(m[1]!), said: m[2]!.trim(), rest: (m[3] ?? '').trim() };
  }
}
