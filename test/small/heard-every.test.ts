import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import type { DeepLayout, DeepRoom } from '../../src/world/deep/deep-layout';

// Every band heard from where the company stands is told, not the first alone (OR-1951). In s7's long gallery the
// glance told one sound, the first declared: "Something is moving about in the ossuary", a band that keeps to itself.
// The embalmers' mummy beside it, one of the deep's worst, was never told ("a sound you do not like at all"), though
// the world held its sound at every way to it (OR-1854's contract); the careful company drew it out unseen, and Devlin
// fell. The generator's own sounds (DeepSounds.lines), for a gallery between an ossuary and the embalmers' room.
const room = (id: string): DeepRoom => ({ id, level: 0, role: id, x: 0, y: 0, name: id, scene: '', lit: true });
const layout: DeepLayout = { site: 'stair', levels: [{ id: 'halls', index: 0, name: 'the halls', flooded: false,
  rooms: [room('gallery'), room('ossuary'), room('embalmers')] }],
links: [{ id: 'bones', a: 'gallery', b: 'ossuary', kind: 'passage', name: 'the bone-way', minutes: 2 },
  { id: 'jars', a: 'gallery', b: 'embalmers', kind: 'passage', name: 'the jar-way', minutes: 2 }] };
const sounds = [...DeepSounds.lines(layout, { id: 'dead', room: 'ossuary', temperament: 'territorial', kind: 'undead' }),
  ...DeepSounds.lines(layout, { id: 'mummy', room: 'embalmers', temperament: 'territorial', elite: true,
    kind: 'undead' })];
const world = `
  Place gallery "the long gallery" is room at 0, 0 underground.
  Place ossuary "the ossuary" is room at 1, 0 underground.
  Place embalmers "the embalmers' room" is room at 0, 1 underground.
  Passage bones "the bone-way" is passage between gallery and ossuary.
  Passage jars "the jar-way" is passage between gallery and embalmers.
  Person dead "the restless dead" at ossuary { Role "the ossuary's dead". Species zombie. Numbers 3. Level 1. Temperament territorial. Lair ossuary. }
  Person mummy "the alpha mummy" at embalmers { Role "the embalmers' last". Species mummy. Level 3. Temperament territorial. Lair embalmers. }
  Company party "You" of 1 at gallery.
${sounds.join('\n')}
  Goal false.`;

describe('what is heard from the next rooms', () => {
  it('is every band heard, the worst among them, not the first declared alone', async () => {
    const t = await Tiny.start(world, { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Devlin', raceId: 'human', classId: 'warrior' }] });
    const lines = new Runner(t.session).said().scene.lines.join(' ');
    expect(lines).toContain('Something is moving about in the ossuary, and goes still when you do.');
    expect(lines).toContain('From the embalmers’ room comes a sound you do not like at all');
  });
});
