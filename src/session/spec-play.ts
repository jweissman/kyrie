import type { AdventureSpec, Bound, SpecClaim, SpecOpening, SpecStep } from 'kyr-lang';
import { ModuleWriter } from 'kyr-lang';
import { Journey } from './journey';

// An adventure's spec played (AdventureSpecs;
// doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28), "Specs that belong to their
// adventure"): its campaign begun on its seed, the walks it comes from played, then each statement in turn. A claim
// that does not hold throws, naming the spec, its line and what was found instead; a spec passes by coming to its
// end. A spec begun `from` an opening of its folder (OR-5760) takes its company, unless it says its own, and its plays.
export interface SpecGround {
  campaign: string; walks: Record<string, string[]>; file: string; openings?: Record<string, SpecOpening>;
  // How the journey is begun, where the runner keeps what specs begun alike share (the adventures' runner:
  // Kept.journey, OR-9510); begun afresh otherwise.
  start?: (campaign: string, seed: string, options: Parameters<typeof Journey.start>[2]) => Promise<Journey>;
}
export class SpecPlay {
  // Each measure's figure as it was marked.
  private readonly marks = new Map<string, number>();
  // Where the page stood when it was marked (Mark page.), for the words told since.
  private since = 0;
  // Whether the spec has said how its checks come out (Roll pass., Roll fail.); and, where it has not, each step the
  // die decided, said where a claim after it fails: two authors hunted for a seed with Roll in the language (OR-13550).
  private die: 'pass' | 'fail' | 'free' = 'free';
  private readonly diced: string[] = [];
  private constructor(readonly spec: AdventureSpec, readonly ground: SpecGround, readonly journey: Journey) {}
  static async run(spec: AdventureSpec, ground: SpecGround): Promise<Journey> {
    // A company of its own, where it says one: each member named by calling and place (warrior0, cleric1).
    const opening = spec.from.map(f => ground.openings?.[f]).find(o => o?.party);
    const party = (spec.party ?? opening?.party)?.map((m, i) => ({ name: `${m.classId}${i}`, raceId: m.raceId,
      classId: m.classId, ...m.level !== undefined ? { level: m.level } : {},
      ...m.backgroundId ? { backgroundId: m.backgroundId } : {} }));
    const options = party ? { party } : {};
    return SpecPlay.on(spec, ground, await (ground.start ? ground.start(ground.campaign, spec.seed, options)
      : Journey.start(ground.campaign, spec.seed, options)));
  }
  // A spec's openings, walks and statements played on a journey already begun.
  static async on(spec: AdventureSpec, ground: SpecGround, journey: Journey): Promise<Journey> {
    const play = new SpecPlay(spec, ground, journey);
    for (const f of spec.from) {
      const begun = ground.openings?.[f];
      if (!begun) { await play.journey.play(...play.walk(f)); continue; }
      for (const step of begun.steps) { await play.step(step); }
    }
    // A spec that claims nothing told reads no page: its own steps' pages are built only if read (Journey.pagesAre,
    // OR-9510), its walks' kept as every spec's are, so that specs begun alike still share them (Kept.journey).
    if (!play.reads()) { play.journey.pagesAre('read'); }
    for (const step of spec.steps) { await play.step(step); }
    return play.journey;
  }
  // Whether anything it says reads a page: a claim of what was told, or a mark of the page to read one from.
  private reads(): boolean {
    const begun = this.spec.from.flatMap(f => this.ground.openings?.[f]?.steps ?? []);
    return [...begun, ...this.spec.steps].some(s => s.kind === 'page' || (s.kind === 'expect' && s.claim.kind === 'told'));
  }
  private walk(name: string): string[] {
    const steps = this.ground.walks[name];
    if (!steps) { throw this.failure(`no walk is called ${name} in its fixtures`); }
    return steps;
  }
  private async step(step: SpecStep): Promise<void> {
    const j = this.journey;
    switch (step.kind) {
      case 'play': await this.rolled(step.moves.flatMap(m => 'walk' in m ? this.walk(m.walk) : [m.step])); return;
      case 'fight': await j.fight(step.step); return;
      case 'roll': this.die = step.die; j.roll(step.die === 'free' ? undefined : step.die); return;
      case 'coin': j.coin(step.amount); return;
      case 'mark': this.marks.set(SpecPlay.key(step), this.measure(step)); return;
      case 'given':
        if (step.value === undefined) { j.assert(step.name, ...step.args); return; }
        j.set(step.name, step.value, ...step.args);
        return;
      case 'put': SpecPlay.put(j, step.who, step.place); return;
      case 'give': j.give(step.item, step.to); return;
      case 'page': this.since = j.taken.length; return;
      case 'expect': this.claim(step.claim); return;
    }
    // A statement this player does not know is a failure, never a pass.
    throw this.failure(`no statement ${(step as { kind: string }).kind}`);
  }
  // Steps played, and whichever of them the die decided kept to be told of; a step that cannot be taken says so too.
  private async rolled(steps: string[]): Promise<void> {
    const from = this.journey.taken.length;
    try { await this.journey.play(...steps); } catch (e) {
      this.dice(from);
      throw this.diced.length ? this.failure((e as Error).message) : e;
    }
    this.dice(from);
  }
  private dice(from: number): void {
    if (this.die !== 'free') { return; }
    for (const t of this.journey.taken.slice(from)) {
      const c = t.event?.combat.find(e => e.type === 'check');
      if (c && !c.unrolled) { this.diced.push(`"${t.label}" (${c.skill}: it ${c.success ? 'passed' : 'failed'})`); }
    }
  }
  // What is to be written where the die had the say of how it went.
  private byDie(): string {
    return this.diced.length ? `\n  the die decided ${this.diced.join(', ')}; write "Roll pass." or "Roll fail." before it to`
      + ' say how it comes out, whatever the seed' : '';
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
        const said = SpecPlay.straight(claim.once ? j.page : this.told(claim.since ? this.since : 0));
        const times = SpecPlay.times(said, SpecPlay.straight(claim.words));
        if (claim.once ? times !== 1 : (times > 0) !== claim.told) {
          throw this.failure(`"${claim.words}" is told ${times} times${claim.since ? ' since the mark' : ''}; the page told:\n${
            this.told(claim.since ? this.since : 0).slice(-1500)}`);
        }
        return;
      }
      case 'measure': {
        const figure = this.measure(claim), mark = this.marks.get(SpecPlay.key(claim));
        if (claim.change && mark === undefined) { throw this.failure(`${SpecPlay.key(claim)} was never marked`); }
        const want = !claim.change ? claim.value : mark! + (claim.change === 'more' ? claim.value : -claim.value);
        if (!SpecPlay.bound(figure, claim.bound, want)) {
          throw this.failure(`${SpecPlay.key(claim)} is ${figure}, not ${claim.bound ?? ''}${claim.bound ? ' ' : ''}${want}`);
        }
        return;
      }
      case 'choices': {
        const n = j.matches(claim.label).length;
        if (n !== claim.count) {
          throw this.failure(`${n} choices "${claim.label}", not ${claim.count}; the page offers: ${j.choices().map(c => c.label).join(' | ')}`);
        }
        return;
      }
      case 'asked': {
        // The warning a grave act asked before it was done: the last step's.
        const grave = SpecPlay.straight(j.taken.at(-1)?.grave ?? '');
        if (!grave.includes(SpecPlay.straight(claim.words))) {
          throw this.failure(`the last step asked ${grave ? `"${grave}"` : 'nothing'}, not "${claim.words}"`);
        }
        return;
      }
      case 'holds':
        if (!j.check(claim.written)) { throw this.failure(`${claim.written} does not hold (the company is at ${j.at('party')})`); }
        return;
    }
    throw this.failure(`no claim ${(claim as { kind: string }).kind}`);
  }
  // What the player was told: each step's page, and the words the module wrote for it (since a step, if one is given).
  private told(from = 0): string { return this.journey.taken.slice(from).map(t => `[${t.label}] ${t.page} ${t.told}`).join('\n'); }
  // Someone set down somewhere, and where it is the company, the place's darkness lifted (Put: the room's contents
  // tested, not the way to it, as the old specs' Placed.at set it).
  private static put(j: Journey, who: string, place: string): void {
    j.put(who, place);
    const world = j.campaign.world, at = world.one('at', 'party');
    if (who !== 'party' || !at || !world.module.relations.some(r => r.name === 'unlit')) { return; }
    if (world.test(ModuleWriter.call('unlit', at))) {
      j.campaign.commitWorld(world.apply([{ kind: 'retract', call: ModuleWriter.call('unlit', at) }]));
    }
  }
  // A measure's figure: `minutes` alone is the clock's, in minutes (the watch's ten and the readout's own).
  private measure(m: { name: string; args: string[] }): number {
    return m.name === 'minutes' && !m.args.length ? this.journey.minutes() : this.journey.measure(m.name, ...m.args);
  }
  private static bound(figure: number, bound: Bound | undefined, want: number): boolean {
    switch (bound) {
      case '>=': return figure >= want;
      case '<=': return figure <= want;
      case '>': return figure > want;
      case '<': return figure < want;
      case '!=': return figure !== want;
      default: return figure === want;
    }
  }
  private static key(m: { name: string; args: string[] }): string { return `${m.name}(${m.args.join(', ')})`; }
  private static times(text: string, words: string): number { return words ? text.split(words).length - 1 : 0; }
  private failure(message: string): Error {
    return new Error(`${this.ground.file}:${this.spec.line}: ${this.spec.id}: ${message}${this.byDie()}`);
  }
  // Curled quotes read as straight ones, as a journey's steps read them.
  private static straight(text: string): string { return text.replace(/[‘’]/g, '\'').replace(/[“”]/g, '"'); }
}
