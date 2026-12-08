// A Map that notes where it was made and counts its gets as hits and misses (scripts/performance/memo-weights.ts);
// and the WeakMaps made meanwhile, noted by the same ledger.
export interface Made { at: string; weak: boolean; ref: WeakRef<object>; hits: number; misses: number }
export class CountedMap<K, V> extends Map<K, V> {
  static readonly made: Made[] = [];
  static readonly Plain = globalThis.Map;
  static readonly PlainWeak = globalThis.WeakMap;
  readonly made: Made;
  constructor(entries?: Iterable<readonly [K, V]> | null) {
    super(entries ?? undefined);
    this.made = { at: CountedMap.where(), weak: false, ref: new WeakRef(this), hits: 0, misses: 0 };
    CountedMap.made.push(this.made);
  }
  override get(key: K): V | undefined {
    const v = super.get(key);
    if (this.made) { if (v === undefined) { this.made.misses++; } else { this.made.hits++; } }
    return v;
  }
  // The engine's own line that made a map, as its stack says (a static field's is its class's line).
  static where(): string {
    const lines = (new Error().stack ?? '').split('\n').slice(3);
    const own = lines.find(l => !/memo-weights|counted-map/.test(l) && /\/(src|web|packages|data)\//.test(l))
      ?? lines[0] ?? '';
    return own.replace(/^\s*at\s+/, '').replace(/^.*?\(?(\/[^)]*)\)?$/, '$1').replace(process.cwd() + '/', '');
  }
  // A WeakMap made, noted (the handler of the WeakMap constructor's proxy: see install).
  static construct(target: WeakMapConstructor, args: unknown[]): object {
    const made = Reflect.construct(target, args) as object;
    CountedMap.made.push({ at: CountedMap.where(), weak: true, ref: new WeakRef(made), hits: 0, misses: 0 });
    return made;
  }
  // Every Map and WeakMap made from now on counted, until restored.
  static install(): void {
    const weak = new Proxy(CountedMap.PlainWeak, CountedMap as unknown as ProxyHandler<WeakMapConstructor>);
    Object.assign(globalThis, { Map: CountedMap, WeakMap: weak });
  }
  static restore(): void { Object.assign(globalThis, { Map: CountedMap.Plain, WeakMap: CountedMap.PlainWeak }); }
}
