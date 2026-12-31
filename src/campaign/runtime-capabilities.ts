import type { Signature } from 'kyr-lang';
export class RuntimeCapabilities {
  static readonly signatures: Signature[] = [
    ...[
      { name: 'purchase', types: ['item', 'itemkind', 'member', 'group', 'group'] },
      { name: 'purchase_lot', types: ['itemkind', 'lot', 'group', 'group'] },
      { name: 'acquire', types: ['item', 'itemkind', 'member'] },
      { name: 'gather_pile', types: ['group', 'member', 'place'] },
      { name: 'bless', types: ['shrine', 'faith', 'member'] },
      { name: 'equip', types: ['item', 'member'] },
      { name: 'unequip', types: ['item', 'member'] },
      { name: 'consume', types: ['item', 'member', 'member'] },
      { name: 'expose', types: ['entity', 'member'] },
      { name: 'train', types: ['ability', 'member'] },
      { name: 'transfer_item', types: ['item', 'member', 'member'] },
      { name: 'drop', types: ['item', 'member'] },
      { name: 'douse', types: ['member'] },
      { name: 'realize', types: ['item', 'member', 'group'] },
      // How hard: a difficulty, or a place whose watch is to be beaten (Checks.watch: going through unseen, OR-2095).
      { name: 'check', types: ['group|member', 'capability', 'difficulty|place'] },
    ].map(s => ({ ...s, exclusive: false })),
    { name: 'combat', types: ['group'], exclusive: false },
    { name: 'reflection', types: ['group'], exclusive: false },
    // A band fought by rehearsal's terms where it stands (the yard's straw man): the company's copies take the blows.
    { name: 'exercise', types: ['group'], exclusive: false },
    { name: 'enlist', types: ['group', 'group'], exclusive: false },
    { name: 'inter', types: ['member'], exclusive: false },
    // A member's ability on one of the company, a hostile spell at a band outside a fight (CF-03: FieldUse.cast), or
    // a spell that carries the company to a place (GT-02: FieldUse.shift).
    // Pay for a spell whose outcome is entirely in the action's success changes.
    { name: 'rite', types: ['ability', 'member', 'group'], exclusive: false },
    { name: 'convey', types: ['ability', 'member', 'place'], exclusive: false },
    { name: 'petition', types: ['ability', 'member'], exclusive: false },
    { name: 'invoke', types: ['ability', 'member', 'member|group|place'], exclusive: false },
    { name: 'recover', types: ['group'], exclusive: false },
    { name: 'raise', types: ['member'], exclusive: false },
    { name: 'restore', types: ['member'], exclusive: false },
    { name: 'rough', types: ['group'], exclusive: false },
    // An hour's care of whoever is hurt, by one of them or by somebody else (roles.kyr's see_to_hurts, OR-11095).
    { name: 'tend', types: ['group'], exclusive: false },
    { name: 'rummage', types: ['group'], exclusive: false },
    { name: 'reward', types: ['ability', 'member'], exclusive: false },
    { name: 'prepare', types: ['member', 'circle', 'ability', 'ability'], exclusive: false },
    { name: 'improve', types: ['member', 'quality'], exclusive: false },
    { name: 'endow', types: ['member', 'quality', 'degree'], exclusive: false },
    { name: 'learn', types: ['member', 'ability'], exclusive: false },
    { name: 'teach', types: ['member', 'ability'], exclusive: false },
    { name: 'feat', types: ['member', 'feat'], exclusive: false },
    // A perk taken with a level's choice of one (Advancement.perk, OR-6093).
    { name: 'perk', types: ['member', 'perk'], exclusive: false },
    // A perk given for a deed, no level's choice spent (Advancement.bestow; a companion's paragon quest, OR-7452).
    { name: 'bestow', types: ['member', 'perk'], exclusive: false },
    { name: 'school', types: ['member', 'capability'], exclusive: false },
    // A skill taught by someone, no development spent (Advancement.tutor).
    { name: 'tutor', types: ['member', 'capability'], exclusive: false },
  ];
}
