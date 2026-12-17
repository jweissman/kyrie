import { ParseCache } from './parse-cache';

// What is kept of a script by its file (a scene's read, a folder's lowering) is kept by the file's path within the
// store's root, not its absolute path (OR-9560): two worktrees of one commit had written 758 of an ultrafast run's 843
// keys apart, so that a worktree's seeded store was read by none, 22 s against 3.5 s warm. What is handed back names
// the reader's own files, never the writer's: each path the kept value names is put back as the reader gave it.
export class KeptFiles {
  // The file as a key names it: within the store's root where it lies there, as given otherwise.
  static within(file: string): string {
    const root = ParseCache.store?.root;
    return root && file.startsWith(`${root}/`) ? file.slice(root.length + 1) : file;
  }
  // The value kept, each string in it that is one of the files written (a key of `files`) the reader's (its value);
  // a copy, as every reader of a kept value is given its own.
  static rebased<T>(value: T, files: ReadonlyMap<string, string>): T {
    return [...files].some(([was, is]) => was !== is) ? this.walk(value, files) as T : value;
  }
  private static walk(v: unknown, files: ReadonlyMap<string, string>): unknown {
    if (typeof v === 'string') { return files.get(v) ?? v; }
    if (Array.isArray(v)) { return v.map(x => this.walk(x, files)); }
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, this.walk(x, files)]));
    }
    return v;
  }
}
