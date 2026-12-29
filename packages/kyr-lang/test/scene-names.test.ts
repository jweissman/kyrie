import { describe, expect, it } from 'bun:test';
import { SceneAims } from '../src/scene-aims';
import { SceneNames } from '../src/scene-names';
import { SceneScript } from '../src/scene-script';
import type { SceneFile } from '../src/scene-types';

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
  // A direction's capitals bring someone on by their name, or their role said whole, never by a word inside their role
  // (OR-8672): the Banns at Hessel's chapter `SUNDAY: the third time of asking` had brought on Kit Danby, "a young
  // chairman in his Sunday coat", and been told as "Sunday: …".
  it('brings on no one in a direction by a word of their role', () => {
    const names = new SceneNames();
    names.cast.push({ id: 'kit', name: 'Kit Danby', also: [], roles: ['a young chairman in his Sunday coat'] });
    expect(names.introduced('SUNDAY: the third time of asking.')).toBeUndefined();
    expect(names.introduced('KIT DANBY comes in')).toBe('kit');
    expect(names.introduced('A YOUNG CHAIRMAN IN HIS SUNDAY COAT comes in')).toBe('kit');
    expect(names.speaker('CHAIRMAN')?.id).toBe('kit');
  });
  // A name said whole is whoever it names, before a word inside a thing's name (OR-8672): A Parliament of Books's
  // `heron to quay` had moved "the chained book on the heron lectern", the heron never coming for Bet's fish; so Ned a
  // brake in Cleave, Huw a mead barrel in Half the Hive, Perrin a coffin on the Grand Tour.
  it('finds the one said whole before a thing whose name holds the word', () => {
    const names = new SceneNames();
    names.things.push({ id: 'exemplar', name: 'the chained book on the heron lectern', also: [], roles: [] });
    names.cast.push({ id: 'heron', name: 'a grey heron', also: [], roles: [] });
    expect(names.thing('heron')).toBe('heron');
    expect(names.thing('lectern')).toBe('exemplar');
  });
  // Who speaks where a word names two of the cast (OR-9547): the first of them had, whatever was being told.
  it('takes a word two are called by for whoever is in view, and says no one\'s title alone', () => {
    const names = new SceneNames();
    names.cast.push({ id: 'voss', name: 'Master Ilbrand Voss', also: [], roles: [] },
      { id: 'children', name: 'the gap boys', also: [], roles: ['three children with a rope'] },
      { id: 'orlick', name: 'Master Orlick', also: [], roles: [] },
      { id: 'wardens', name: 'the wardens', also: [], roles: ['three wardens with staves'] });
    expect(names.speaker('MASTER', true, ['orlick'])?.id).toBe('orlick');
    expect(names.speaker('THREE', true, ['wardens'])?.id).toBe('wardens');
    expect(names.speaker('MASTER')).toEqual({ id: 'voss', tag: 'Master Ilbrand Voss' });
    expect(names.speaker('VOSS')?.tag).toBe('Voss');
    expect(names.speaker('MASTER VOSS', true, ['orlick'])?.id).toBe(undefined);
  });
  it('names in a passage whoever is named by the most of it', () => {
    const names = new SceneNames();
    names.cast.push({ id: 'prest', name: 'Mr Prest', also: [], roles: [] }, { id: 'pyne', name: 'Mr Pyne', also: [], roles: [] },
      { id: 'joan', name: 'Mistress Joan Pickersgill', also: [], roles: [] });
    expect(names.mentions('Mr Pyne wraps a loaf for Mistress Pickersgill.')).toEqual(['pyne', 'joan']);
  });
  // The module's own Kyr beside its scripts (OR-8636): the scene raise had left Hal Brewin, declared in quell.kyr, no
  // pronoun, and every line of his tagged "they say".
  it('reads whom the module\'s own Kyr declares, with their pronouns', () => {
    const kyr = SceneNames.of([], ['Module m "M" {\n  Person hal "Hal Brewin" at well_head {\n'
      + '    Role "the keeper of the chain". Pronouns he.\n  }\n}']);
    expect(kyr.person('Hal')).toBe('hal');
    expect(kyr.pronouns.get('hal')).toBe('he');
  });
});
describe('what an aim in a script leads toward', () => {
  // The Lull's aim out of its dark (OR-12488), at the weir with the Gap before it, led nowhere.
  it('is the place its word is the whole name of, before a thing with the word in its name', () => {
    const names = new SceneNames();
    names.things.push({ id: 'bridge_gap', name: 'the gap in the Shift Bridge', also: [], roles: [] });
    expect(names.toward('gap')).toBe('bridge_gap');
    names.sets.push({ id: 'gap', name: 'the Weaver\'s Gap', also: [], roles: [] });
    expect([names.toward('gap'), names.toward('the Weaver\'s Gap')]).toEqual(['gap', 'gap']);
  });
  it('is the place of that id, though a thing is called by the word', () => {
    const names = new SceneNames();
    names.things.push({ id: 'trees', name: 'the orchard', also: [], roles: [] });
    names.sets.push({ id: 'orchard', name: 'the Wardens\' Orchard', also: [], roles: [] });
    expect([names.toward('orchard'), names.toward('the orchard')]).toEqual(['orchard', 'trees']);
  });
  // Kyr had `toward a by b`, for someone not yet found, and a script's aim had not: Mara Venn, whom nobody has named to
  // the company before it comes to her square, could not be led to from the script (OR-13208).
  it('is whoever it names, by where they are gone in after', () => {
    const file = SceneScript.read('## Aims\nhome: Ask Mara Venn.; when been(party, square); toward Mara Venn by the square\n'
      + 'walk: Walk to the inn.; when been(party, square); toward the inn by the water');
    const names = new SceneNames();
    names.cast.push({ id: 'mara', name: 'Mara Venn', also: [], roles: [] });
    names.sets.push({ id: 'square', name: 'the square', also: [], roles: [] },
      { id: 'inn', name: 'the inn by the water', also: [], roles: [] });
    const [home, walk] = SceneAims.lower(file, names);
    expect(home).toContain(' toward mara by square "Ask Mara Venn."');
    expect(walk).toContain(' toward inn "Walk to the inn."');
  });
});
// An aim's parts, each in its place, and the aim it is the next step of by that one's id (OR-12937).
describe('an aim a script offers', () => {
  it('may say which aim it is the next step of', () => {
    const beats = ['yard_ask: Ask her.; when open(party)', 'yard_get: Get it back.; after yard_ask; when told(party)']
      .map((text, i) => ({ kind: 'plain', text, line: i + 1 }));
    const [first, next] = SceneAims.lower({ file: 'yard.scene', pages: [{ kind: 'AIMS', beats }] } as unknown as SceneFile,
      new SceneNames());
    expect(first).toStartWith('Objective yard_ask when ');
    expect(next).toStartWith('Objective yard_get after yard_ask when ');
  });
});
describe('somebody the cast alone names', () => {
  // Somebody there who is nobody to talk to has no page to say what they are called by (The Wake at Kettlewarm's
  // dragon had been written a person, and offered as one: OR-13552).
  it('has the pronoun the cast gives them', () => {
    const file = SceneScript.read(['---', 'id: x', 'title: X', 'cast: brazier (the Brazier, she), heron (a grey heron)', '---',
      'SITUATION s at ribs', '[id a] *It is warm.*', ''].join('\n'));
    const names = SceneNames.of([file]);
    expect(names.speaker('BRAZIER')).toEqual({ id: 'brazier', tag: 'the Brazier' });
    expect([...names.pronouns]).toEqual([['brazier', 'she']]);
  });
});
