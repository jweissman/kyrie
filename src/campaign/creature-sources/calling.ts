import type { Body } from './body';
import type { BodySource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// Each one's calling and people, and what they have learned of the abilities that the world names (the Book of Faces'
// BOF-13). Each calling (or ancestry) is by its class (or race), under every id that an installation gave it.
export class Calling implements BodySource {
  readonly writes = ['hasCalling', 'hasAncestry', 'learned'];
  readonly creature = ['classId', 'raceId', 'abilities', 'learnedAbilities'];
  each(body: Body): Change[] {
    const { c, learned, band: { scope: { has, callings, ancestries, abilityIds } } } = body;
    // And their people, for whoever would notice (an elf met by an elf: Mission 20's second round, B §6).
    const theirs: [string, string[]][] = [['hasCalling', (c.classId && callings.get(c.classId)) || []],
      ['hasAncestry', ancestries.get(c.raceId) ?? []], ['learned', learned.filter(id => abilityIds.has(id))]];
    return theirs.filter(([name]) => has.has(name)).flatMap(([name, ids]) => Written.whole(body, name, ids));
  }
}
