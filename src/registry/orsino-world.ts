import type { RegistryEntry } from './orsino-extract';

type Raw = Record<string, unknown>;
// One Orsino world entry made ready for generation: its words, its effect in the Kyr effect language (what a hazard
// means), and anything of it Kyr cannot do, said, never silently dropped.
export interface WorldPiece {
  name: string; text: string; effect?: string; omits?: Record<string, string>; source: string;
}
export interface TrapPiece extends WorldPiece {
  mechanism: string; sign: string; dc: { alert: number; disable: number };
}
export interface WorldTables {
  wonders: Record<string, WorldPiece>; traps: Record<string, TrapPiece>;
  // What each shop sells: its kinds of item, and the Kyr items of those kinds it stocks, with their prices.
  shops: Record<string, { name: string; text: string; sells: string[]; source: string; stock: [string, number][] }>;
  riddles: Record<string, { question: string; answer: string; kind: string; level: string; source: string }[]>;
  // The answers a riddle is offered among, by kind of answer: the right one is one of them.
  riddleAnswers: Record<string, string[]>;
  dungeon: DungeonTables;
}
// Orsino's dungeon design (roomSequences, roomOverlays, specialRooms, trap difficulties): how a run of rooms is paced,
// what each kind of room is likely to hold, and the set pieces. Its treasure tiers are authored tables now
// (data/generation/tables/treasure.json).
export interface DungeonTables {
  sequences: Record<string, string[][]>;
  overlays: Record<string, { encounter: number; puzzle: number; trap: number; treasure: number; wonder: number;
    challenging?: boolean }>;
  specials: Record<string, { npcs: string[]; treasure: string[]; text: string; source: string }>;
  trapDc: Record<string, { alert: number; disable: number }>;
}

// Orsino's wonders, traps, shops and riddles (settings/fantasy/tables.json) as tables a generated region draws from
// (data/generation/scenes/orsino-world.json): each wonder a thing that does what Orsino says it does, in Kyr's own
// effect language; each trap a mechanism on a way, with the save to escape it at the difficulty Orsino gives.
export class OrsinoWorld {
  static readonly mechanical = /acid|blade|dart|rock|pit|spike|gas|cloud|jet|vine|electrified|flame_burst|net|boulder/;
  static readonly worked = /plate|tripwire|switch/;
  constructor(private readonly entries: RegistryEntry[], private readonly known: { statuses: Set<string>;
    abilities: Set<string>; damage: Set<string>; items: Set<string>;
    // Those of the conditions that take their holder's turns.
    holds?: Set<string>;
    // Kyr's items, with the Orsino entry each translates and its worth: what a shop can stock; and the outfit anyone
    // setting out needs, in the order a chandler shelves it (data/generation/tables/trade.json).
    catalog?: Record<string, { source?: { orsino?: string }; value?: number; unsupported?: object }>;
    outfit?: string[] }) {}
  generate(): WorldTables {
    return { wonders: this.wonders(), traps: this.traps(), shops: this.shops(), riddles: this.riddles(),
      riddleAnswers: this.riddleAnswers(), dungeon: this.dungeon() };
  }
  private family(name: string): RegistryEntry[] { return this.entries.filter(e => e.family === name); }
  private wonders(): WorldTables['wonders'] {
    return Object.fromEntries(this.family('wonder').map(e => {
      const d = e.definition as Raw, groups = (d.wonderEffects as Raw[][] | undefined) ?? [];
      const { effect, omits } = this.effects(groups.flat(), 'ally');
      const text = String(d.wonderDescriptions ?? '').replace(/\.$/, '');
      return [e.key, { name: e.key.replace(/_/g, ' '), text, ...effect ? { effect } : {}, ...omits ? { omits } : {},
        source: `wonder:${e.key}` }];
    }));
  }
  private traps(): WorldTables['traps'] {
    const mechanisms = this.family('trapMechanism');
    const medium = this.family('trapDc').find(e => e.key === 'medium')?.definition as Raw | undefined;
    const dc = Number(medium?.alert ?? 14);
    const tier = { alert: dc, disable: Number(medium?.disable ?? 13) };
    // Orsino draws a trap's mechanism at random; here a blade, a dart or a gas is worked by a plate, a wire or a
    // switch, and a spell by a glyph, a rune or a charged thing, each in turn.
    const made = mechanisms.filter(m => OrsinoWorld.worked.test(m.key));
    const cast = mechanisms.filter(m => !OrsinoWorld.worked.test(m.key));
    const counts = { made: 0, cast: 0 };
    return Object.fromEntries(this.family('trap').map(e => {
      const d = e.definition as Raw, groups = (d.trapEffects as Raw[][] | undefined) ?? [];
      const { effect, omits } = this.effects(groups.flat(), 'ally', Number(dc));
      const kind = OrsinoWorld.mechanical.test(e.key) ? 'made' : 'cast', from = kind === 'made' ? made : cast;
      const m = from[counts[kind]++ % from.length]!;
      return [e.key, { name: e.key.replace(/_/g, ' '), text: String(d.trapPunishmentDescriptions ?? ''), mechanism: m.key.replace(/_/g, ' '),
        sign: String(m.definition).replace(/^"|"$/g, ''), dc: tier, ...effect ? { effect } : {}, ...omits ? { omits } : {},
        source: `trap:${e.key}` }];
    }));
  }
  private shops(): WorldTables['shops'] {
    return Object.fromEntries(this.family('shop').map(e => {
      const d = e.definition as Raw, sells = (d.itemTypes as string[] | undefined) ?? [];
      return [e.key, { name: String(d.type ?? e.key), text: String(d.description ?? ''), sells, source: `shop:${e.key}`,
        stock: this.stock(sells, (d.itemRestrictions as Record<string, string[]> | null) ?? {}) }];
    }));
  }
  // The Kyr items a shop may stock: those of its kinds whose Orsino entries meet its restrictions (kind, rarity, type),
  // that Kyr can use, and worth no more than a rich town's shop could keep (OrsinoWorld.dearest): the outfit first, in
  // its order, then the cheapest. Each town's shop draws its own shelves from these by what the town can afford
  // (RegionShops.shelves); the table had been the eight cheapest of each, and so every weapon-shop in every country
  // sold a club, a dart and a sling and never a sword (and a general store, before the outfit led, a bedroll, a bell,
  // dice and firewood and no light, rope or crowbar: M18-06).
  static readonly dearest = 1500;
  private stock(sells: string[], restrictions: Record<string, string[]>): [string, number][] {
    const by = new Map(this.entries.map(e => [e.id, e]));
    return Object.entries(this.known.catalog ?? {}).flatMap(([id, item]) => {
      const source = item.source?.orsino, entry = source ? by.get(source) : undefined;
      if (!entry || !sells.includes(entry.family) || !item.value || item.value > OrsinoWorld.dearest
        || item.unsupported) { return []; }
      const def: Raw = { rarity: 'common', ...(entry.definition as Raw) };
      const fits = Object.entries(restrictions).every(([field, allowed]) => allowed.includes(String(def[field])));
      return fits ? [[id, Math.max(1, Math.round(item.value))] as [string, number]] : [];
    }).sort((a, b) => this.rank(a[0]) - this.rank(b[0]) || a[1] - b[1] || a[0].localeCompare(b[0]));
  }
  // Where a thing comes in the outfit; anything not of it, after the whole outfit.
  private rank(id: string): number {
    const outfit = this.known.outfit ?? [], i = outfit.indexOf(id);
    return i < 0 ? outfit.length : i;
  }
  // An editor's hand on Orsino's riddles, read through: an answer the riddle contradicts, put right (what always was
  // and never will be is yesterday; the cold playtest was asked for "Tomorrow"), and riddles that ask what another
  // already asks, left out, so one world does not ask the same thing twice in other words.
  static readonly corrected: Record<string, string> = { 'I always was, yet never will be.': 'Yesterday' };
  static readonly repeated = new Set(['What can fill a room but takes up no space?',
    'What is so fragile that saying its name breaks it?', 'What can travel around the world while staying in the same spot?',
    'What can you catch but not throw?', 'What has an eye but cannot see?']);
  private riddles(): WorldTables['riddles'] {
    return Object.fromEntries(this.family('riddle').map(e => [e.key, ((e.definition as Raw[]) ?? [])
      .filter(r => /^[\p{L} ,'?.!-]+$/u.test(String(r.question)))
      .map((r, n) => ({ question: String(r.question),
        answer: OrsinoWorld.corrected[String(r.question)] ?? String(r.answer), kind: String(r.answer_type),
        level: e.key, source: `riddle:${e.key}#${n}` }))
      .filter(r => !OrsinoWorld.repeated.has(r.question))]));
  }
  private dungeon(): DungeonTables {
    const overlays = Object.fromEntries(this.family('roomOverlay').map(e => {
      const d = e.definition as Raw;
      return [e.key, { encounter: Number(d._encounterChance ?? 0), puzzle: Number(d._puzzleChance ?? 0),
        trap: Number(d._trapChance ?? 0), treasure: Number(d._treasureChance ?? 0),
        wonder: Number(d._wonderChance ?? 0),
        ...d.challenging ? { challenging: true } : {} }];
    }));
    const specials = Object.fromEntries(this.family('specialRoom').map(e => {
      const d = e.definition as Raw, text = String(d.narrative ?? '').replace(/^=?"?|"?$/g, '');
      return [e.key, { npcs: (d._npc_types as string[] | undefined) ?? [], text, source: `specialRoom:${e.key}`,
        treasure: ((d._treasureItems as string[] | undefined) ?? []).filter(i => this.known.items.has(i)) }];
    }));
    return { sequences: Object.fromEntries(this.family('roomSequence').map(e => [e.key, e.definition as string[][]])),
      overlays, specials,
      trapDc: Object.fromEntries(this.family('trapDc').map(e => [e.key, e.definition as { alert: number; disable: number }])) };
  }
  // Plain words only (a letter, a word): no rotated letters.
  private riddleAnswers(): WorldTables['riddleAnswers'] {
    return Object.fromEntries(this.family('riddleAnswer').map(e => [e.key, [...new Set(((e.definition as string[][])[0] ?? [])
      .filter(a => /^[A-Za-z][A-Za-z ]*$/.test(a)))]]).filter(([, list]) => (list as string[]).length >= 4));
  }
  // Orsino effects (Ability.ts handleSingleEffect) in the Kyr effect language, for a hazard to mean; what Kyr cannot
  // do is said with why.
  private effects(list: Raw[], target: string, dc?: number): { effect?: string; omits?: Record<string, string> } {
    const out: string[] = [], omits: Record<string, string> = {};
    const save = dc ? ` unless dexterity save against (${dc})` : '';
    for (const e of list) {
      const said = this.effect(e, target, save);
      if (said.startsWith('!')) { omits[String(e.type)] = said.slice(1); } else { out.push(said); }
    }
    return { ...out.length ? { effect: out.join(' ') } : {}, ...Object.keys(omits).length ? { omits } : {} };
  }
  private effect(e: Raw, target: string, save: string): string {
    const amount = String(e.amount ?? '1').replace(/^=/, '').trim(), number = /^\d+$/.test(amount) ? amount : `(${amount})`;
    switch (e.type) {
      case 'heal': return `Heal ${number} health to ${target}.`;
      case 'damage': {
        const kind = String(e.kind ?? 'true');
        return this.known.damage.has(kind) ? `Deal ${number} ${kind} damage to ${target}${save}.`
          : `!Damage of kind ${kind} is not a Kyr damage type.`;
      }
      case 'buff': case 'debuff': {
        const status = String(e.status);
        if (!this.known.statuses.has(status)) { return `!The condition ${status} is not one Kyr can apply.`; }
        // What takes someone's turns (a fall, a stun, a sleep) is over in minutes, not in an hour gone about under it:
        // a turn, which is ten minutes of the world's clock (Items.resolve).
        const hours = Math.max(1, Math.round(Number(e.duration ?? 10) / 10));
        const lasts = this.known.holds?.has(status) ? '1 turn' : `${hours} hour${hours === 1 ? '' : 's'}`;
        return `Apply ${status} to ${target} for ${lasts}${e.type === 'debuff' ? save : ''}.`;
      }
      case 'learn': return this.known.abilities.has(String(e.abilityName)) ? `Teach ${String(e.abilityName)} to ${target}.`
        : `!The ability ${String(e.abilityName)} is not one Kyr has.`;
      case 'upgrade': return '!A lasting raise of a quality: Kyr raises qualities only by advancement.';
      case 'grantPassive': return '!A trait granted outside advancement: Kyr has no effect that grants one.';
      case 'planeshift': case 'teleport': return '!Travel to another plane or room: a generated country has no planes, and a wonder has no rooms to send anyone to.';
      default: return `!Orsino effect ${String(e.type)} has no Kyr equivalent.`;
    }
  }
}
