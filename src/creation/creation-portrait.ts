import { CreationRules } from './creation-rules';
import { CreationDefaults } from './creation-defaults';
import { PresentationResources, type Face } from '../ports/presentation-resources';
import { CreationReview } from './creation-review';
import { BackgroundCatalog } from '../rules/background-catalog';
import { Stages, type Phase, type Stage } from '../presentation/stages';
import { Words } from '../presentation/words';
import type { CreationFlow, CreationStepId } from './creation-flow';
import type { Figure } from './protocol';

// The life made so far, said as an instrument beside the making rather than as rows of its menu (the owner's play, 28
// November, evening: "we use/abuse the menu action items to tell the current state of the character, rather than
// displaying the information as an instrument on the left. They should only even show real actions"; OR-2256): its
// name, its calling with its figure, the stars it was born under, what it did before (drawn, not asked: OR-2227) and
// what it carries. And the making's stages, a rail apart from the menu (Stages): where the making stands, the steps
// done (each gone back to from the rail), and setting out last. And the review's two real acts: set out, or change
// something, the steps to change among.
// face: the portrait the life will set out with, once its people and calling are chosen (see CreationPortrait.face).
export interface Portrait { name: string; facts: { head: string; value: string; figure?: Figure }[]; face?: Face }
export class CreationPortrait {
  static of(flow: CreationFlow): Portrait {
    const c = flow.catalog, m = flow.member, calling = c.callings.find(x => x.id === m.classId);
    const sign = c.signs.find(s => s.id === m.sign), was = c.backgrounds.find(b => b.id === m.backgroundId);
    const held = m.weapon ?? (calling && CreationRules.best(calling.weapons, m, c)?.id);
    const weapon = calling?.weapons.find(w => w.id === held)?.name.toLowerCase();
    // A standing's own kit in place of the calling's arms (a commoner's knife: Standings).
    const lot = c.standings?.find(x => x.id === m.standing);
    const carries = (lot?.carries ? [lot.carries] : [weapon, ...was?.gear ?? []]).filter((x): x is string => !!x);
    const people = c.ancestries.find(a => a.id === m.raceId)?.name.toLowerCase();
    const who = [people, calling?.name.toLowerCase()].filter(Boolean).join(' ');
    const face = CreationPortrait.face(flow);
    return { name: m.name ?? '', ...face ? { face } : {}, facts: [
      ...who ? [{ head: 'Calling', value: Words.upper(who), ...calling?.figure ? { figure: calling.figure } : {} }] : [],
      ...sign ? [{ head: 'Born under', value: sign.name.replace(/^the /, 'The ') }] : [],
      ...lot ? [{ head: 'Standing', value: lot.name }] : [],
      ...was ? [{ head: 'Before this', value: Words.upper(BackgroundCatalog.called(was, m.pronouns).toLowerCase()) }] : [],
      { head: 'Carries', value: carries.length ? Words.upper(Words.listed(carries)) : 'Nothing but the clothes they stand in' }] };
  }
  // The portrait of the life made, as the company's page will show it once it has set out (the installed setting's
  // CompanyPortraits, drawn by its people, calling, background, how it presents and the name it sets out with), the
  // same in every dress: none until its people and calling are chosen.
  static face(flow: CreationFlow): Face | undefined {
    const m = flow.member;
    if (!m.raceId || !m.classId) { return undefined; }
    const name = CreationDefaults.named(m, flow.setting);
    return PresentationResources.companyPortraits().member({ id: name, name, raceId: m.raceId, classId: m.classId,
      ...m.backgroundId ? { backgroundId: m.backgroundId } : {} }, m.pronouns ? { pronoun: `pron_${m.pronouns}` } : {});
  }
  // The making's stages: its phases, each a few of the steps asked (CreationPortrait.phases), and setting out; each
  // done, here, or ahead, and its steps so; a phase begun gone back to at its first step. Only the steps the engine
  // asks are counted (a step with one card, a step the setting leaves unasked, is in no phase), and a phase with none
  // asked is not shown. The calling's phase carries the calling's small figure once one is taken, the life's
  // indicator in the rail (the owner, 29 November: "their subsequent use should be tiny icons, indicators in the rail
  // where the person is being built").
  static stages(flow: CreationFlow): Stage[] {
    const steps = flow.steps(), chosen = steps.find(s => s.id === 'calling')?.chosen;
    const figure = flow.catalog.callings.find(c => c.id === chosen)?.figure;
    const phases: Phase[] = [];
    for (const s of steps) {
      const id = CreationPortrait.phases.find(p => p.steps.includes(s.id))?.id ?? s.id;
      let phase = phases.find(p => p.id === id);
      if (!phase) {
        phase = { id, label: CreationPortrait.named(id), steps: [], ...id === 'calling' && figure ? { figure } : {} };
        phases.push(phase);
      }
      phase.steps.push({ id: s.id, label: CreationReview.heads[s.id] });
    }
    return Stages.phased([...phases, { id: 'go', label: 'Set out', steps: [{ id: 'go', label: 'Set out' }] }],
      flow.current(), CreationPortrait.reached);
  }
  // The making's phases (the owner, 29 November: "let's make sure we do work out phases so we can show steps of
  // creation"), each the steps it gathers in the order they are asked: who one is (how one presents, the people, the
  // stars), the standing born to (a phase of its own: the owner, 29 November, evening), the calling (its way, its
  // first spells), the life before (its trade, and what sets one apart, which it gave), and the name. A step of no
  // phase stands as a phase of its own, by its review's head.
  static readonly phases: { id: string; label: string; steps: CreationStepId[] }[] = [
    { id: 'who', label: 'Who', steps: ['presenting', 'you', 'sign'] },
    { id: 'standing', label: 'Standing', steps: ['standing'] },
    { id: 'calling', label: 'Calling', steps: ['calling', 'specialty', 'learn'] },
    { id: 'before', label: 'Before', steps: ['before', 'trade', 'perk'] },
    { id: 'name', label: 'Name', steps: ['name'] }];
  private static named(id: string): string {
    return CreationPortrait.phases.find(p => p.id === id)?.label ?? CreationReview.heads[id as CreationStepId] ?? id;
  }
  private static reached(this: void, id: string): boolean { return id !== 'go'; }
  // The review's second act, and the steps it changes among, each by what it asks after.
  static readonly change = { label: 'Change something', ask: 'What would you change?', keep: 'Keep it as it is' };
}
