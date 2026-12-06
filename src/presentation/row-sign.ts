// The two signs a row may bear beside its words (the owner's playtest of 6 December, R2: "a clear way to heal and
// to rest for the night wherever it makes sense, with small icons on those rows: a cross for healing, a moon for
// hostels, caves and covered places"): a render hint the engine sets on the act's row, every client drawing it alike
// (the page and the Spectrum a glyph, the terminal a character). Neutral ink, never an Atlas colour: the row's thin
// mark is still the Atlas's alone. It supersedes "no icon beside an act" (15 November) for these two kinds only.
export type Sign = 'heal' | 'rest';
export class RowSign {
  // A night's sleep or a rest, under a roof or in the open: an inn's bed, a room kept, a covered rest, a camp.
  static readonly rests: ReadonlySet<string> = new Set(['rest', 'rest_unfed', 'take_lodging', 'take_lodging_guest',
    'sleep_own_room', 'camp']);
  // A healer's care, a restoring, wounds bound.
  static readonly heals: ReadonlySet<string> = new Set(['take_healing', 'take_restoration', 'bind_wounds']);
  // The spells of care that mend (field_spell's technique), not a ward or a cleansing.
  static readonly mending = /cure|heal|restor|revivif|raise|regenerat|spare_the_dying/;
  // What is used up and heals, by its kind (the catalog's potions, salves and herbs of healing: consumables.json).
  static readonly dose = /heal|cure|restor|salve|balm|poultice|bandage|first_aid|kingsfoil|comfrey|goodberry/;
  static of(command?: string): Sign | undefined {
    const m = command ? /^(\w+)\(([^)]*)\)$/.exec(command) : null;
    if (!m) { return undefined; }
    const [, act, list] = m, args = list!.split(',');
    if (this.rests.has(act!)) { return 'rest'; }
    if (this.heals.has(act!)) { return 'heal'; }
    if (act === 'field_spell') { return this.mending.test(args[2] ?? '') ? 'heal' : undefined; }
    if (act === 'use_item') { return this.dose.test(args[2] ?? '') ? 'heal' : undefined; }
    return undefined;
  }
  static field(command?: string): { sign?: Sign } {
    const sign = this.of(command);
    return sign ? { sign } : {};
  }
  // A row as a question draws it, signed by its command where it bears no sign yet (one of the four is made of the
  // glance's offer, not of the menu's choice).
  static on<T extends { command?: string; sign?: Sign }>(row: T): T {
    const sign = row.sign ?? this.of(row.command);
    return sign && !row.sign ? { ...row, sign } : row;
  }
}
