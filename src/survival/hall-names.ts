// What whoever plays is called among the fighters; a foe is its kind and its number, as rat-7 is.
export class HallNames {
  static readonly you = 'you';
  // What a wound that bleeds is called in the rules.
  static readonly wound = 'bleed';
  static number(id: string): number { return Number(id.slice(id.lastIndexOf('-') + 1)); }
}
