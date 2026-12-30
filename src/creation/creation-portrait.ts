import { CreationDefaults } from './creation-defaults';
import { PresentationResources, type Face } from '../ports/presentation-resources';
import { CreationReview } from './creation-review';
import { Stages, type Phase, type Stage } from '../presentation/stages';
import type { CreationFlow, CreationStepId } from './creation-flow';

// What stands beside the making rather than among its menu's rows (the owner's play, 28 November, evening: "we
// use/abuse the menu action items to tell the current state of the character … They should only even show real
// actions"; OR-2256): the life's likeness; the making's stages, a rail (Stages): where the making stands, the steps
// done (each gone back to from the rail), and setting out last; and the last page's two real acts: set out, or change
// something, the steps to change among. The life made is shown whole there by its own page (EngineHero, DR-377).
// face: the portrait the life will set out with, once its people and calling are chosen (see CreationPortrait.face).
export interface Portrait { face?: Face }
export class CreationPortrait {
  static of(flow: CreationFlow): Portrait {
    const face = CreationPortrait.face(flow);
    return face ? { face } : {};
  }
  // The portrait of the life made, as the company's page will show it once it has set out (the installed setting's
  // CompanyPortraits, drawn by its people, calling, background, how it presents and the name it sets out with), the
  // same in every dress: none until its people and calling are chosen.
  static face(flow: CreationFlow): Face | undefined {
    const asked = CreationPortrait.asked(flow), { likeness } = flow.member;
    return asked && PresentationResources.companyPortraits().member(asked.who,
      { ...asked.said, ...likeness ? { likeness } : {} });
  }
  // The faces the life could have, its own first (OR-12619, DR-487): the owner's sitters of its calling and of how it
  // presents. Asked for another (a press at setting out), it has the next of them, and after the last the first again;
  // chosen, it is kept with the life; and a life changed since into one it does not fit has its own.
  static readonly another = { label: 'Another face' };
  static faces(flow: CreationFlow): string[] {
    const asked = CreationPortrait.asked(flow);
    return asked ? PresentationResources.companyPortraits().faces(asked.who, asked.said) : [];
  }
  static next(flow: CreationFlow): void {
    const all = CreationPortrait.faces(flow), { likeness } = flow.member, at = likeness ? all.indexOf(likeness) : 0;
    const to = all[(at + 1) % (all.length || 1)];
    if (to) { flow.member.likeness = to; }
  }
  // Whom the page has shown stays when only their name or trade is chosen (the blind reader liked the bow-woman beside
  // the names, took one, and set out as a stranger: a face is drawn by name, OR-12535). shown is the face before.
  private static readonly naming = new Set(['name', 'drawn', 'trade']);
  static keep(flow: CreationFlow, step: string, shown?: string): void {
    this.fitted(flow);
    if (shown && this.naming.has(step) && this.faces(flow).includes(shown)) { flow.member.likeness = shown; }
  }
  private static fitted(flow: CreationFlow): void {
    const { likeness } = flow.member;
    if (likeness && !CreationPortrait.faces(flow).includes(likeness)) { delete flow.member.likeness; }
  }
  private static asked(flow: CreationFlow) {
    const m = flow.member;
    if (!m.raceId || !m.classId) { return undefined; }
    const name = CreationDefaults.named(m, flow.setting);
    return { who: { id: name, name, raceId: m.raceId, classId: m.classId,
      ...m.backgroundId ? { backgroundId: m.backgroundId } : {}, ...m.standing ? { standing: m.standing } : {} },
      said: { ...m.pronouns ? { pronoun: `pron_${m.pronouns}` } : {}, ...flow.seen ? { seen: flow.seen } : {} } };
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
      flow.spells()[0]?.from ?? flow.current(), CreationPortrait.reached);
  }
  // The making's phases (the owner, 29 November: "let's make sure we do work out phases so we can show steps of
  // creation"), each the steps it gathers in the order they are asked: who one is (how one presents, the people, the
  // stars), the standing born to (a phase of its own: the owner, 29 November, evening), the calling (its way, its
  // first spells), the life before and its trade, the name, and the perk. A step of no
  // phase stands as a phase of its own, by its review's head.
  static readonly phases: { id: string; label: string; steps: CreationStepId[] }[] = [
    { id: 'who', label: 'Who', steps: ['presenting', 'you', 'sign'] },
    { id: 'standing', label: 'Standing', steps: ['standing'] },
    { id: 'calling', label: 'Calling', steps: ['calling', 'specialty', 'minor'] },
    { id: 'before', label: 'Before', steps: ['before', 'trade'] },
    { id: 'name', label: 'Name', steps: ['name'] }, { id: 'perk', label: 'Perk', steps: ['perk'] }];
  private static named(id: string): string {
    return CreationPortrait.phases.find(p => p.id === id)?.label ?? CreationReview.heads[id as CreationStepId] ?? id;
  }
  private static reached(this: void, id: string): boolean { return id !== 'go'; }
  // The review's second act, and the steps it changes among, each by what it asks after.
  static readonly change = { label: 'Change something', ask: 'What would you change?', keep: 'Keep it as it is' };
}
