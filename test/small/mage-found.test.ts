import { expect, test } from 'bun:test';
import { ArenaPerson } from '../../web/arenas/arena-person';
import { Callings } from '../../web/arenas/figure/callings';
import { FigureMesh } from '../../web/arenas/figure/figure-mesh';
import { Ink } from '../../web/arenas/figure/inks';
import { Wardrobe } from '../../web/arenas/figure/wardrobe';
import { BeastMade } from '../../web/arenas/beasts/beast-made';
import { Beasts } from '../../web/arenas/beasts/beasts';
import { HallBeasts } from '../../web/arenas/hall/hall-beasts';
import { HallFoes } from '../../web/arenas/hall/hall-foes';

// Whoever plays is told apart from every foe, whatever they have found to wear (DR-733): some large part of their
// clothing is of a strong blue, and nothing of any foe's is.
const blue = ([r, , b]: readonly number[]): boolean => b! - r! > 90;
const hex = (ink: string): number[] => [1, 3, 5].map(at => parseInt(ink.slice(at, at + 2), 16));

test('in every robe and cloak there is to be found, a mage has the blue on', () => {
  const all = Object.entries(Wardrobe.things).filter(([, w]) => w.parts.some(p => p === 'robe' || p === 'cloak'));
  expect(all.length).toBeGreaterThan(9);
  const { mage } = Callings.drawn, mesh = FigureMesh.mesh();
  for (const [id, { parts }] of all) {
    const on = { ...mage!.wears, ...parts.includes('cloak') ? { cloak: id } : { body: id } };
    const { look } = Callings.dressed('mage', on);
    // Check the cloth actually drawn, including either cut of the robe.
    const worn = new Set(look.parts.flatMap(part => mesh.faced(part).flat().map(n => mesh.told(n).ink)));
    const seen = (['cloth', 'trim', 'cloak', 'hem'] as const).some(ink => worn.has(Ink[ink]) && blue(look.inks[ink]));
    expect([id, seen]).toEqual([id, true]);
    // From behind there is nothing of them but their cloak.
    if (parts.includes('cloak')) { expect([id, blue(look.inks.cloak) || blue(look.inks.hem)]).toEqual([id, true]); }
  }
});
test('no foe of the hall has it, with its lights on or off', () => {
  for (const name of HallBeasts.names) {
    const { inks } = BeastMade.look(name, Beasts.all[name as keyof typeof Beasts.all].colours);
    for (const [ink, colour] of Object.entries(inks)) { expect([name, ink, blue(colour)]).toEqual([name, ink, false]); }
  }
  const person = new ArenaPerson({ mage: { ...ArenaPerson.nobody, holds: 'staff' } });
  person.becomes('mage');
  expect(blue(hex(person.look.cloth!))).toBe(true);
  for (const [name, look] of Object.entries(HallFoes.worn)) {
    for (const ink of Object.values(look).filter(i => /^#[0-9a-f]{6}$/.test(i))) {
      expect([name, ink, blue(hex(ink))]).toEqual([name, ink, false]);
    }
  }
});
