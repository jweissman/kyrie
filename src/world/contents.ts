import data from '../../data/generation/scenes/contents.json';
import { ContentsDrawn, type Row } from './contents-drawn';
import { Draw } from './land/draw';

// What a thing holds that the map drew for itself (OR-14141, DR-686): a shelf, a crate, a tomb, asked about by the name
// that stays its own and answered in a few plain sentences. Drawn by Deem from data/generation/scenes/contents.json,
// keyed by that name alone, so that the same shelf always holds the same books, in every client and after a reload.
// Nothing of it is kept, and nothing of it is in the world: it is described, no more. It says what is there, and
// promises no find.
export interface Asked {
  // The thing's own name, which its answer is drawn by; and what it is, as the cartographer calls it (FixtureKind).
  name: string; kind: string;
  // The room's name, or its id; what the room is for (RoomUse); how old it is, 0 to 3; and what it is built in
  // (StructureTheme). Any of them may be left out.
  room?: string; use?: string; age?: number; theme?: string;
  // The names of the tombs on its floor, so that no two of them have the same words cut in them.
  tombs?: readonly string[];
}
export interface Book { title: string; note?: string }
// says: whole sentences, in order. books: the spines that can be read, where it holds books.
export interface Held { title: string; says: string[]; books?: Book[] }

type Keeps = 'books' | 'food' | 'plate' | 'work' | 'arms' | 'rite' | 'grave' | 'store';

export class Contents {
  private static readonly ages = ['new', 'worn', 'old', 'ancient'] as const;
  static readonly kinds: ReadonlySet<string> = new Set(['shelf', 'crate', 'tomb']);
  // The most spines read on one shelf; a room of books shows more of them than any other.
  static readonly spines = { books: 4, else: 2 };
  // Nothing for a kind of thing that the world has no answer for yet.
  static of(asked: Asked): Held | undefined {
    if (!this.kinds.has(asked.kind)) { return undefined; }
    const age = this.ages[Math.min(3, Math.max(0, Math.round(asked.age ?? 1)))]!, keeps = this.keeps(asked);
    // What has stood there for an age is told as what is left of it.
    const left = age === 'old' || age === 'ancient' ? `${keeps}_left` : keeps;
    const draw = new ContentsDrawn(asked.name, { age, keeps: left, theme: asked.theme ?? '' });
    const held = asked.kind === 'tomb' ? this.tomb(draw, asked) : asked.kind === 'crate' ? this.crate(draw)
      : keeps === 'books' ? this.books(draw, asked.use === 'books') : this.shelf(draw, age);
    const land = asked.theme && asked.theme in data.tables.lands.groups ? [this.filled(draw.of('land'))] : [];
    return { ...held, says: [...held.says, ...land] };
  }
  private static shelf(draw: ContentsDrawn, age: string): Held {
    const dust = (data.tables.goodsAges.groups as Record<string, string[]>)[age] ?? [];
    return { title: 'A shelf', says: [this.filled(draw.of('shelfOfGoods')), ...dust] };
  }
  private static crate(draw: ContentsDrawn): Held {
    const v = draw.of('crate');
    // Whatever was in one so old is not to be told apart.
    return { title: 'A crate', says: /one dark cake/.test(String(v.wear)) ? [String(v.wear)]
      : [this.filled(v), String(v.wear)] };
  }
  // The words cut in it, and then the figure and the name that go with them. They are dealt among the tombs of its
  // floor, so that none says another's until all the words there are have been said.
  private static tomb(draw: ContentsDrawn, { name, tombs = [] }: Asked): Held {
    const all = Object.entries(data.tables.tombWords.groups as Record<string, string[]>)
      .flatMap(([of, words]) => words.map(cut => ({ of, cut })));
    const dealt = Draw.deal('tombs', all.map(w => w.cut), [...new Set([...tombs, name])]).get(name);
    const { of: figure, cut } = all.find(w => w.cut === dealt)!, v = draw.of('tomb', { figure });
    return { title: 'A tomb', says: [this.filled(v), `Cut in the stone is: ${this.put(cut, v)}`, String(v.wear)] };
  }
  // No title twice on a shelf; a note in some of the books, and never the same number on every shelf.
  private static books(draw: ContentsDrawn, library: boolean): Held {
    const most = library ? this.spines.books : this.spines.else, books = new Map<string, Book>();
    for (let k = 0; k < most * 3 && books.size < most; k++) {
      const v = draw.of('shelfBook'), kept = String(v.title), margins = v.margins as string[];
      const n = Draw.seed(`${this.filled(v, 'title')}:${k}`) % (margins.length + 1);
      if (books.has(kept)) { continue; }
      books.set(kept, { title: this.filled(v, 'title'), ...margins[n] ? { note: this.put(margins[n], v) } : {} });
    }
    return { title: 'A shelf of books', says: [this.filled(draw.of('shelfOfBooks'))], books: [...books.values()] };
  }
  // What a room keeps on its shelves and in its crates: by its name where that says so, else by what it is for.
  private static readonly named: [RegExp, Keeps][] = [[/librar|study|archive|scriptor|book|muniment/, 'books'],
    [/larder|kitchen|pantry|butter|dining|refector|frater|bake|sculler/, 'food'], [/plate|silver/, 'plate'],
    [/armou?r|guard|barrack|watch/, 'arms'], [/chapel|vestry|sacrist|shrine|nave/, 'rite'], [/crypt|tomb|grave|mortuar/, 'grave'],
    [/forge|smith|work|loom|mason/, 'work'], [/store|cellar|barn/, 'store']];
  private static readonly used: Partial<Record<string, Keeps>> = { books: 'books', chapel: 'rite', tomb: 'grave',
    guard: 'arms', work: 'work', store: 'store', cache: 'store', camp: 'store', den: 'store', pool: 'store',
    stair: 'store' };
  private static keeps({ kind, room = '', use = '' }: Asked): Keeps {
    return this.named.find(([word]) => word.test(room.toLowerCase()))?.[1] ?? this.used[use]
      ?? (kind === 'shelf' ? 'books' : 'store');
  }
  private static filled(v: Row, of = 'state'): string { return this.put(String(v[of]), v); }
  // Its names and numbers set in: {PERSON} in capitals, where the words are cut in stone or painted, {Num} with one.
  private static put(text: string, v: Row): string {
    const put = text.replace(/\{([a-z]+)\}/gi, (_, slot: string) => {
      const word = String(v[slot.toLowerCase()]);
      return slot === slot.toUpperCase() ? word.toUpperCase()
        : slot[0] === slot[0]!.toUpperCase() ? word[0]!.toUpperCase() + word.slice(1) : word;
    });
    return put.replace(/(^|[.!?] )(\p{Ll})/gu, (_, before: string, letter: string) => `${before}${letter.toUpperCase()}`);
  }
}
