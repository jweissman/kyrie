import type { Rule } from '../presentation/grouping-types';

// A card of the arcana set in a tier of its bearer's book, taken out of it, or its lesson kept (data/rules/arcana.kyr;
// doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)): the character's own page, one flat row each,
// under the bearer.
export class ArcanaRows {
  static readonly rules: Record<string, Rule> = {
    slot_card: { slot: 'member', param: 'bearer', path: ['Set {card} in {tier}'] },
    unslot_card: { slot: 'member', param: 'bearer', path: ['Take {card} out of {tier}'] },
    learn_card: { slot: 'member', param: 'bearer', path: ['Take to heart what {card} has taught'] },
  };
}
