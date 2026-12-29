import { ModuleWriter, ObservationText, type Change, type World } from 'kyr-lang';
import type { ActConsequence } from '../record/act-consequence';

// Whoever says they will come with the company for a hire dearer than its purse (25 December: "Twenty coin to cover the
// counter. Then I come," said a trader of a first town, and nothing on any page asked for the coin or had them along).
// An act the purse cannot meet is not offered (Withheld), so what they wait for is told as they say it, once: from then
// on the asking stands in their talk whenever the coin is there. So too with a company that has no room for them (full:
// the world's companyFull), whose asking is offered nowhere either: "For 6 coin I will come," said a woman at the way
// down to a company of four, and their talk was over with no row to pay her by (careful-reader-v3-16, P121).
export class Agreed {
  static of(changes: readonly Change[], company: string, after: World): ActConsequence[] {
    if (!after.module.measures.some(m => m.name === 'hire')) { return []; }
    const have = after.number(ModuleWriter.call('quantity', company, 'gold'));
    const full = after.relates('companyFull') && after.test(ModuleWriter.call('companyFull', company));
    return changes.flatMap(c => {
      const [who, whom] = c.call.args;
      if (c.kind !== 'assert' || c.call.name !== 'willing' || whom !== company) { return []; }
      const hire = after.number(ModuleWriter.call('hire', who!));
      return full || hire > have ? [{ kind: 'agreed' as const, who: who!, name: ObservationText.label(after, who!),
        hire, have, ...full ? { full } : {}, handled: 'told' as const }] : [];
    });
  }
}
