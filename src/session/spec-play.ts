import type { AdventureSpec, SpecClaim, SpecStep } from 'kyr-lang';
import { Journey } from './journey';

// An adventure's spec played (AdventureSpecs; doc/design/direction-2026-12-01-authoring.md, "Specs that belong to their
// adventure"): its campaign begun on its seed, the walks it comes from played, then each statement in turn. A claim
// that does not hold throws, naming the spec, its line and what was found instead; a spec passes by coming to its
// end.
export interface SpecGround { campaign: string; walks: Record<string, string[]>; file: string }
export class SpecPlay {
  // Each measure's figure as it was marked.
  private readonly marks = new Map<string, number>();
  private constructor(readonly spec: AdventureSpec, readonly ground: SpecGround, readonly journey: Journey) {}
  static async run(spec: AdventureSpec, ground: SpecGround): Promise<Journey> {
    // A company of its own, where it says one: each member named by calling and place (warrior0, cleric1).
    const party = spec.party?.map((m, i) => ({ name: `${m.classId}${i}`, raceId: m.raceId, classId: m.classId,
      ...m.level !== undefined ? { level: m.level } : {} }));
    const play = new SpecPlay(spec, ground, await Journey.start(ground.campaign, spec.seed, party ? { party } : {}));
    await play.journey.play(...spec.from.flatMap(w => play.walk(w)));
    for (const step of spec.steps) { await play.step(step); }
    return play.journey;
  }
  private walk(name: string): string[] {
    const steps = this.ground.walks[name];
    if (!steps) { throw this.failure(`no walk is called ${name} in its fixtures`); }
    return steps;
  }
  private async step(step: SpecStep): Promise<void> {
    const j = this.journey;
    switch (step.kind) {
      case 'play': await j.play(...step.moves.flatMap(m => 'walk' in m ? this.walk(m.walk) : [m.step])); return;
      case 'fight': await j.fight(step.step); return;
      case 'roll': j.roll(step.die === 'free' ? undefined : step.die); return;
      case 'coin': j.coin(step.amount); return;
      case 'mark': this.marks.set(SpecPlay.key(step), j.measure(step.name, ...step.args)); return;
      case 'expect': this.claim(step.claim); return;
    }
    // A statement this player does not know is a failure, never a pass.
    throw this.failure(`no statement ${(step as { kind: string }).kind}`);
  }
  private claim(claim: SpecClaim): void {
    const j = this.journey;
    switch (claim.kind) {
      case 'choice': {
        const offered = j.matches(claim.label).length > 0;
        if (offered !== claim.offered) {
          throw this.failure(`${claim.offered ? 'no choice' : 'a choice'} "${claim.label}" is offered; the page offers: ${
            j.choices().map(c => c.label).join(' | ')}`);
        }
        return;
      }
      case 'told': {
        // Told once: on the page just once (the module's words for a step are its page's too).
        const said = SpecPlay.straight(claim.once ? j.page : this.told());
        const times = SpecPlay.times(said, SpecPlay.straight(claim.words));
        if (claim.once ? times !== 1 : (times > 0) !== claim.told) {
          throw this.failure(`"${claim.words}" is told ${times} times; the page told:\n${this.told().slice(-1500)}`);
        }
        return;
      }
      case 'measure': {
        const figure = j.measure(claim.name, ...claim.args), mark = this.marks.get(SpecPlay.key(claim));
        if (claim.change && mark === undefined) { throw this.failure(`${SpecPlay.key(claim)} was never marked`); }
        const want = !claim.change ? claim.value : mark! + (claim.change === 'more' ? claim.value : -claim.value);
        if (figure !== want) { throw this.failure(`${SpecPlay.key(claim)} is ${figure}, not ${want}`); }
        return;
      }
      case 'holds':
        if (!j.check(claim.written)) { throw this.failure(`${claim.written} does not hold (the company is at ${j.at('party')})`); }
        return;
    }
    throw this.failure(`no claim ${(claim as { kind: string }).kind}`);
  }
  // What the player was told: each step's page, and the words the module wrote for it.
  private told(): string { return this.journey.taken.map(t => `[${t.label}] ${t.page} ${t.told}`).join('\n'); }
  private static key(m: { name: string; args: string[] }): string { return `${m.name}(${m.args.join(', ')})`; }
  private static times(text: string, words: string): number { return words ? text.split(words).length - 1 : 0; }
  private failure(message: string): Error {
    return new Error(`${this.ground.file}:${this.spec.line}: ${this.spec.id}: ${message}`);
  }
  // Curled quotes read as straight ones, as a journey's steps read them.
  private static straight(text: string): string { return text.replace(/[‘’]/g, '\'').replace(/[“”]/g, '"'); }
}
