import { KyrObservations } from 'kyr-lang';
import { Nearby } from '../campaign/nearby';
import { ActionSchemas } from '../campaign/action-schemas';
import { Sentences } from '../presentation/sentences';
import { CampaignLint } from './campaign-lint';
import { Endings, ModuleWriter, WorldMade, type Change, type Module, type Predicate, Situations, Consequence } from 'kyr-lang';
import { LintSource } from './lint-source';
import { CampaignTick } from '../campaign/campaign-tick'; import { Cast } from '../campaign/cast';
import { CompanionAudit } from './companion-audit';

// What an author would want to know of a campaign and is not told by its play (the Grand Tour's friction X06, X15 and
// X17): a tame one's own greeting said on arrival, a first place with nothing said of it, a module that gives the
// company nothing to grow by.

export class AuthorLint {
  // What a whole adventure, one with an ending, should have: a first place said, and something to grow by.
  static run(lint: CampaignLint) {
    this.greetings(lint); this.lowered(lint); this.walkers(lint); this.placesAt(lint); this.aliases(lint);
    this.goods(lint); this.unbound(lint); this.scenery(lint); this.untried(lint); this.latched(lint);
    this.nearWay(lint); this.unheard(lint); this.untied(lint); this.neverThere(lint); this.unpaid(lint);
    this.everywhere(lint); this.situations(lint); this.pitch(lint);
    this.inert(lint); CompanionAudit.run(lint);
    if (lint.module.entities.some(e => e.type === 'ending')) { this.opening(lint); this.growth(lint); }
  }
  // A campaign whose pitch is the words `bin/kyrie new` gave it.
  static pitch(lint: CampaignLint) {
    if (LintSource.pitchIsBlank(lint.path)) {
      lint.add('advice', 'pitch', `its pitch is still the template's own ("${LintSource.blankPitch}"): say in two or `
        + 'three sentences what is happening there and to whom');
    }
  }
  // A Situation with no turn, no core, or an incident nothing can resolve (AU-55's first check, see Situations.lint).
  static situations(lint: CampaignLint) {
    for (const said of Situations.lint(lint.module)) { lint.add('warning', 'situation', said); }
  }
  // An act that changes nothing anything asks after (AU-56, see Consequence): its words only, a fact nobody reads, or
  // one only its own condition reads. Advice: a few set-pieces are the author's (sitting with the seals); the census's
  // ratchet (test/small/inert-acts) counts them. Topics are counted there, not told here: what is said is their own.
  static inert(lint: CampaignLint) {
    const said = { words: 'does nothing but tell its words', unread: 'writes only what nothing asks after',
      self: 'writes only what its own condition asks' };
    for (const x of Consequence.census(lint.module).filter(a => !a.topic)) {
      lint.add('advice', 'inert', `${LintSource.at(lint.path, x.id, 'Action')}Action ${x.id} ${said[x.why]}`
        + `${x.writes.length ? ` (${x.writes.join(', ')})` : ''}: let a rule, an aim or a later act read what it does, `
        + 'if it is not a set-piece');
    }
  }
  // An act that lowers a measure, not a price, with nothing that asks how much there is: below nothing, it is not
  // offered at all, and nobody says why (the Third Night's friction 1, Let One Remember's B2). A rule's count stops at
  // nothing; a price not met rightly keeps the act from being offered.
  static lowered(lint: CampaignLint) {
    for (const a of lint.module.actions.filter(x => x.id.includes('__'))) {
      const asked = JSON.stringify(a.requires);
      for (const c of a.success) {
        if (c.kind !== 'decrease' || c.toNothing || c.call.name === 'quantity') { continue; }
        if (asked.includes(`"name":"${c.call.name}"`) || JSON.stringify(c.value) === '{"kind":"number","value":0}') { continue; }
        lint.add('advice', 'lowered', `Action ${a.id} lowers ${c.call.name} without asking how much there is: below `
          + 'nothing it is not offered at all; write `Decrease … by … or to nothing`, or ask for enough in its condition');
      }
    }
  }
  // An act or topic that takes coin (or any count) from someone other than the one who acts, without asking that they
  // have it, is never offered where they have less and nothing gives them more, and nothing says why (the Kyr
  // requests' R43: an innkeeper paying eight he has not got). `… or to nothing`, or asking it, is the author's choice.
  static unpaid(lint: CampaignLint) {
    const world = lint.world, company = lint.session.campaign.playerActor;
    const given = JSON.stringify([lint.module.actions, lint.module.rules ?? [], lint.module.initial]);
    for (const a of lint.module.actions.filter(x => x.id.includes('__'))) {
      const asked = JSON.stringify(a.requires), own = new Set((a.parameters ?? []).map(p => p.name));
      for (const c of a.success) {
        if (c.kind !== 'decrease' || c.toNothing || c.call.name !== 'quantity') { continue; }
        const [who, what] = c.call.args as [string, string];
        if (own.has(who) || who === company || asked.includes(`"name":"quantity","args":["${who}"`)) { continue; }
        const has = world.number(c.call), takes = world.number(c.value);
        // (Nor one given to them in play: the Book of Faces' Rill, paid forty for her boat, sells it back for one.)
        if (has >= takes || given.includes(`"kind":"increase","call":${JSON.stringify(c.call)}`)) { continue; }
        lint.add('warning', 'unpaid', `${a.topic ? 'Topic' : 'Action'} ${a.id} takes ${takes} ${what} from ${who}, who `
          + `has ${has}: it is not offered while they have less; ask quantity(${who}, ${what}) >= ${takes}, or write `
          + '`Decrease … or to nothing`');
      }
    }
  }
  // A rule that teaches by being heard at a place, written `once`, uses itself up wherever the company is: heard on
  // the roof while the company is down in the cisterns, what it teaches is lost for good (the Book of Faces' cisterns
  // 10, BOF-27: the falcon's dawn stoop). Latched on what it teaches it waits to be heard; one that asks for the
  // company where it is heard, or is anchored within an area (which waits for it), is left alone.
  static latched(lint: CampaignLint) {
    const company = lint.session.campaign.playerActor;
    for (const r of company ? lint.module.rules ?? [] : []) {
      const once = r.effects.some(c => c.kind === 'assert' && c.call.name === `${r.id}_once` && !c.call.args.length);
      const waits = r.anchor === 'within' || !r.place || CampaignLint.asksWhere(r.when, company!, r.place);
      if (!r.teaches || !once || waits) { continue; }
      lint.add('advice', 'latched', `${r.id} teaches ${r.teaches} heard at ${r.place}, once, wherever the company is: `
        + `away, what it teaches is lost; latch it on not knows(${company}, ${r.teaches}) instead, or ask at(${company}, `
        + `${r.place})`);
    }
  }
  // A rule's words with no anchor are heard wherever the company is: one that waits on someone or something being in a
  // room, and asks nothing of the company, tells what happens there to a company anywhere (NP-02: a judge closing his
  // ledger at the bakehouse, told in a taproom across the town). Advice: news meant to reach everywhere is meant.
  static unheard(lint: CampaignLint) {
    const company = lint.session.campaign.playerActor, byId = new Map(lint.module.entities.map(e => [e.id, e]));
    for (const r of company ? (lint.module.rules ?? []).filter(x => x.say && !x.place && !x.id.endsWith('_once')) : []) {
      const calls: { name: string; args: string[] }[] = [];
      ModuleWriter.conditionCalls(r.when, call => { calls.push(call); return call; });
      if (calls.some(c => c.args.includes(company!) || c.args.includes('actor'))) { continue; }
      const held = AuthorLint.held(r.when).find(c => c.name === 'at' && c.args.length === 2
        && ['group', 'thing', 'scenery'].includes(byId.get(c.args[0]!)?.type ?? '')
        && byId.get(c.args[1]!)?.space?.kind === 'room');
      if (!held) { continue; }
      lint.add('advice', 'unheard', `${r.id} says what happens with ${held.args[0]} at ${held.args[1]}, and is heard `
        + `wherever the company is: write it at ${held.args[1]} (or near ${held.args[0]}), or heard at it, if not meant`);
    }
  }
  // A telling rule of a module's own with no anchor is heard wherever the company is (AU-36, The Warm Wall's friction:
  // the heard-anywhere form passed its tests silently, found only by reading the page): each one said, as advice, so
  // that verify can count them. Not the shared rules' (the world's own news), nor the lines told as the book closes
  // (upkeep), which are for wherever the company is; nor one whose condition holds the company somewhere (at, near,
  // within): "when at(party, square)" is heard in the square (the author's path's Mary, humming at the well); nor one
  // that waits on the company itself (what it knows, carries or is with: CampaignTick.waitsOnCompany), said to the
  // company that did what it answers. What is left is what a story held back would not say where it is not
  // (PendingPlacements.unfit, OR-1821), and its census. Nor a chapter's words or an ending's (each a rule named as
  // its heading or its ending is): they are told of the whole story and have no place to be anchored at (AU-59).
  static everywhere(lint: CampaignLint) {
    const company = lint.session.campaign.playerActor;
    const whole = new Set(lint.module.entities.filter(e => e.type === 'heading' || e.type === 'ending').map(e => e.id));
    for (const r of (lint.module.rules ?? []).filter(x => x.id.includes('__') && !whole.has(x.id)
      && !Endings.besidesOf(x.id, whole) && !this.placed(x.when, company)
      && CampaignTick.heardAnywhere(lint.module, x))) {
      lint.add('advice', 'everywhere', `${r.id} says "${r.say!.slice(0, 50)}${r.say!.length > 50 ? '…' : ''}" `
        + 'wherever the company is: anchor it (at, near, within) if it is not news for everywhere');
    }
  }
  // An act asked where the one who acts stands (at(actor, site)) and of a thing's state, that never asks the thing be
  // there: offered in every room the company stands in (the Numbered House's R26: "Turn the ring one notch" at the
  // Landing, the ring's drawer three rooms off). Left alone, as asked where in another way: a site its condition asks
  // anything more of, and one who acts asked anything more than able(actor) and company(actor) (at(actor, gullet),
  // inWing(actor), distinct(actor, torold) in a topic whose Torold is at the site), in any branch of an "or".
  static untied(lint: CampaignLint) {
    const things = new Set(lint.module.entities.filter(e => ['thing', 'scenery'].includes(e.type)).map(e => e.id));
    for (const a of lint.module.actions.filter(x => x.id.includes('__') && !x.schema)) {
      const held = this.held(a.requires), asked = this.asked(a.requires);
      const names = new Set((a.parameters ?? []).map(p => p.name).concat('actor'));
      for (const site of (a.parameters ?? []).filter(p => p.type === 'place').map(p => p.name)) {
        const stands = asked.filter(c => c.name === 'at' && names.has(c.args[0]!) && c.args[1] === site);
        const more = asked.filter(c => !stands.includes(c) && !['able', 'company'].includes(c.name)
          && c.args.some(x => names.has(x)));
        if (!stands.length || more.length) { continue; }
        const stated = held.filter(c => c.name === 'state' && things.has(c.args[0]!)).map(c => c.args[0]!);
        for (const thing of new Set(stated)) {
          lint.add('advice', 'untied', `${LintSource.at(lint.path, a.id, 'Action')}Action ${a.id} asks the state of `
            + `${thing} and where the one who acts stands, but never that ${thing} is at ${site}: it is offered in `
            + `every room; ask at(${thing}, ${site}) too`);
        }
      }
    }
  }
  // A rule that asks where someone is (at(x, ?p)), of one declared nowhere whom nothing ever puts anywhere (no Arrives,
  // no Bring, no Assert at(x, …)): it never holds, so it never happens (the Gathering's R86: twenty-three first moves
  // written to move someone not yet in the story). Assert their new place, and retract nothing: at is exclusive.
  static neverThere(lint: CampaignLint) {
    const company = lint.session.campaign.playerActor, rules = lint.module.rules ?? [];
    const nowhere = lint.module.entities.filter(e => e.type === 'group' && e.id.includes('__') && e.id !== company
      && !lint.world.one('at', e.id)).map(e => e.id);
    const puts = this.puts(lint.module), never = nowhere.filter(x => !this.places(puts, x));
    for (const r of rules.filter(x => x.id.includes('__'))) {
      for (const x of never.filter(n => this.asksAt(r.when, n))) {
        lint.add('advice', 'never-there', `${LintSource.at(lint.path, r.id, 'Rule')}${r.id} asks at(${x}, ?…), but `
          + `${x} is nowhere and nothing puts them anywhere: it never happens; to bring them in, assert their place `
          + '(Assert at(…)) without asking where they were, or give them `Arrives at … when …`');
      }
    }
  }
  // Whether a condition asks where someone is, wherever that be (or anywhere in particular, too).
  private static asksAt(when: Predicate, x: string, anywhere = false): boolean {
    return this.held(when).some(c => c.name === 'at' && c.args[0] === x && (anywhere || c.args[1]!.startsWith('?')));
  }
  // Whether anything puts someone somewhere: there, or brought (see Bringing). What does only once they are somewhere
  // does not: an act asking at(x, reed_marsh), a rule its own at(x, ?p).
  private static places(puts: readonly { who: string; when?: Predicate }[], x: string): boolean {
    return puts.some(p => p.who === x && !(p.when && this.asksAt(p.when, x, true)));
  }
  // Each change of a module that puts somebody somewhere, and on what condition: read once, for everyone asked of.
  private static puts(m: Module): { who: string; when?: Predicate }[] {
    const each: { changes: readonly Change[]; when?: Predicate }[] = [{ changes: m.initial },
      ...(m.rules ?? []).map(r => ({ changes: r.effects, when: r.when })),
      ...m.actions.map(a => ({ changes: WorldMade.written([...a.success, ...a.failure]), when: a.requires }))];
    return each.flatMap(({ changes, when }) => changes.flatMap(c => c.kind === 'assert'
      && ['at', 'bringing'].includes(c.call.name) ? [{ who: c.call.args[0]!, ...when ? { when } : {} }] : []));
  }
  // The calls a condition asks in any of its branches, not under a "not".
  private static asked(p: Predicate): { name: string; args: string[] }[] {
    if (p.kind === 'call') { return [p]; }
    return p.kind === 'and' || p.kind === 'or' ? [...this.asked(p.left), ...this.asked(p.right)] : [];
  }
  // The calls a condition needs to hold, not under a "not".
  private static placed(when: Predicate, company?: string): boolean {
    return this.held(when).some(c => ['at', 'near', 'within'].includes(c.name) && c.args[0] === company);
  }
  private static held(p: Predicate): { name: string; args: string[] }[] {
    if (p.kind === 'call') { return [p]; }
    return p.kind === 'and' ? [...this.held(p.left), ...this.held(p.right)] : [];
  }
  // A line `near` a thing that stands on a way is never told: a thing on a way is at neither end of it, so nothing is
  // near it there (the Book of Faces' cisterns 5, BOF-26). `Observe … beside <way> from <end>` says it at an end.
  static nearWay(lint: CampaignLint) {
    const world = lint.session.campaign.world, passages = new Set(lint.module.entities.filter(e => e.type === 'passage')
      .map(e => e.id));
    const onWay = new Set(world.related('on').filter(r => passages.has(r.args[1]!)).map(r => r.args[0]!));
    for (const o of (lint.module.observations ?? []).filter(x => x.anchor === 'near' && !x.id.endsWith('__why'))) {
      if (!o.id.includes('__') || !onWay.has(o.place)) { continue; }
      lint.add('advice', 'near-way', `Observe ${o.id} is near ${o.place}, which stands on a way: it is never told; write `
        + '`Observe … beside <the way> from <an end>` to say it at one end');
    }
  }
  // A pursuit that seeks somewhere for someone who cannot go: never taken up, and nothing says so (Quittance's friction
  // 5: two authors wrote schedules as rules that moved people instead).
  static walkers(lint: CampaignLint) {
    const can = new Map(lint.session.campaign.actors.map(a => [a.id, a.actions]));
    // (Not a profession's routine, the cast's own, which keeps one at their post: Cast.professions.)
    for (const p of (lint.module.pursuits ?? []).filter(x => JSON.stringify(x.target).includes('"name":"at"')
      && !Cast.trade(x))) {
      const actions = can.get(p.actor);
      if (actions && !actions.some(a => a === 'go' || a.endsWith('__go'))) {
        lint.add('warning', 'pursuit', `${p.id} seeks somewhere for ${p.actor}, who cannot go there: give them \`Uses go.\``);
      }
    }
  }
  // at(<a place>, …) asks whether a place stands at another, which is never so (Quittance's friction 6): where the
  // company is, is at(actor, the_place).
  static placesAt(lint: CampaignLint) {
    const places = new Set(lint.module.entities.filter(e => e.type === 'place').map(e => e.id));
    const asked = [...lint.module.actions.map(a => [a.schema ?? a.id, a.requires] as const),
      ...(lint.module.rules ?? []).map(r => [r.id, r.when] as const)];
    for (const [id, when] of asked) {
      for (const m of JSON.stringify(when ?? null).matchAll(/"name":"at","args":\["([^"]+)"/g)) {
        if (!places.has(m[1]!)) { continue; }
        lint.add('warning', 'at', `${id} asks at(${m[1]}, …), which is never so: a place is not at anything; `
          + `ask at(actor, ${m[1]})`);
      }
    }
  }
  // Someone known as their own name until something holds never changes name (the Quiet in the Sky's 7).
  static aliases(lint: CampaignLint) {
    for (const e of lint.module.entities.filter(x => x.id.includes('__'))) {
      const same = [...(e.roles ?? []).map(r => r.name), e.alias?.name].filter(n => n === e.name);
      if (same.length) {
        lint.add('advice', 'alias', `${e.id} is known as "${e.name}", their own name, until it changes: they never change name`);
      }
    }
  }
  // Holding a good (rations, coin) is never true: a good is counted, not carried (Fair Weather's 11).
  static goods(lint: CampaignLint) {
    const goods = new Set(lint.module.entities.filter(e => e.type === 'good').map(e => e.id));
    const held = [...JSON.stringify([lint.module.actions.filter(a => a.id.includes('__')).map(a => a.requires),
      (lint.module.rules ?? []).filter(r => r.id.includes('__')).map(r => r.when)])
      .matchAll(/"name":"holding","args":\["[^"]*","([^"]+)"\]/g)].map(m => m[1]!).filter(g => goods.has(g));
    for (const g of new Set(held)) {
      lint.add('warning', 'good', `holding(…, ${g}) is never true: ${g} is a good, counted by quantity(…, ${g}) >= 1`);
    }
  }
  // A parameter its condition never names is offered for every one of its type in the world: one choice for each
  // place there is (Half the Hive's 10). Not one its label names, which is a choice among them meant ("Cast the
  // Lampoon as {form}": the Book of Faces' three shapes).
  static unbound(lint: CampaignLint) {
    for (const a of lint.module.actions.filter(x => x.id.includes('__') && !x.schema && !CampaignLint.never(x.requires))) {
      const asked = JSON.stringify(a.requires), shown = ActionSchemas.placeholders(a.name);
      for (const p of (a.parameters ?? []).filter(x => !asked.includes(`"${x.name}"`) && !shown.includes(x.name))) {
        lint.add('warning', 'unbound', `Action ${a.id}: nothing in its condition names ${p.name}, so it is offered `
          + `once for every ${p.type} in the world; ask it (at(actor, ${p.name}), …)`);
      }
    }
  }
  // Scenery the place's own first sentence is about, that nothing offers to look at (the Lull's friction 7: the chief
  // thing in a room could not be examined): it can be, with `Tries looking.`
  static scenery(lint: CampaignLint) {
    const tried = new Set(lint.relations('suits').map(r => r.args[0]!));
    for (const e of lint.module.entities.filter(x => x.type === 'scenery' && x.id.includes('__') && !tried.has(x.id))) {
      const at = lint.world.one('at', e.id), noun = e.name.replace(/^(the|a|an) /i, '').toLowerCase();
      const first = (lint.module.observations ?? []).find(o => o.place === at && !o.aspect)?.text ?? '';
      if (noun && Sentences.first(first).toLowerCase().includes(noun)) {
        lint.add('advice', 'scenery', `${e.id} is what ${at}'s first sentence is about, and cannot be looked at: `
          + 'give it `Tries looking.`');
      }
    }
  }
  // A rule or line that waits on a try the thing is never offered (Quittance's bg 12, QTC-A11: tried(x, prying) of a
  // thing with no `Tries prying`, which no one can ever do).
  static untried(lint: CampaignLint) {
    const suits = new Set(lint.relations('suits').map(r => `${r.args[0]}\u0000${r.args[1]}`));
    const waits = [...(lint.module.rules ?? []).map(r => [r.id, r.when] as const),
      ...(lint.module.observations ?? []).map(o => [o.id, o.when] as const)];
    for (const [id, when] of waits.filter(([w]) => w.includes('__'))) {
      const asked = [...JSON.stringify(when ?? null).matchAll(/"name":"tried","args":\["([^"?]+)","([^"?]+)"\]/g)];
      // (One of several tries of a thing offered is enough: prodded or pried or pushed, Half the Hive's heart.)
      for (const m of asked.filter(x => !asked.some(y => y[1] === x[1] && suits.has(`${y[1]}\u0000${y[2]}`)))) {
        lint.add('warning', 'tried', `${id} waits on tried(${m[1]}, ${m[2]}), a try ${m[1]} is never offered: `
          + `give it \`Tries ${m[2]}.\``);
      }
    }
  }
  // A tame creature greets whoever comes (temper_greets), so its Greets is said on arrival, not to the first Talk.
  static greetings(lint: CampaignLint) {
    const tame = new Set(lint.relations('temperament').filter(r => r.args[1] === 'temper_tame').map(r => r.args[0]!));
    for (const r of lint.relations('greeting').filter(g => tame.has(g.args[0]!))) {
      lint.add('advice', 'greeting', `${r.args[0]} is tame: its Greets is said as soon as the company comes to it, and `
        + 'the first Talk to it answers with its Greets again');
    }
  }
  // The place the company begins in, with nothing it can see said of it.
  static opening(lint: CampaignLint) {
    const player = lint.session.campaign.playerActor, at = player && lint.world.one('at', player);
    if (!player || !at) { return; }
    const own = KyrObservations.read(lint.world, player, false, Nearby)
      .filter(o => (lint.module.observations ?? []).some(d => d.id === o.id.split('@')[0] && d.place === at));
    if (!own.length) { lint.add('warning', 'opening', `${at}, where the company begins, has nothing said of it that holds at the start`); }
  }
  // No milestone, so the company grows only by what it kills.
  static growth(lint: CampaignLint) {
    if (lint.module.entities.some(e => e.type === 'milestone')) { return; }
    const peaceable = new Set(lint.relations('peaceable').map(r => r.args[0]!));
    const foes = lint.module.entities.filter(e => e.type === 'group' && !peaceable.has(e.id)
      && e.id !== lint.session.campaign.playerActor).length;
    lint.add('advice', 'growth', `no Milestone: the company grows only by fighting (${foes} not peaceable); `
      + 'give what it resolves its worth (`Milestone id "title" worth N when …`)');
  }
}
