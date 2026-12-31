// What a module's declarations alone say, worked out once by the part's name and for as long as the module is held:
// never in the caches' registry, which would hold the module by its key (OR-10140). It stands beneath the processes
// (ProcessMemo) and the hexes alike.
export class ModuleMemo {
  private static readonly modules = new WeakMap<object, Map<string, unknown>>();
  static of<T>(module: object, part: string, read: () => T): T {
    const kept = this.modules.get(module) ?? this.modules.set(module, new Map()).get(module)!;
    if (!kept.has(part)) { kept.set(part, read()); }
    return kept.get(part) as T;
  }
  // What was read, if it has been.
  static had<T>(module: object, part: string): T | undefined {
    return this.modules.get(module)?.get(part) as T | undefined;
  }
}
