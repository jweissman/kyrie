import { type Objective, type Operator, type Predicate, type World, ModuleWriter } from 'kyr-lang';
import { BeyondEdge } from './beyond-edge';
import { ContestedOpening } from './contested-opening';
import { InstalledBy } from '../installed-by';
import { Process } from './process';
import { LeadAims } from './lead-aims';
import { ProcessMemo } from './process-memo';
import { ProcessAsks } from './process-asks';
import { ProcessEnds } from './process-ends';
import { ProcessNeeds } from './process-needs';
import { ProcessRecords } from './process-records';
import type { ProcessSource, ProcessView } from './process-view';
import { Troubles } from './troubles';

// The one door to a campaign's processes (OR-10374): the aims its company holds, any aim by its declaration or its id,
// and the situations its modules declare, each as it stands.
export class Processes {
  static of(campaign: ProcessSource, aim: Objective): ProcessView { return new Process(campaign, aim); }
  static find(campaign: ProcessSource, id: string): ProcessView | undefined {
    const aim = campaign.module.objectives?.find(o => o.id === id);
    return aim ? this.of(campaign, aim) : this.situations(campaign).find(s => s.id === id);
  }
  // The aims held: those whose condition holds, but for one that lies wholly past the edge of the hex before the map of
  // the land is had (BeyondEdge). In a contested opening only its own, its drama (ContestedOpening): the
  // origin's errand waits for the town. And one that says only whom to ask, where no other is held (LeadAims).
  // Worked out once for a world and its aims (asked some thirty times a turn on the golden walk, by the screen, the
  // glance and the talk alike). What it read (each aim's condition) noted again wherever it is used again (WorldMemo):
  // a journey's part kept by the aims held had read none of them.
  static held(campaign: ProcessSource): ProcessView[] { return this.aims(campaign).map(o => this.of(campaign, o)); }
  // The same, as their authors declared them.
  static aims(campaign: ProcessSource): readonly Objective[] {
    return ProcessMemo.once(campaign, 'held', () =>
      LeadAims.yielded(campaign,
        this.near(campaign, (campaign.module.objectives ?? []).filter(o => campaign.world.test(o.when)))));
  }
  private static near(campaign: ProcessSource, aims: readonly Objective[]): readonly Objective[] {
    const own = ContestedOpening.installed(campaign)?.id, beyond = BeyondEdge.of(campaign);
    return aims.filter(o => (!own || InstalledBy.of(o) === own) && !beyond?.holds(this.of(campaign, o)));
  }
  // The aims the company would hold by learning any one of these facts: each waits on that, and on nothing else that is
  // not so already (OR-11795).
  static opened(campaign: ProcessSource, facts: readonly string[]): readonly Objective[] {
    const w = campaign.world, by = this.waiting(campaign, 'knows');
    return LeadAims.yielded(campaign, this.near(campaign, facts.flatMap(f => by.get(f) ?? [])
      .filter(x => !w.test(x.aim.when) && x.rest.every(p => w.test(p))).map(x => x.aim)), this.aims(campaign));
  }
  // The aims the company may choose of what it knows, each by the fact (seeks: DR-541): held once it does, and never
  // for having been told. near: whether it could be held as things stand (BeyondEdge).
  static sought(campaign: ProcessSource): { fact: string; aim: Objective; near: boolean }[] {
    const w = campaign.world, by = this.waiting(campaign, 'seeks');
    const open = !by.size ? [] : w.related('knows', campaign.playerActor ?? 'party').map(r => r.args[1]!)
      .flatMap(fact => (by.get(fact) ?? []).filter(x => !w.test(x.aim.when) && x.rest.every(p => w.test(p)))
        .map(({ aim }) => ({ fact, aim })));
    const near = new Set(this.near(campaign, open.map(x => x.aim)));
    return open.map(x => ({ ...x, near: near.has(x.aim) }));
  }
  // The troubles of the country an aim rests on, brought up unasked, and gone to see about by nobody since.
  static unsought(campaign: ProcessSource, aim: Objective): string[] { return Troubles.unsought(campaign, aim); }
  // The world once an aim is chosen of those that may be, or of a trouble brought up: what it is of is gone to see
  // about from then (seeks). None, for any other aim: nothing is changed by choosing it.
  static choose(campaign: ProcessSource, id: string): World | undefined {
    const asked = this.sought(campaign).filter(s => s.aim.id === id && s.near).map(s => s.fact);
    const held = asked.length ? undefined : this.aims(campaign).find(o => o.id === id);
    const facts = held ? this.unsought(campaign, held) : asked;
    return !facts.length ? undefined : campaign.world.apply(facts.map(f => ({ kind: 'assert' as const,
      call: ModuleWriter.call('seeks', campaign.playerActor ?? 'party', f) })));
  }
  // The troubles brought up unasked that the company has not taken up, nor been asked of again (OR-14075): told of by
  // somebody, and not only come upon (the room of glass, seen from the edge of the woods by itself).
  static passedBy(campaign: ProcessSource): string[] {
    const { world: w, playerActor: who = 'party' } = campaign;
    const told = w.relates('askAgain') && w.relates('toldBy') ? w.related('toldBy', who).map(r => r.args[2]!) : [];
    const facts = !told.length ? [] : this.aims(campaign).flatMap(o => this.unsought(campaign, o));
    return [...new Set(facts)].filter(f => told.includes(f)
      && !['askAgain', 'remindedOf'].some(r => w.test(ModuleWriter.call(r, who, f))));
  }
  // The world once the errand that some of them were put off for has ended (askAgain): whoever told of each brings it
  // up once more, and never a third time (data/rules/bonds.kyr). None, where each has been gone back to since.
  static again(campaign: ProcessSource, facts: readonly string[]): World | undefined {
    const still = facts.length ? this.passedBy(campaign).filter(f => facts.includes(f)) : [];
    return !still.length ? undefined : campaign.world.apply(still.map(f => ({ kind: 'assert' as const,
      call: ModuleWriter.call('askAgain', campaign.playerActor ?? 'party', f) })));
  }
  // Every aim by each fact it waits on the company knowing, or going to see about, with all else it asks.
  private static waiting({ module }: ProcessSource, by: 'knows' | 'seeks'):
    ReadonlyMap<string, { aim: Objective; rest: Predicate[] }[]> {
    return ProcessMemo.of(module, `aims by what the company ${by}`, () => {
      const aims = new Map<string, { aim: Objective; rest: Predicate[] }[]>();
      for (const aim of module.objectives ?? []) {
        const parts = ProcessNeeds.parts(module, aim.when);
        for (const p of parts) {
          if (p.kind !== 'call' || p.name !== by || p.args[0] !== 'party') { continue; }
          aims.set(p.args[1]!, [...aims.get(p.args[1]!) ?? [], { aim, rest: parts.filter(x => x !== p) }]);
        }
      }
      return aims;
    });
  }
  // The aims told of and not held for lying wholly past the edge of the hex (BeyondEdge): none once the map is had.
  static past(campaign: ProcessSource): readonly Objective[] {
    const beyond = BeyondEdge.of(campaign);
    return !beyond ? [] : (campaign.module.objectives ?? []).filter(o => campaign.world.test(o.when)
      && beyond.holds(this.of(campaign, o)));
  }
  // Those of these aims held for knowing a fact that one of so many rules teaches (OR-10865: the sister's pin tells
  // that she went down for the heart of the vein, and the country's aim is to bring it up).
  static taught(campaign: ProcessSource, aims: readonly Objective[], by: (rule: string) => boolean): Objective[] {
    const facts = new Set((campaign.module.rules ?? []).flatMap(r => r.teaches && by(r.id) ? [r.teaches] : []));
    return aims.filter(o => this.rests(o, fact => facts.has(fact)));
  }
  // Those of these aims held for knowing one of the facts another names, now that it is known: what that one was to
  // ask, answered (the debt's to ask a keeper about the woods, and theirs to go up to the stones the keeper told of).
  static answered(campaign: ProcessSource, asked: Objective, aims: readonly Objective[], who: string): Objective[] {
    return this.heard(campaign, aims, who).filter(o => this.rests(o, fact => this.rests(asked, f => f === fact)));
  }
  // Those of these aims held for knowing a thing, as the company does: heard of, and nothing taken on.
  static heard(campaign: ProcessSource, aims: readonly Objective[], who: string): Objective[] {
    return aims.filter(o => this.rests(o, fact => campaign.world.test(ModuleWriter.call('knows', who, fact))));
  }
  private static rests(aim: Objective, on: (fact: string) => boolean): boolean {
    let known = false;
    ModuleWriter.conditionCalls(aim.when, c => { known ||= c.name === 'knows' && on(c.args[1]!); return c; });
    return known;
  }
  // Where whoever goes along to be taken home lives, who knows the way: a shepherd's son untied in the hobs' pens had
  // gone with a company twenty acts, its map open, and no page said where to set out for (OR-11106).
  static homes(world: World, company: string): string[] {
    return world.relates('home') && world.relates('following') ? world.related('home')
      .filter(r => world.test(ModuleWriter.call('following', r.args[0]!, company))).map(r => r.args[1]!) : [];
  }
  // Whether an act, as offered, would bring about one end of a situation the company has come to, that has others.
  static ending(campaign: ProcessSource, action: Operator): boolean { return ProcessEnds.ending(campaign, action); }
  // Whether an aim is to bring a situation to one of its ends, whichever the company will.
  static choosing(campaign: ProcessSource, aim: Objective): boolean {
    return ProcessEnds.choosing(campaign, this.of(campaign, aim).waitsOn.calls);
  }
  // Where that end stands as the answer to what one who goes with the company has asked of it; none, where it is none.
  static asked(campaign: ProcessSource, action: Operator) { return ProcessAsks.stands(campaign, action); }
  // Who of those who go with the company have asked something of it so far.
  static askers(campaign: ProcessSource): readonly string[] { return ProcessAsks.askers(campaign); }
  // Whether a story, by its installation, is what one of them has asked: its words are the question.
  static asking(campaign: ProcessSource, story: string): boolean { return ProcessAsks.asking(campaign, story); }
  // And who has asked it again, and will not wait much longer.
  static insisting(campaign: ProcessSource): readonly string[] { return ProcessAsks.insisting(campaign); }
  // The story by which somebody still waits on an answer of the company's, and where they asked it.
  static unanswered(campaign: ProcessSource, who: string, offered: readonly Operator[]) {
    return ProcessAsks.unanswered(campaign, who, offered);
  }
  // Who waits on that answer, away from where they asked: it is said to them.
  static awaits(campaign: ProcessSource, action: Operator): string | undefined {
    const at = this.asked(campaign, action);
    return at?.here ? undefined : at?.by;
  }
  // The troubles near where the company stands (Troubles), none in a place that is an adventure's own (story).
  static troubles(campaign: ProcessSource, here: string, story?: string): Troubles {
    return story ? Troubles.none : Troubles.at(campaign, here, this.situations(campaign));
  }
  static situations(campaign: ProcessSource): ProcessView[] {
    return (campaign.module.semantic ?? []).filter(r => r.kind === 'situation')
      .map(r => new Process(campaign, ProcessRecords.aim(campaign, r), r));
  }
}
