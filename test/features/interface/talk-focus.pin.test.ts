import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { TalkTruth } from '../../support/talk-truth';
import type { Frame } from '../../../src/creation/protocol';
import { MenuTree } from '../../../src/frame/menu-tree';
import { TalkQuestion } from '../../../src/frame/talk-question';
import { QuestionMenu } from '../../../src/frame/question-menu';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › A conversation held to its focus
// (OR-212, the focus contract of OR-177 for talk; BRIEF §5B): a tinker on a green with seven things to be asked, a
// dog, a lantern to mend and a way off. Turned to, her talk drawer, as the page renders it and every page More… turns
// to, draws her topics and nothing of the green's (the lantern and the dog recede) but, where a page has a row to
// spare, the one row the green's own page would light (OR-13285); the turn back to the green on every page, and each of
// her seven topics on one page or another. The continuity census holds the same of every drawer on every turn of its
// walks.
const green = `
  Place green "the green" is room outdoors.
  Place lane "the lane" is room outdoors.
  Passage lane_end "the lane's end" is path between green and lane taking 5 minutes.
  Company party "You" of 1 at green.
  Person tinker "the tinker" at green { Role "a tinker". Ancestry human. Peaceable. Pronouns she. }
  Person dog "the dog" at green { Role "a dog". Peaceable. Pronouns he. }
  ${['ford', 'mill', 'fair', 'weather', 'road', 'pans', 'reeve'].map(k => `
  Topic tinker_${k} with tinker "Ask the tinker about the ${k}" when true once { Says "'The ${k},' she says.". }`)
    .join('')}
  Thing lantern "the lantern" at green { State apart "A lantern lies in pieces.". }
  Initially Assert state(lantern, apart).
  Action mend(actor: group, site: place) "Mend the lantern" {
    Requires able(actor) and at(actor, site) and at(actor, green) and state(lantern, apart).
    On success { Retract state(lantern, apart). }
  }
  Action steady(actor: group, site: place) "Steady the tinker's ladder" before tinker {
    Requires able(actor) and at(actor, site) and at(actor, green).
  }
  Goal false.`;
describe('Interface › A conversation held to its focus', () => {
  it('draws her topics alone, every one within reach over its pages, and the turn to the green beside each', async () => {
    const t = await Tiny.start(green);
    const frame = MenuTree.framed({ title: '', screen: t.screen, entries: [], leaf: t.leaf, opening: [], chronicle: [],
      transcript: { steps: [] } } as unknown as Frame);
    const pages = TalkTruth.pages(frame, 't__tinker')!;
    expect(pages.length).toBeGreaterThan(1);
    // (By the cross in the corner, and no row: DR-332.)
    expect(pages.every(p => p.some(a => a === TalkQuestion.away.id))).toBe(true);
    // Seven topics, three a page: the last page has one, and the way on beside it.
    expect(pages.map(p => p.filter(a => /lantern|mend|lane|dog/.test(a)))).toEqual([[], [], ['exit:t__lane']]);
    // What is done about her stands beside talking to her at the green, never among what is said to her (OR-8659).
    expect(pages.flat().filter(a => /ladder/.test(a))).toEqual([]);
    expect(QuestionMenu.drawn(frame, 'here', []).choices.map(c => c.label)).toContain("Steady the tinker's ladder");
    const topics = new Set(pages.flat().filter(a => /Ask the tinker about/.test(a)));
    expect(topics.size).toBe(7);
    expect(TalkTruth.of(frame)).toEqual([]);
  });
});
