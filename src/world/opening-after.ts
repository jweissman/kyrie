import { KyrTemplates, type KyrTemplate } from './kyr-template';

// What a life's reason tells it once it has come out of a stock opening (data/openings/after.kyrt, one section by the
// origin's id; StockOpenings). Begun under the ground, the life is not yet told its reason: what its origin begins with
// (Initially Assert reasonKnown, and the facts the section teaches) is put off until the section tells it, the first
// time the life stands outside the opening's rooms ({!out}). An origin with no section keeps what it knows from the
// first (a debt, which is in the journal wherever the life begins: OR-9891).
export interface ReasonTold { text: string; lines: string[] }
export class OpeningAfter {
  static readonly file = 'data/openings/after.kyrt';
  // The opening's rooms as the origin's module names them, bound to the region's own.
  static room(id: string): string { return `opening_${id}`; }
  static imports(rooms: readonly string[], own: (room: string) => string): Record<string, [string, string]> {
    return Object.fromEntries(rooms.map(r => [this.room(r), [`region.${own(r)}`, 'place']]));
  }
  static has(after: string, origin: string): boolean {
    return this.template(after).sections.some(x => x.group === origin);
  }
  // The origin's text with its beginning put off, and the lines that tell it.
  static written(after: string, at: { origin: string; rooms: readonly string[]; values: Record<string, string> },
    text: string): ReasonTold {
    const lines = KyrTemplates.met(this.template(after), at.origin, at.values);
    const taught = lines.flatMap(l => [...l.matchAll(/\bteaches (\w+)/g)].map(m => m[1]!));
    const out = at.rooms.map(r => `not at(party, ${this.room(r)})`).join(' and ');
    return { text: this.begun(text, taught),
      lines: [...at.rooms.flatMap(r => KyrTemplates.fill(KyrTemplates.met(this.template(after), 'room', {}),
        { room: this.room(r) })),
        ...KyrTemplates.fill(lines, { ...at.values, ...this.own(text, at.values), out })] };
  }
  // What the origin's own observations say, by their names ({!ownletter}), so that no line of it is written twice; and
  // all but the last sentence of it, and that one ({!ownletterfirst}, {!ownletterlast}).
  private static own(text: string, values: Record<string, string>): Record<string, string> {
    return Object.fromEntries([...text.matchAll(/\bObserve (\w+) at \w+ as \w+ when [^"]*"([^"]+)"/g)].flatMap(m => {
      const key = `own${m[1]!.replaceAll('_', '')}`;
      // As the origin's own line is filled (Origins.declared): a name of Kyr's in it ({inn}) stays one.
      const said = m[2]!.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
      const [, first, last] = /^(.*[.!?]['’]?) (.+)$/.exec(said) ?? [said, said, ''];
      return [[key, said], [`${key}first`, first!], [`${key}last`, last!]];
    }));
  }
  // The text without what the life would begin knowing of its reason: that it is told, and the facts it is taught.
  private static begun(text: string, taught: readonly string[]): string {
    return text.replace(/Initially Assert (?:reasonKnown\(party\)|knows\(party, (\w+)\))\.\s*/g,
      (whole, fact?: string) => !fact || taught.includes(fact) ? '' : whole);
  }
  private static template(after: string): KyrTemplate { return KyrTemplates.parse(after); }
}
