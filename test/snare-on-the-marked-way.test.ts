import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';

// The makers' line ran by a glyph and by a hidden switch, a pole in the pack for both, and the gold went first to each
// of three dead ends beside them, and straight back (impatient-presser-v3-13, P77 to P124; OR-13637). The order of a
// site's rooms otherwise is test/small/quiet-room-first's.
const works = (sign: string) => `
  Place works "the old cisterns" is site.
  Place colonnade "the colonnade" is room within works indoors.
  Place gallery "the pipe gallery" is room within works indoors.
  Place hall "the wardens' hall" is room within works indoors.
  Passage pipes "the lead pipes" is path between colonnade and gallery taking 2 minutes.
  Passage arch "the arch" is path between colonnade and hall taking 3 minutes.
  Hazard dart "A dart" means "Deal (1) fire damage to ally unless dexterity save against (11).".
  Thing switch "the switch" on arch {
    State waiting dangerous "A switch stands proud of the sill.". State sprung "The switch is pushed in.".
    Hurts with dart when waiting then sprung.
    Change push "Push the switch in with the pole's end" from waiting to sprung.
  }
  ${sign}
  Company party "You" of 2 at colonnade.
  Relation brought(group).
  Objective glass when not brought(party) toward works "Bring the reading-glass up out of {works}.".
  Goal false.`;
const golds = (t: Tiny) => t.gold.map(a => a.label);
const start = async (sign: string) => (await Tiny.start(works(sign), { horizon: ['needs', 'inhabitants', 'conflict',
  'probing'], party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const })) }))
  .follow('glass');

describe('a snare on the way the makers\' signs show', () => {
  it('is seen to first, before the rooms beside it are looked into', async () => {
    const t = await start('Initially Assert leadsDeeper(colonnade, hall).');
    expect(golds(t)).toEqual(['Push the switch in with the pole\'s end']);
    await t.play('Push the switch in with the pole\'s end');
    expect(golds(t)).toEqual(['To the wardens\' hall']);
  });
  it('is left, where no sign shows that way, for the open room', async () => {
    expect(golds(await start(''))).toEqual(['To the pipe gallery']);
  });
});
