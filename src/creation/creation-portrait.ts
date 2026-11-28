import { CreationRules } from './creation-rules';
import { CreationReview } from './creation-review';
import { BackgroundCatalog } from '../rules/background-catalog';
import { Stages, type Stage } from '../presentation/stages';
import { Words } from '../presentation/words';
import type { CreationFlow } from './creation-flow';
import type { Figure } from './protocol';

// The life made so far, said as an instrument beside the making rather than as rows of its menu (the owner's play, 28
// November, evening: "we use/abuse the menu action items to tell the current state of the character, rather than
// displaying the information as an instrument on the left. They should only even show real actions"; OR-2256): its
// name, its calling with its figure, the stars it was born under, what it did before (drawn, not asked: OR-2227) and
// what it carries. And the making's stages, a rail apart from the menu (Stages): where the making stands, the steps
// done (each gone back to from the rail), and setting out last. And the review's two real acts: set out, or change
// something, the steps to change among.
export interface Portrait { name: string; facts: { head: string; value: string; figure?: Figure }[] }
export class CreationPortrait {
  static of(flow: CreationFlow): Portrait {
    const c = flow.catalog, m = flow.member, calling = c.callings.find(x => x.id === m.classId);
    const sign = c.signs.find(s => s.id === m.sign), was = c.backgrounds.find(b => b.id === m.backgroundId);
    const held = m.weapon ?? (calling && CreationRules.best(calling.weapons, m, c)?.id);
    const weapon = calling?.weapons.find(w => w.id === held)?.name.toLowerCase();
    const carries = [weapon, ...was?.gear ?? []].filter((x): x is string => !!x);
    const people = c.ancestries.find(a => a.id === m.raceId)?.name.toLowerCase();
    const who = [people, calling?.name.toLowerCase()].filter(Boolean).join(' ');
    return { name: m.name ?? '', facts: [
      ...who ? [{ head: 'Calling', value: Words.upper(who), ...calling?.figure ? { figure: calling.figure } : {} }] : [],
      ...sign ? [{ head: 'Born under', value: sign.name.replace(/^the /, 'The ') }] : [],
      ...was ? [{ head: 'Before this', value: Words.upper(BackgroundCatalog.called(was, m.pronouns).toLowerCase()) }] : [],
      { head: 'Carries', value: carries.length ? Words.upper(Words.listed(carries)) : 'Nothing but the clothes they stand in' }] };
  }
  // The making's stages, each step asked and setting out: done, here, or ahead; a done step reached back to.
  static stages(flow: CreationFlow): Stage[] {
    const order = [...flow.steps().map(s => ({ id: s.id, label: CreationReview.heads[s.id] })),
      { id: 'go', label: 'Set out' }];
    return Stages.of(order, flow.current(), CreationPortrait.reached);
  }
  private static reached(this: void, id: string): boolean { return id !== 'go'; }
  // The review's second act, and the steps it changes among, each by what it asks after.
  static readonly change = { label: 'Change something', ask: 'What would you change?', keep: 'Keep it as it is' };
}
