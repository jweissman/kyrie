// A copy of plain data (a parse, a module compiled: objects, arrays and values, nothing else), the copy structuredClone
// makes: what is one object in two places is one in the copy, and what was frozen is not. Three to four times as quick,
// in V8 and in JavaScriptCore: a world drawn in the page had spent a tenth of its time in structuredClone, copying
// 900,000 objects of its texts' parses (OR-10800).
export class PlainCopy {
  static of<T>(value: T): T {
    return typeof value === 'object' && value !== null ? this.copied(value, new Map()) as T : value;
  }
  private static copied(from: object, made: Map<object, object>): object {
    return made.get(from) ?? (Array.isArray(from) ? this.list(from as unknown[], made) : this.record(from, made));
  }
  private static list(from: unknown[], made: Map<object, object>): unknown[] {
    const out = new Array<unknown>(from.length);
    made.set(from, out);
    for (let i = 0; i < from.length; i++) { out[i] = this.part(from[i], made); }
    return out;
  }
  private static record(from: object, made: Map<object, object>): object {
    const out: Record<string, unknown> = {};
    made.set(from, out);
    for (const key in from) { out[key] = this.part((from as Record<string, unknown>)[key], made); }
    return out;
  }
  private static part(value: unknown, made: Map<object, object>): unknown {
    return typeof value === 'object' && value !== null ? this.copied(value, made) : value;
  }
}
