import type { AdventureSpec, SpecClaim, SpecStep } from 'kyr-lang';
import { Journey } from './journey';

// An adventure's spec played (AdventureSpecs; doc/design/direction-2026-12-01-authoring.md, "Specs that belong to their
// adventure"): its campaign begun on its seed, the walks it comes from played, then each statement in turn. A claim
// that does not hold throws, naming the spec, its line and what was found instead; a spec passes by coming to its
// end.
export interface SpecGround { campaign: string; walks: Record<string, string[]>; file: string }
export class SpecPlay {
  private constructor(readonly spec: AdventureSpec, readonly ground: SpecGround, readonly journey: Journey) {}
  static async run(spec: AdventureSpec, ground: SpecGround): Promise<Journey> {
    const play = new SpecPlay(spec, ground, await Journey.start(ground.campaign, spec.seed));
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
      case 'expect': this.claim(step.claim); return;
    }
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
        const figure = j.measure(claim.name, ...claim.args);
        if (figure !== claim.value) { throw this.failure(`${claim.name}(${claim.args.join(', ')}) is ${figure}, not ${claim.value}`); }
        return;
      }
      case 'holds':
        if (!j.check(claim.written)) { throw this.failure(`${claim.written} does not hold (the company is at ${j.at('party')})`); }
    }
  }
  // What the player was told: each step's page, and the words the module wrote for it.
  private told(): string { return this.journey.taken.map(t => `[${t.label}] ${t.page} ${t.told}`).join('\n'); }
  private static times(text: string, words: string): number { return words ? text.split(words).length - 1 : 0; }
  private failure(message: string): Error {
    return new Error(`${this.ground.file}:${this.spec.line}: ${this.spec.id}: ${message}`);
  }
  // Curled quotes read as straight ones, as a journey's steps read them.
  private static straight(text: string): string { return text.replace(/[‘’]/g, '\'').replace(/[“”]/g, '"'); }
}
