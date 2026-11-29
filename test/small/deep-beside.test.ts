import { describe, expect, it } from 'bun:test';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { KyrTemplates } from '../../src/world/kyr-template';
import { ModuleSource } from '../../src/world/kyr-values';

// A template written beside a deep place (the ledge at the stair's foot, data/generation/town/below.kyrt) is chosen by
// the place's purpose and names its rooms by role (OR-2134): DeepSites.beside gives what the place is and its art as
// values a section may be written for ("--- … if barrow", or "if bone"), and the first room of each role by the role's
// name run together ({vent}, the barrow's light-box; {stairfoot}). The intervention-matrix study's brother (OR-2132)
// had needed a value added in TypeScript and the light-box's id written by hand.
const ledge = KyrTemplates.parse(`# ledge: a fragment beside a deep place
--- under barrow if barrow
  Person {w}_brother "Aldo" at {vent} { Role "come down after the old amber". }
--- under other unless barrow
  Observe {w}_quiet at {w} when true "Nothing calls from below.".
`);
const written = (art: string) => {
  const purpose = DeepPurposes.of(art)!, layout = DeepLayouts.make(purpose, 'x', `beside:${art}`);
  const values = { ...DeepSites.beside(purpose, layout), w: 'ledge' };
  return { layout, lines: ModuleSource.text(KyrTemplates.choose(ledge, `beside:${art}`, values)
    .flatMap(s => KyrTemplates.declared(s.lines, values, 'beside'))) };
};
describe('a template beside a deep place', () => {
  it('is written for the place\'s purpose, and names its rooms by role', () => {
    const { layout, lines } = written('bone');
    const vent = layout.levels.flatMap(l => l.rooms).find(r => r.role === 'vent')!;
    expect(lines).toEqual([`  Person ledge_brother "Aldo" at ${vent.id} { Role "come down after the old amber". }`]);
  });
  for (const art of DeepPurposes.order.filter(a => a !== 'bone')) {
    it(`writes another's sections beside the ${art} purpose`, () => {
      expect(written(art).lines).toEqual(['  Observe ledge_quiet at ledge when true "Nothing calls from below.".']);
    });
  }
  it('names every room role its layout has, and its purpose', () => {
    const purpose = DeepPurposes.of('bone')!, layout = DeepLayouts.make(purpose, 'x', 'beside:roles');
    const named = DeepSites.beside(purpose, layout);
    expect([named.barrow, named.bone]).toEqual(['barrow', 'bone']);
    for (const r of layout.levels.flatMap(l => l.rooms)) { expect(named[r.role.replace(/_/g, '')]).toBeTruthy(); }
  });
});
