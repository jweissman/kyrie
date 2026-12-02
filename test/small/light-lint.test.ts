import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { LightLint } from '../../src/cli/light-lint';

// A light told burning where the world holds the dark (NP-19, OR-743's said vs held: "lit lanterns in sealed rooms"):
// a lamp burning in a niche of a sealed vault the world keeps unlit is advice in kyrie lint, at its line. The same
// words where the world keeps no dark, a lamp the company lit (asking of the place's light), and a lamp that once
// burned (the smoke of old lamps, told) are not.
const vault = `
  Place yard "the churchyard" is room at 0, 0 outdoors.
  Place vault "the sealed vault" is room at 1, 0 underground 1 down.
  Place chapel "the chapel" is room at 0, 1 indoors.
  Passage stair "the vault stair" is stair between yard and vault.
  Company party "You" of 1 at yard.
  Initially Assert unlit(vault).
  Observe vault_lamps at vault when true "Lamps burn in the niches along the walls.".
  Observe vault_smoke at vault when true "The niches are black with the smoke of old lamps.".
  Observe vault_lit at vault when not unlit(vault) "The lamp you lit burns in its niche.".
  Observe chapel_lamps at chapel when true "Lamps burn in the niches along the walls.".
  Goal false.`;

describe('a light told where the world holds the dark', () => {
  it('is advice at its line, and nothing where there is light or the lamp is told as once', async () => {
    const t = await Tiny.start(vault, { horizon: [] });
    expect(LightLint.said(t.campaign.module, t.world).map(s => s.id)).toEqual(['t__vault_lamps']);
  });
  it('reads a burning light, never the words of one out or gone', () => {
    const told = ['A lantern hangs from a hook, lit.', 'A lit lantern stands on the step.', 'The candles gutter.',
      'A torch burns in a bracket by the door.'];
    const not = ['A lamp lies in the silt, a boot and the bones of a rat.', 'Lamp-niches, every lamp trimmed and unlit.',
      'The walls are grey with lamp-smoke.', 'Racks of lamp-oil dried to varnish.'];
    expect(told.filter(l => !LightLint.burning.test(l))).toEqual([]);
    expect(not.filter(l => LightLint.burning.test(l))).toEqual([]);
  });
});
