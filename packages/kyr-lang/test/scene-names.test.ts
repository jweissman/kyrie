import { describe, expect, it } from 'bun:test';
import { SceneNames } from '../src/scene-names';

// A thing a script names is never a person by a word of their role (OR-8613): the Light on Scarth Holm's
// `[if tide is low]` had read as state(piers, low), Piers being "a clerk of the Tide Board", so that Dib's line along
// the posts was never offered; Winter in Carth's "the hearth is ablaze" had set Granny ablaze. A speaker or a person is
// still found by their role's words (a line tagged MAGPIE), and a role said whole finds them anywhere.
describe('the names a scene script reads', () => {
  const names = new SceneNames();
  names.cast.push({ id: 'piers', name: 'Piers Tolland', also: [], roles: ['a clerk of the Tide Board'] });
  it('never finds a thing as a person by a word of their role', () => {
    expect(names.thing('tide')).toBeUndefined();
    expect(names.thing('Piers')).toBe('piers');
    expect(names.thing('a clerk of the Tide Board')).toBe('piers');
  });
  it('finds a person, or a speaker, by a word of their role', () => {
    expect(names.person('clerk')).toBe('piers');
    expect(names.speaker('CLERK')?.id).toBe('piers');
  });
});
