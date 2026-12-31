import type { Entity } from 'kyr-lang';

export interface NamedAmong {
  host: string; entities: readonly Entity[]; present?: ReadonlySet<string> | undefined;
}
interface Asked { said: string; somebody?: boolean }

// Whom or what a narrator's words name, where the company stands: something of the place's own module, or else
// something of another's that is here with them (a story's wagoner on the country's road). By its id, with or without
// the module's prefix, or by what it is called: whole, or before its comma ("Hob Teller" for "Hob Teller, the
// miller"), or the first of it where only one has that. One of a company to be hired is called as their group is, and
// it is the group that is somebody.
export class RulingNames {
  // The name the ruling's own Kyr has for it: the place's own without its prefix, anyone else's whole.
  static find(asked: Asked, among: NamedAmong): string | undefined {
    const id = this.id(asked, among);
    return id && this.local(id, among.host);
  }
  static id({ said, somebody }: Asked, { host, entities, present }: NamedAmong): string | undefined {
    const of = entities.filter(e => !somebody || e.type !== 'member'), own = of.filter(e => e.id.startsWith(`${host}__`));
    return this.called(said, own, present, host) ?? (present
      && this.called(said, of.filter(e => !e.id.startsWith(`${host}__`) && present.has(e.id)), present, host));
  }
  static local(id: string, host: string): string {
    return id.startsWith(`${host}__`) ? id.slice(host.length + 2) : id;
  }
  // What it is in the world, by the name a ruling's Kyr has for it.
  static world(name: string, host: string): string { return name.includes('__') ? name : `${host}__${name}`; }
  private static called(said: string, all: readonly Entity[], present: NamedAmong['present'], host: string) {
    const asked = this.plain(said), exact = all.find(e => e.id === said || this.local(e.id, host) === asked);
    if (exact) { return exact.id; }
    const named = all.map(({ id, name }) => ({ id, name: this.plain(name) }));
    for (const ending of [/$/, /,.*$/, /[\s,].*$/]) {
      const found = named.filter(e => e.name.replace(ending, '') === asked), here = found.filter(e => present?.has(e.id));
      if (here.length === 1 || found.length === 1) { return (here[0] ?? found[0])!.id; }
    }
    return undefined;
  }
  private static plain(name: string): string { return name.trim().toLowerCase().replace(/^the\s+/, ''); }
}
