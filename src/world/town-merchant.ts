import text from '../../data/generation/town/settlement.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import type { Settlement } from './region-writer';

// A town's merchant got to know, and asked along (the owner's play, 30 November: "I'd love to travel with this little
// merchant by my side. I'd fight for her"): where home was, where next and the trade, each a short answer and
// kept by the world; all three heard, asked along at the counter's cover, and willing then (the merchant_ groups of
// data/generation/town/settlement.kyrt). Drawn for each town by its own key, one answer of each. hire: whether the
// merchant may go (not the reference game's, whose counter its loop is fitted out at).
export class TownMerchant {
  private static readonly all = KyrTemplates.parse(text);
  static readonly template = { ...this.all, sections: this.all.sections.filter(s => s.group.startsWith('merchant_')) };
  static lines(s: Settlement, hire: boolean): string[] {
    const values: Record<string, string> = { t: s.id, town: s.name, ...hire ? { hire: 'yes' } : {} };
    return KyrTemplates.declared(KyrTemplates.choose(this.template, `${s.id}:merchant`, values)
      .flatMap(x => x.lines), values, 'town merchant');
  }
}
