import { type SolidStuff, stuffs } from './solid-types';

// What tells, in a shader, whether a place is of one of these stuffs.
export class Kinds {
  static is(...all: SolidStuff[]): string { return `(${all.map(s => `kind == ${stuffs.indexOf(s)}`).join(' || ')})`; }
}
