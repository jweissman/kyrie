import type { CallingsDomain } from '../ports/callings';
import type { InstalledDomain } from '../ports/installed';
import type { CharacterClass } from '../rules/catalog-schema';

// A campaign's own callings over an installation's (OwnInstallation): its own by their ids, else the installation's.
export class LaidCallings implements CallingsDomain {
  private whole?: Readonly<Record<string, CharacterClass>>;
  constructor(private readonly own: Record<string, CharacterClass>, readonly base: InstalledDomain) {}
  one(id: string): CharacterClass | undefined {
    return Object.hasOwn(this.own, id) ? this.own[id] : this.base.callings?.one(id);
  }
  table(): Readonly<Record<string, CharacterClass>> {
    return this.whole ??= Object.freeze({ ...this.base.callings?.table(), ...this.own });
  }
}
