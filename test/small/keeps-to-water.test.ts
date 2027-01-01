import { describe, expect, it } from 'bun:test';
import { PlayerView } from '../../src/presentation/player-view';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { Tiny } from '../support/tiny';

// What lives in the water stays in it (OR-11660): Wynn the ranger, a field marshal at heart, roused what was in a
// flooded gate-hall, and two eels came to her at a dry doorway cut in the rock.
describe('what lives in the water', () => {
  it('is written as staying in it, and is not to be drawn out, though it is heard; a rat is', () => {
    const written = (species: string) => DeepSounds.beside({ id: 'band', room: 'hall', temperament: 'savage',
      ...DeepSounds.of(species) }, ['door'], true).join('\n');
    expect(DeepSounds.of('eel')).toEqual({ kind: 'beast', water: true, moves: 'snd_water' });
    expect(written('eel')).toContain('Initially Assert keepsWater(band).');
    expect(written('eel')).not.toContain('drawable(band)');
    expect(written('eel')).toContain('Initially Assert gives(band, snd_breathing).');
    expect(written('rat')).toContain('Initially Assert drawable(band).');
    expect(written('rat')).not.toContain('keepsWater');
  });
  it('is not roused to a doorway by a field marshal', async () => {
    const rouses = async (keeps: string) => {
      const t = await Tiny.start(`Place yard "the doorway" is room outdoors. Place hall "the gate-hall" is room indoors.
  Passage gate "the arch" is passage between yard and hall.
  Company party "You" of 1 at yard.
  Person eels "the eels" at hall { Role "eels". Species eel. Level 1. Numbers 2. Temperament savage. }
  ${keeps} Goal false.`, { horizon: ['roles', 'inhabitants', 'conflict'],
        party: [{ name: 'Averil', raceId: 'human', classId: 'warrior', role: 'fieldmarshal' }] });
      return PlayerView.choices(t.campaign).some(x => x.action.schema === 'rouse');
    };
    expect(await rouses('')).toBe(true);
    expect(await rouses('Initially Assert keepsWater(eels).')).toBe(false);
  });
});
