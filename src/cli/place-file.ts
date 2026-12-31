import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Tables, Templates } from '../topology/place-inheriting';
import type { PlaceMaking } from '../topology/place-templates';
import type { TraditionTable } from '../topology/place-traditions';

// A file of templates that draw places (OR-13782), as its author writes it: its tables and templates, and how they are
// made. `traditions` is a table of its own, or the path of one from the file, so that many files are built by one.
export interface PlaceFile { tables: Tables; templates: Templates; making: PlaceMaking }
interface Written { tables?: Tables; templates?: Templates; goings?: PlaceMaking['goings']; laid?: boolean;
  traditions?: TraditionTable | string }
export class PlaceFiles {
  static read(path: string): PlaceFile { return this.of(path, readFileSync(path, 'utf8')); }
  static of(path: string, text: string): PlaceFile {
    const { tables = {}, templates = {}, goings, laid, traditions } = JSON.parse(text) as Written;
    return { tables, templates, making: { goings, laid, traditions: typeof traditions === 'string'
      ? JSON.parse(readFileSync(join(dirname(path), traditions), 'utf8')) as TraditionTable : traditions } };
  }
}
