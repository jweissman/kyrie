import { Tiny } from './tiny';

export interface Met { calling?: string; ancestry?: string; outdoors?: boolean; keeper?: boolean; friend?: boolean;
  night?: boolean; season?: number; seed?: string }

// One small pleasure of the library (data/situations; dealt about a country by src/world/region-pastimes.ts, OR-11379),
// alone in the smallest world it can be met in: the place it is at (an inn's room, or somewhere outdoors), a road to
// go off along and come back by, Nell Rook, who keeps the place, and, where it takes one, Tam Reed, who goes with a
// company of one. It is met as the page tells it: `page` what is there to see and hear, `rows` the ways into it, `does`
// one of them and what comes of it.
export class Pastime {
  static readonly horizon = ['bonds', 'belongings', 'inhabitants', 'care', 'probing', 'needs'];
  private constructor(readonly tiny: Tiny) {}
  static async met(brick: string, o: Met = {}): Promise<Pastime> {
    const binds = [...o.keeper ? ['keeper bound to nell.'] : [], ...o.friend ? ['friend bound to tam.'] : []].join(' ');
    return this.written([`Stage pastime "a small pleasure" of ${brick} at spot when at(party, spot) and `
      + `${o.night ? '' : 'not '}dark() { ${binds} }`], o);
  }
  // Written in Kyr at the place `spot`: a brick staged there, or a generator's own lines.
  static async written(kyr: string[], o: Met = {}): Promise<Pastime> {
    const tiny = await Tiny.start([`Place spot "the spot" is room at 1, 0 ${o.outdoors ? 'outdoors' : 'indoors'}.`,
      'Place road "the road" is room at 0, 0 outdoors.',
      'Passage road_way "the road" is path between spot and road taking 5 minutes.',
      'Person nell "Nell Rook" at spot { Role "the innkeeper". Peaceable. Pronouns she. Ancestry human. }',
      ...o.friend ? ['Person tam "Tam Reed" at spot { Role "a carter". Peaceable. Pronouns he. Ancestry human. }',
        'Initially Assert travelsWith(tam, party).'] : [],
      'Company party "You" of 1 at spot. Initially Set quantity(party, gold) to 5.', ...kyr].join('\n'), {
      horizon: this.horizon, seed: o.seed ?? 'pastime',
      ...o.season ? { calendar: { year: 1312, month: o.season * 3 - 1, day: 5 } } : {},
      party: [{ name: 'Wenna', raceId: o.ancestry ?? 'human', classId: o.calling ?? 'warrior' }] });
    if (o.night) { await tiny.play('Wait until dark'); }
    return new Pastime(tiny);
  }
  private static plain(text: string): string { return text.replace(/[‘’]/g, "'"); }
  get page(): string { return Pastime.plain(this.tiny.journey.seen()); }
  get rows(): string[] {
    return this.tiny.journey.choices().filter(c => c.command.startsWith('tpastime__')).map(c => Pastime.plain(c.label));
  }
  async does(...steps: string[]): Promise<string> {
    await this.tiny.play(...steps); return Pastime.plain(this.tiny.journey.latest);
  }
  // Off along the road and back again, the same day.
  async back(): Promise<string> { await this.does('To the road', 'To the spot'); return this.page; }
  // Off along the road for a night, and back in the morning.
  async tomorrow(): Promise<string> {
    await this.does('To the road', '?Wait until dark', 'Wait until first light', 'To the spot'); return this.page;
  }
  // What it left the company with, done: the coin they came with (five), no aim taken up, and nothing to do again.
  static readonly forItself = { gold: 5, aims: 0, rows: [] };
  get left(): { gold: number; aims: number; rows: string[] } {
    return { gold: this.tiny.journey.measure('quantity', 'party', 'gold'), aims: this.tiny.gold.length, rows: this.rows };
  }
}
