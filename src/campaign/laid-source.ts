import type { BuildingRecord } from 'kyr-lang';
import { LaidRecords, type Laying } from '../topology/laid-records';
import type { BundleSource } from './bundle-source';

// A module's files as its installing reads them (OR-13879): each as it is written, but that a file which only says how
// to lay a building (data/structures/laid) is read as the record of one, laid by the installation's own key, never by
// the order it is installed in. Any other reader of such a file finds a record with no rooms in it.
export class LaidSource implements BundleSource {
  // The building laid, where its module has one.
  record?: BuildingRecord;
  constructor(private readonly base: BundleSource, private readonly key: string) {}
  resolve(relative: string, from?: string): string { return this.base.resolve(relative, from); }
  identity(path: string): string | undefined { return this.base.identity?.(path); }
  async read(path: string): Promise<string> {
    const text = await this.base.read(path);
    if (!LaidSource.is(path)) { return text; }
    this.record = await LaidRecords.of(JSON.parse(text) as Laying, this.key, p => this.base.read(this.base.resolve(p)));
    return JSON.stringify(this.record);
  }
  private static is(path: string): boolean { return path.split('/').at(-2) === 'laid'; }
}
