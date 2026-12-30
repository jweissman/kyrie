import type { CampaignView } from '../campaign-view';
import type { Call, Operator, Predicate } from 'kyr-lang';
import type { Screen } from './screen-types';
import { AimLeading } from './aim-lead';
import { SiteRest } from './site-rest';
import { Strangers } from './strangers';
import { Knowing } from './knowing';
import { Undertakings } from './undertakings';
import { CompanySenses } from './company-senses';
import { PlayerView, type PlayerSnapshot } from './player-view';
import { PlayerFrame } from './player-frame';
import type { Aspect, Ground, Mark, Signal, Source, Why } from './glance-types';
import { Processes } from '../process';

// What one claim of an indicator stands on (the Atlas epistemology census, 28 November): for each aspect an act is
// drawn with, the knowledge the company has of it and how it came by it, read of the projection (what it perceives,
// remembers, was told or read: Knowing, PlayerView), never of the world as it is. Each reason an aspect comes of
// (Aspects.by, the marks, what an act teaches) has its ground here, or it has none and the claim is the engine's alone.
// A ground's words are what the interface is entitled to say of it, and no more.
export interface Claim {
  choice: string; command?: string; subject?: string; exit?: string; label: string; why?: Why; whys?: Why[];
  aspects: Aspect[]; marks: Mark[]; continues?: true; note?: string;
}
// What the rules read; the projection (Knowing, PlayerView, each kept for the revision) asked only when a claim needs
// it: a fight's frame needs none of it.
export interface GroundsAt { readonly campaign: CampaignView; readonly screen: Screen;
  readonly ops: Map<string, Operator> }
type Made = Omit<Ground, 'aspect'>;
type Known = PlayerSnapshot['knowledge'][number]['source'];
// What a question waits on: a thing known, a place been, somebody's having told how things are.
interface Rest { kind: 'knows' | 'been' | 'told'; on: string }
export class GroundRules {
  static at(campaign: CampaignView, screen: Screen): GroundsAt {
    return { campaign, screen, ops: this.operators(campaign) };
  }
  private static readonly kept = new WeakMap<object, Map<string, Operator>>();
  private static operators(campaign: CampaignView): Map<string, Operator> {
    const m = campaign.module, had = this.kept.get(m);
    if (had) { return had; }
    const out = new Map(m.actions.map(o => [o.id, o]));
    this.kept.set(m, out);
    return out;
  }
  static knowing(at: GroundsAt): Knowing { return Knowing.of(at.campaign); }
  static view(at: GroundsAt): PlayerSnapshot { return PlayerView.observe(at.campaign); }
  static op(at: GroundsAt, command: string | undefined): Operator | undefined {
    return command ? at.ops.get(command.replace(/\(.*$/, '')) : undefined;
  }
  // The ground of one aspect of a claim, or none.
  static of(at: GroundsAt, c: Claim, aspect: Aspect): Ground | undefined {
    const made = this.made(at, c, aspect);
    return made && { aspect, ...made };
  }
  private static made(at: GroundsAt, c: Claim, aspect: Aspect): Made | undefined {
    const whys = c.whys ?? (c.why ? [c.why] : []);
    switch (aspect) {
      case 'undertaking': return this.aim(at, c);
      case 'danger': return this.danger(c.marks, whys);
      case 'exploration': return this.explored(at, c, whys);
      case 'knowledge': return this.learnt(at, c, whys);
      case 'payoff': return this.gained(at, c, whys);
      case 'companionship': return c.subject ? this.companion(at, c.subject) : undefined;
      case 'wonder': return this.courtesy('perception', 'something uncanny before you', 'immediate');
    }
  }
  // The Atlas's courtesy (OR-10744, DR-369): the four grounds that refuse nothing and so prove nothing of what the
  // company knows (anything uncanny before it; whoever may pay it, tell it something or go with it). Said openly, for
  // hiding them would hide most of what there is to ask, and counted apart from what it knows (the honesty census).
  private static courtesy(source: Source, said: string, signal: Signal = 'uncertain'): Made {
    return { source, signal, said, courtesy: true };
  }
  // The aim followed, the company's own choosing (else its own errand, as the opening's charge leads it, or an aim it
  // holds, one about where it stands first): its next step here, or a way toward it; and of one that goes only to look
  // through a site, the room not yet seen (SiteRest.unseen, OR-13521).
  private static aim(at: GroundsAt, c: Claim): Made | undefined {
    const aims = at.screen.aims ?? [], own = aims.find(a => a.followed) ?? aims.find(a => a.own);
    const aim = own ?? aims.find(a => Undertakings.about(at.campaign, a, at.screen.place.id))
      ?? aims.find(a => !a.unasked) ?? aims[0];
    const to = c.continues && c.exit ? at.screen.exits.find(e => e.id === c.exit)?.destination.id : undefined;
    const unseen = to && AimLeading.at(at.campaign, at.screen)?.source === 'deeper'
      ? SiteRest.unseen(at, at.screen.place.id, to) : undefined;
    return aim && { source: 'memory', signal: c.continues ? 'immediate' : 'latent', said: aim.text,
      ...unseen ? { signs: [unseen] } : {},
      ...own ? {} : { held: true } };
  }
  private static readonly marked: Partial<Record<Mark['kind'], [Source, Signal]>> = {
    fight: ['perception', 'immediate'], trap: ['perception', 'immediate'], heard: ['perception', 'distant'],
    lurks: ['perception', 'latent'], warned: ['testimony', 'immediate'] };
  private static danger(marks: readonly Mark[], whys: readonly Why[]): Made | undefined {
    const m = marks.find(x => this.marked[x.kind]);
    if (m) {
      const [source, signal] = this.marked[m.kind]!;
      return { source, signal, said: m.said, ...m.signs ? { signs: m.signs } : {} };
    }
    if (whys.includes('warned')) { return { source: 'testimony', signal: 'immediate', said: 'you were warned' }; }
    return whys.includes('danger') ? { source: 'perception', signal: 'immediate', said: 'a danger before you' }
      : undefined;
  }
  private static readonly ways: Partial<Record<Why, Made>> = {
    unvisited: { source: 'perception', signal: 'immediate', said: 'a way you see and have not taken' },
    deeper: { source: 'perception', signal: 'immediate', said: 'further in, not yet gone' },
    onward: { source: 'perception', signal: 'immediate', said: 'onward, not yet gone' },
    explore: { source: 'perception', signal: 'uncertain', said: 'country off the tracks, not yet seen' },
    opened: { source: 'perception', signal: 'immediate', said: 'a way your last act opened' } };
  private static explored(at: GroundsAt, c: Claim, whys: readonly Why[]): Made | undefined {
    for (const w of whys) {
      const way = this.ways[w];
      if (way) { return way; }
      // A way been along that leads on to a place the company knows of and has not been (LeadsOn, by known ways).
      if (w === 'leads') {
        return { source: 'memory', signal: 'inferred', said: c.note ?? 'on to somewhere not yet seen' };
      }
      if (w === 'held') { const aim = this.heldFor(at, c); if (aim) { return aim; } }
    }
    return undefined;
  }
  // An aim the company holds and does not follow that names the one an act is with, or the place it goes; or a lead it
  // holds (a notice read, a word heard) that says whom to ask (Undertakings.leads).
  private static heldFor(at: GroundsAt, c: Claim): Made | undefined {
    const who = c.subject && CompanySenses.label(at.campaign, c.subject);
    const lead = who ? at.screen.leads?.find(l => l.ask.includes(who)) : undefined;
    if (lead) { return { source: 'memory', signal: 'latent', said: `a lead you hold: ${lead.text}` }; }
    const to = c.command && /^(?:go|travel)/.test(c.command) ? c.command : undefined;
    // The one that names the way's own place before any other held: the arch to a hall to be swept had been said to be
    // for a wolf (OR-13016).
    const aims = at.screen.aims ?? [], aim = (c.subject ? this.aimFor(at, c.subject) : undefined)
      ?? aims.find(a => to && a.places?.some(p => to.includes(p))) ?? aims.find(a => !a.followed && !a.unasked);
    return aim && { source: 'memory', signal: 'latent', said: this.holding(aim) };
  }
  // An aim held is said as one; what the company was only told of unasked, and has not taken up, as that (OR-13688).
  private static holding({ text, unasked }: { text: string; unasked?: true }): string {
    return `${unasked ? 'you were told of it' : 'an aim you hold'}: ${text}`;
  }
  private static learnt(at: GroundsAt, c: Claim, whys: readonly Why[]): Made | undefined {
    const op = this.op(at, c.command ?? c.choice);
    // A thing said to someone (a topic, or an answer with a check in it, said to whoever asked).
    if (op && (op.speaker || (c.subject && this.knowing(at).asks(c.subject)))) { return this.topic(at, op, c.subject); }
    // A thing before the company to be looked at or read (a notice, a tablet, a sign noticed).
    // A closer look only of a look (a thing to look at or read); of another act, what doing it would show: "a closer
    // look" over the match struck in the dark had sent a careful reader to search the pit, which held nothing
    // (OR-10026).
    const looked = whys.some(w => w === 'sign' || w === 'own' || w === 'unlooked');
    return looked || (c.subject && this.knowing(at).inView.has(c.subject))
      ? { source: 'perception', signal: 'inferred',
        said: looked && !whys.includes('advance') ? 'a closer look would tell you something'
          : 'doing it would show you more' } : undefined;
  }
  private static gained(at: GroundsAt, c: Claim, whys: readonly Why[]): Made | undefined {
    const op = this.op(at, c.command ?? c.choice), who = c.subject ?? op?.speaker, name = who && this.name(at, who);
    // A thing the company learned, told to someone it would move to act (Telling, CL-31): known by what it learned.
    const row = c.command ? PlayerFrame.of(at.campaign).row(c.command) : undefined;
    const moved = row && this.knowing(at).moved(row.action);
    if (moved) { return { source: 'memory', signal: 'inferred', said: `${name ?? 'they'} would act on what you know` }; }
    // A thing lying here, not someone who buys ("To gain: the dead man's box would buy what you carry": careful-reader-
    // v3-11, P87): coin to be gathered, or a treasure to be taken up.
    if (whys.includes('spoils') && at.screen.things.some(t => t.id === who && t.valuable)) {
      return { source: 'perception', signal: 'immediate', said: `${
        op?.id === 'change_thing' ? 'coin' : name ?? 'it'}, yours for the taking` };
    }
    if (whys.includes('spoils')) {
      return { source: 'inference', signal: 'inferred', said: `${name ?? (c.exit || c.choice.startsWith('travel:')
        ? 'someone there' : 'somebody here')} would buy what you carry` };
    }
    // An aim the company holds that says it is owed coin (Debts): known, at the end of the way.
    if (whys.includes('owed') && !who) {
      return { source: 'memory', signal: 'inferred', said: `${c.note ?? 'coin'} owed to you there` };
    }
    if (whys.includes('means')) {
      return { source: 'perception', signal: 'inferred', said: `${name ?? 'they'} would teach, for coin` };
    }
    // A payment the world would make when something is said (Owed): known only where an aim the company holds is an
    // errand for them (thanks at its end), or the company was told it would be paid.
    const aim = who ? this.aimFor(at, who) : undefined;
    if (aim) { return { source: 'inference', signal: 'inferred', said: `an errand for ${name ?? 'them'}: ${aim.text}` }; }
    // Else what the world would pay is not the company's to know (the wagoner's thanks, a deed's): no more than may.
    return who ? this.courtesy('inference', `${name} may have something for you`) : undefined;
  }
  // Someone who might join the company: known from them (acquainted, and willing: they said so), or from something the
  // company knows that names them (the inn's traveller, known before setting out), or before it and able to be asked
  // (they might, and no more). Off along a way and unknown, nothing tells their willingness: Perception's companion
  // "one place away, for anyone" perceives no one through a wall or a door.
  static companion(at: GroundsAt, who: string): Made | undefined {
    const name = this.name(at, who);
    if (this.knowing(at).acquainted(who) && this.knowing(at).willing(who)) {
      return { source: 'testimony', signal: 'immediate', said: `${name} would come, and said so`, from: name };
    }
    const k = Strangers.told(this.view(at).knowledge, CompanySenses.label(at.campaign, who));
    if (k) {
      return { ...this.source(k.source), signal: 'latent', said: k.text, fact: k.id, ...k.from ? { from: k.from } : {} };
    }
    // Before the company, and able to be asked: no more than that they might.
    return this.knowing(at).present.has(who) ? this.courtesy('perception', `${name} might go with you`) : undefined;
  }
  // Someone perceived off along a way who might join (Glance.sensed): who the company knows of, as above; else the
  // company's one declared reach (the Atlas's Reach: a possible companion a place off, for anyone), which tells that
  // someone may be found that way and no more, drawn faint.
  static sensed(at: GroundsAt, who: string | undefined, far: number): Made {
    return (who && this.companion(at, who)) || this.courtesy('perception',
      `perhaps someone ${far > 1 ? 'farther on' : 'that way'} who might go with you`);
  }
  // A topic's knowledge: a question put on grounds the company holds (TopicGrounds: a fact known, a place been; or the
  // one asked has told it what the matter is, or has asked it something), or one an aim it holds puts; else a question
  // anyone may put to anyone, which may tell something and no more.
  // Somebody's having told how things are is the ground of a question that waits on it, whoever they are, and of no
  // other: "Tolman told you how things are" had stood beside a question about towers, of one asked only whether she
  // would come along (OR-12952).
  static topic(at: GroundsAt, op: Operator, subject?: string): Made | undefined {
    const who = op.speaker ?? subject, name = who ? this.name(at, who) : 'they';
    const held = this.grounds(op.requires).map(g => this.held(at, g)).find(Boolean);
    if (held) { return held; }
    // An answer to what the one spoken with has just asked the company: its own words, put because it was asked.
    if (who && this.knowing(at).asks(who)) { return { source: 'testimony', signal: 'immediate', said: `${name} asked you`, from: name }; }
    const aim = who ? this.aimFor(at, who) : undefined;
    if (aim) { return { source: 'inference', signal: 'inferred', said: this.holding(aim) }; }
    // A question anyone may put to whoever is before them, though what it would tell is the engine's to know (a hook,
    // offered for the company's not knowing it, among them): no more than may. Whether its words name more than the
    // company has met is GroundWords's, in the census and strict modes.
    return who ? this.courtesy('perception', `${name} may tell you something`) : undefined;
  }
  // The grounds a topic's condition asks of whoever puts it, positively, as TopicGrounds reads them for its row's
  // words: its knowing a fact, its having been somewhere, somebody's having told it how things are.
  static grounds(p: Predicate, negated = false): Rest[] {
    if (p.kind === 'not') { return this.grounds(p.value, !negated); }
    if (p.kind === 'and' || p.kind === 'or') { return [...this.grounds(p.left, negated), ...this.grounds(p.right, negated)]; }
    const c = p as Call, [a, b] = c.args ?? [];
    if (p.kind === 'call' && !negated && c.name === 'toldMatter' && b === 'actor' && a) { return [{ kind: 'told', on: a }]; }
    return p.kind === 'call' && !negated && (c.name === 'knows' || c.name === 'been') && a === 'actor' && b
      && !b.startsWith('?') && b !== 'site' ? [{ kind: c.name, on: b }] : [];
  }
  // A ground the company holds, in the words its row says it by: who told it, what it read, seen for itself, been.
  private static held(at: GroundsAt, g: Rest): Made | undefined {
    // One who would come along has said what brings them, which opens the road behind them (travellers.kyrt), and
    // nothing of how things are here.
    if (g.kind === 'told') {
      const name = this.name(at, g.on), said = this.knowing(at).willing(g.on) ? `you have talked with ${name}`
        : `${name} told you how things are`;
      return this.knowing(at).told(g.on) ? { source: 'testimony', signal: 'inferred', said, from: name } : undefined;
    }
    if (g.kind === 'been') {
      return this.knowing(at).visited.has(g.on) ? { source: 'memory', signal: 'inferred', fact: g.on,
        said: `you have been to ${CompanySenses.label(at.campaign, g.on).split(', ')[0]}` } : undefined;
    }
    const k = this.knowing(at).knows(g.on) ? this.view(at).knowledge.find(x => x.id === g.on) : undefined;
    if (!k) { return undefined; }
    const by = k.from?.split(', ')[0], said = k.source === 'heard' && by ? `${by} told you some of it`
      : this.came(k.source ?? 'did', by, k.where?.split(', ')[0]) ?? 'known';
    return { ...this.source(k.source), signal: 'inferred', said, fact: g.on, ...by ? { from: by } : {} };
  }
  // How a thing was come to be known, by whom or what: words that stand by themselves, for a phone draws them alone at
  // its foot (OR-12072: "seen for yourself"). What was seen somewhere is told by what was seen there, never as the
  // thing itself seen (OR-12952: "you saw it yourself", of a wolf killed twenty winters ago), but where it is a sight.
  static came(source: Known, by?: string, where?: string): string | undefined {
    if (where && source === 'seen') { return `you know it from what you saw at ${where}`; }
    if (where && (source === 'heard' || source === 'read')) { return `you ${source} it at ${where}`; }
    switch (source) {
      case 'heard': return by ? `${by} told you` : 'you heard it said';
      case 'found': return by ? `you had it from ${by}` : 'you found it yourself';
      case 'read': return by ? `you read it in ${by}` : 'you read it yourself';
      case 'seen': return 'you saw it yourself';
      case 'did': return 'you did it yourself';
      default: return undefined;
    }
  }
  private static source(s: Known): { source: Source } {
    const by: Record<string, Source> = { seen: 'perception', heard: 'testimony', read: 'reading', found: 'reading',
      did: 'memory' };
    return { source: (s && by[s]) ?? 'background' };
  }
  // An aim the company holds that names someone (by id: ProcessView.about, its toward or its words).
  static aimFor(at: GroundsAt, who: string): { text: string; unasked?: true } | undefined {
    const o = Undertakings.held(at.campaign).find(x => Processes.of(at.campaign, x).about.has(who));
    return o && (at.screen.aims?.find(a => a.id === o.id) ?? { text: o.text });
  }
  static name(at: GroundsAt, who: string): string {
    return Strangers.of(at).get(who) ?? (CompanySenses.label(at.campaign, who).split(', ')[0] || Strangers.word);
  }
}
