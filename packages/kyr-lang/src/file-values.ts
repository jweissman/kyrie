import type { Declared, FileSource } from './module-source';
import { TextHash } from './text-hash';

// What was declared beside a file as values, by the JSON kept of it (ModuleSource.filed): what a parse is kept by is
// that JSON's hash, and the values themselves are read of it only where they are asked for. A country's files are read
// by the composer for their places and then by their own module's loading, which finds each parse kept: the eight
// megabytes declared beside them had been read twice, and written out again to be hashed three times (OR-7850).
export class FileValues implements FileSource {
  private source?: FileSource;
  private hash?: string;
  constructor(private readonly json: string) {}
  get file(): string { return this.read.file; }
  get declared(): Declared[] { return this.read.declared; }
  private get read(): FileSource { return this.source ??= JSON.parse(this.json) as FileSource; }
  // The hash of what is declared, as it is written (KeptParses.declared says the same of the values read); none where
  // nothing is.
  get key(): string { return this.hash ??= this.hashed(); }
  private hashed(): string {
    const at = this.json.indexOf('"declared":'), said = this.json.slice(at < 0 ? 0 : at + '"declared":'.length, -1);
    return said === '[]' ? '' : TextHash.of(said);
  }
  // What is declared, read for one who makes a module of it and keeps it: its own, never what another was given.
  taken(): Declared[] { return (JSON.parse(this.json) as FileSource).declared; }
  // How long its JSON is, for what is kept by it.
  get size(): number { return this.json.length; }
}
