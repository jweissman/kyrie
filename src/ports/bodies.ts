import { Installed } from './installed';

// What kind of body an id is, through a domain a setting installs (canon-ports.md, resolution: the runtime had asked
// Canon whether an id is a people's, a creature's or a device's). A person is one of a people; a creature is a body
// the setting's bestiary keeps; a device fights without being a creature. A setting with no bestiary gives persons
// alone, and Tethys its own: its crew persons, a ship or a drone a device.
export type BodyKind = 'person' | 'creature' | 'device';
export interface BodiesDomain {
  // What kind of body an id is, or none where the setting knows no such id.
  kind(id: string): BodyKind | undefined;
  // Whether a body is someone, not something: one of the dead or a spirit who is a he or a she, never an it.
  soul(id: string, pronoun?: string): boolean;
}
export class Bodies {
  static kind(id: string): BodyKind | undefined { return id ? this.installed().kind(id) : undefined; }
  static isPerson(id: string): boolean { return this.kind(id) === 'person'; }
  static isCreature(id: string): boolean { return this.kind(id) === 'creature'; }
  static isDevice(id: string): boolean { return this.kind(id) === 'device'; }
  // A body the bestiary keeps, creature or device: not one of a people.
  static isBody(id: string): boolean { const kind = this.kind(id); return kind === 'creature' || kind === 'device'; }
  static soul(id: string, pronoun?: string): boolean { return this.installed().soul(id, pronoun); }
  private static installed(): BodiesDomain { return Installed.need('bodies'); }
}
