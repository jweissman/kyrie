import type { PlaySession } from '../../src/session/play-session';
import { Travel } from '../../src/session/travel';
import { SceneModel } from '../../src/presentation/scene';
import { Attending } from '../../src/presentation/attending';
import { TalkFocus } from '../../src/presentation/talk-focus';
import { Deals } from '../../src/presentation/deals';
import { Glanced } from './glanced';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import { LedAgain } from '../../src/presentation/led-again';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { Narrator, type Leaf } from '../../src/presentation/narrator';
import type { Screen } from '../../src/presentation/screen-types';
import type { Promoted } from '../../src/presentation/glance-types';
import type { CampaignEvent } from '../../src/record';
import { Walked } from './walked';
import { Played } from './played';

// A player who knows nothing but what the page shows (the reviews of 9 November: no teleport, no private ids, no
// knowledge given): each step is what the page leads with; at someone, the reply it draws in the aim's gold, or else
// the first it shows; a journey as the map sets out on it; a fight as the page's "let them fight" fights it. Each
// step is logged, so that a failure says where the page stopped leading.
export class HonestPlayer {
  readonly log: string[] = [];
  private readonly g: Glanced;
  private readonly seen = new Map<string, number>();
  // What has been tried at a look the page opened (a riddle's rows), so that the next try is the next row.
  private readonly tried = new Set<string>();
  // The page as the last step's journey ended on it, told by its last leg, for a census of what a player reads (reads):
  // the pause after a journey (see step) tells over it.
  reads = false;
  arrived?: { screen: Screen; leaf: Leaf } | undefined;
  // How many ten minutes it has stood after its journeys to be told where they stopped (journey): its own way of being
  // told, asked of it by no page, so no part of a way (OR-12461).
  paused = 0;
  // One who holds to what they undertook (HeldWalk): of the rows the page leads with, theirs, after whatever is urgent;
  // none, and the page's own lead is taken.
  static readonly urgent: ReadonlySet<Promoted['why']> = new Set(['helpless', 'dark', 'answer', 'danger', 'warned']);
  holds?: (acts: readonly Promoted[]) => Promoted | undefined;
  // Whether they take the perk the page asks for as the first of its rows (PerkAsked), as whoever reads them would:
  // left be, it is asked for on every page after, before the aim's own row, and the rest of a life was read so (the led
  // lives held to, 26 December). The walks pinned by what they are led to leave it.
  perks = false;
  // Told of each page before it is answered, for a count of what the pages have (scripts/census/held.ts).
  pages?: () => void;
  // passes: the rows this player leaves be, by their choice (an aim offered that they would rather not take up).
  // nth: which they take where the page leads with several ends of a story and with none of them first (OR-11112),
  // or with several answers to one who asks.
  constructor(readonly s: PlaySession, private readonly passes?: RegExp, private readonly nth = 0) {
    this.g = Glanced.of(s);
  }
  get glanced(): Glanced { return this.g; }
  private get lead() {
    const acts = this.g.glance.acts.filter(a => !this.passes?.test(a.choice));
    const why = acts[0]?.why, held = why && HonestPlayer.urgent.has(why) ? undefined : this.holds?.(acts);
    if (held) { return held; }
    return why === 'ends' || why === 'answer' || why === 'favour' ? this.taken(acts.filter(a => a.why === why))
      : acts[0] ?? this.gilded;
  }
  // Where nothing is led, the way that stands in the aim's gold (Glance.following), which whoever follows the gold
  // takes: it had stopped in a den whose one way out stood gold, and said nothing of it (OR-11036).
  private get gilded(): Promoted | undefined {
    const { glance: { following = [] }, screen: { exits } } = this.g;
    for (const choice of following.filter(id => !this.passes?.test(id))) {
      const way = exits.find(e => e.id === choice && !e.blocked), command = choice.startsWith('travel:') ? choice
        : way?.acts.find(a => a.does === 'go')?.command;
      if (command) {
        return { choice, command, label: way?.name ?? choice, why: 'toward', tier: 0, aspects: ['undertaking'],
          continues: true } as unknown as Promoted;
      }
    }
    return undefined;
  }
  private taken<T>(ways: readonly T[]): T | undefined { return ways[this.nth % ways.length]; }
  // A leg of a journey, with the page as it would be told there: the last of them is the arrival's.
  private async leg(command: string, act: string): Promise<CampaignEvent> {
    const c = this.s.campaign, before = PlayerView.observe(c);
    const event = await Played.leg(this.s, command, this.g.fighting(command), act), screen = ScreenModel.build(c);
    const feedback = ActionFeedbackView.read(c, event, before);
    const moved = before.location?.id !== c.world.one('at', c.playerActor ?? 'party');
    this.arrived = { screen, leaf: Narrator.leaf(c, screen, { event, feedback, said: command, moved }) };
    return event;
  }
  // Takes the page's lead, once; false when the page leads with nothing new.
  async step(): Promise<boolean> {
    this.arrived = undefined;
    this.pages?.();
    const perk = this.perks ? this.g.glance.offer?.primary.find(o => o.command?.startsWith('take_perk(')) : undefined;
    if (perk?.command) {
      this.log.push(`  perk: ${perk.label}`);
      await this.perform(perk.command);
      return true;
    }
    const g = this.g, lead = this.lead, here = this.s.campaign.world.one('at', 'party') ?? '';
    const opened = lead && !lead.command ? this.opened(lead.choice) : undefined;
    // The same lead at the same place a third time, nothing having happened between (LedAgain's mark): the page has
    // led round, a softlock (OR-417), and a failure, never a quiet stop. Once round is allowed (see LedAgain).
    const key = `${here}|${lead?.command}|${lead?.for}|${opened ?? ''}|${LedAgain.of(this.s.campaign).mark}`;
    this.log.push(`@${here} [${lead?.why}] ${lead?.label ?? '(nothing led)'}`);
    if (!lead) { return false; }
    if ((this.seen.get(key) ?? 0) >= 2) { throw new Error(`The page led round (OR-417): ${this.log.slice(-12).join(' / ')}`); }
    this.seen.set(key, (this.seen.get(key) ?? 0) + 1);
    const person = lead.subject && g.screen.people.find(p => p.id === lead.subject);
    if (person && !lead.command?.startsWith('travel:')) {
      const sub = Attending.place(SceneModel.build(g.screen)).subjects.find(x => x.id === person.id);
      const replies = Attending.all(sub?.choices ?? []).filter(c => c.command && !/^(buy|sell)_/.test(c.command));
      // A sale led for the aim is in Trade, drawn in the aim's gold: opened, and the sale made (see TalkStage.ToTrade).
      // And what opens the aim's way, bought where it is led for (AimMeans.kit: Streamvillage's iron spikes).
      if (lead.for && /^(sell|buy)_/.test(lead.for)) {
        this.log.push(`  trades: ${lead.for}`); await this.perform(lead.for); return true;
      }
      // A talk led for spoils is never led for the sale (OR-7530), which is drawn inside it in the payoff it is led
      // with (Promotion.inside, borne): made, as a player who opens the talk sees it marked. Taken for any other row,
      // s7's commoner had bought a torch at Garret's twenty-eight times over, the box and the shield-boss unsold. Any
      // sale the page marks (Deals.schemas): one at a price named for the thing (sell, marked since OR-11189) was not
      // known for a sale, and s4's warrior, led to Uriel's for food, bought the store out beside it.
      const sale = lead.why === 'spoils' ? lead.inside?.find(i => i.borne
        && Deals.schemas.some(k => i.command.startsWith(`${k}(`)))?.command : undefined;
      if (sale) { this.log.push(`  trades: ${sale}`); await this.perform(sale); return true; }
      // An act on them led for itself (an ask past a danger, an arm-wrestle), as it is led; a talk, for what it is led
      // for: never another of their rows in its place (the man with the black candle had been talked to, and left).
      // Whoever has words of their own for what has changed is turned to for those, as the page's press does (Anew).
      const words = lead.why === 'anew' && !lead.inside?.some(i => i.whys?.includes('anew'));
      const want = lead.for ?? (lead.command && (words || !/^talk_to\(/.test(lead.command)) ? lead.command : undefined);
      const gold = replies.filter(c => c.command === want);
      if (want && !gold.length && want === lead.command) { this.log.push(`  does: ${lead.label}`); await this.perform(want); return true; }
      // As the page puts them (TalkQuestion.asked): what the talk is marked for, and what pays the company, first.
      const { weighty = [], paying = [] } = g.screen, marked = lead.inside?.map(i => i.command) ?? [];
      const shown = TalkFocus.of(replies, { ...lead.for ? { led: lead.for } : {}, asked: [], marked, weighty, paying })
        .salient;
      const pick = gold[0] ?? this.taken(shown);
      // A keeper led for no more than being there, with nothing but goods to talk of, is left by the way out: one who
      // follows the page buys what they want, not the first of the shelf for ever (OR-10378: eight torches, six candles
      // and six flasks of oil had each counted as something having happened, and hid the page's going round). As one is
      // who has nothing more to say (the trader at the village gate, led for the rations she sells: DR-510).
      const out = lead.why === 'keeper' && !want && (!pick || /^Buy /.test(pick.label))
        ? PlayerView.choices(this.s.campaign).find(r => r.choice.id.startsWith('go(')) : undefined;
      if (out) { this.log.push(`  leaves: ${out.choice.name}`); await this.perform(out.choice.id); return true; }
      // Turned to, and nothing of theirs to say yet but what they sell: the press itself is made, as the page makes it,
      // and what they have to ask is asked then (a smith with a lantern to be carried had been bought out instead).
      if (!want && lead.why === 'held' && lead.command && pick && /^Buy /.test(pick.label)) {
        this.log.push(`  turns to: ${person.name}`); await this.perform(lead.command); return true;
      }
      if (!pick?.command) { this.log.push('  nothing to say'); return false; }
      // A blow struck at a creature that stands in the way is no talk, though it is among what is done with them.
      this.log.push(`  ${pick.does === 'attack' ? 'strikes' : 'says'}: ${pick.label}`);
      await this.perform(pick.command);
    } else if (lead.why === 'home') {
      // A room of the company's own (OR-8543), its own things always led there: the page opens the chest at a press,
      // and what is put by is the player's to say (its first row had been taken, the sword in the hand put away, and
      // the company gone down unarmed). One who follows the page has the door they wanted, and goes on out by it.
      const out = PlayerView.choices(this.s.campaign).find(r => r.choice.id.startsWith('go('));
      if (!out) { this.log.push('  no way out'); return false; }
      this.log.push(`  leaves: ${out.choice.name}`);
      await this.perform(out.choice.id);
    } else if (lead.command?.startsWith('travel:')) {
      await this.journey(lead.command);
    } else if (opened) {
      // A look the page opens, led with (a riddle read, CL-34): the act within it in the aim's gold, else its rows as
      // the page shows them, the next not yet tried: a player who knows nothing guesses, in order.
      this.tried.add(opened);
      this.log.push(`  tries: ${opened}`);
      await this.perform(opened);
    } else if (!lead.command) {
      // A thing led with (a find, a chest): its first act, as its pane offers it (the reference tour's rule).
      const thing = Attending.place(SceneModel.build(g.screen)).subjects.find(x => x.id === lead.subject);
      const act = Attending.all(thing?.choices ?? []).find(c => c.command && !/#look$/.test(c.id));
      if (!act?.command) { this.log.push('  nothing to do with it'); return false; }
      this.log.push(`  does: ${act.label}`);
      await this.perform(act.command);
    } else {
      // A look led for one of several acts within it (Promoted.for) is opened for that one, gold as the page draws it
      // there: sent to sink the lamps, it had sent them off on their wagon, the first of the look's rows (OR-13209).
      await this.perform(/#look$/.test(lead.choice) ? lead.for ?? lead.command : lead.command);
    }
    return true;
  }
  // A journey set out on, as the page leads it or as the map draws it (travel:).
  async journey(command: string): Promise<void> {
    Walked.drawn(this.g.screen, command);
    const done = await Travel.go({ campaign: this.s.campaign,
      perform: (c: string, _said: string, act: string) => this.reads ? this.leg(c, act)
        : Played.leg(this.s, c, this.g.fighting(c), act) }, command.slice('travel:'.length));
    this.log.push(`  journey: ${done.arrived ? 'arrived' : done.stopped}`);
    // A moment's pause to be told of where it stopped; none where none is to be had (a fight met on the way), nor
    // where the company is warned off: a pause there spends the patience of whoever warns it, and no page led to one
    // (owner10's commoner, stopped by three bailiffs on the Rim, stood a moment, and all three came on). Nor where
    // anything there could fall on it: the page of s7's warrior led her straight back from two of the restless dead,
    // and a moment stood with them was her death (OR-13856).
    const there = ScreenModel.build(this.s.campaign);
    if (!there.warned && !there.people.some(p => p.reckoning && !p.companion)
      && PlayerView.choices(this.s.campaign).some(r => r.choice.id === 'wait')) {
      const from = this.s.campaign.elapsed;
      await this.g.perform('wait');
      this.paused += this.s.campaign.elapsed - from;
    } else { this.g.look(); }
  }
  // Every act it takes is one a client draws (Walked): never a way across the hex with no map carried (OR-7280).
  private perform(command: string) {
    Walked.drawn(this.g.screen, command);
    return this.g.perform(command);
  }
  // What a lead with no command of its own opens and is done by: the act within it in the aim's gold, or the first of
  // its rows not yet tried (a focus's, what bars a way said whole: Choice.focus; a risk's, taken as the page leads it).
  private opened(choice: string): string | undefined {
    const lead = this.lead, within = lead?.inside?.find(x => !x.borne)?.command;
    if (within) { return within; }
    const frame = this.g.frame(), c = QuestionMenu.drawn(frame, 'here', []).choices.find(x => x.id === choice);
    // A focus is asked in place of the four (OR-1301): its rows the question's, as the page asks it on a press.
    const rows = c?.command?.startsWith('focus:ask:')
      ? MenuTree.question(frame, { kind: 'place', asking: choice }).place?.rows ?? [] : Attending.all(c?.children ?? []);
    return rows.find(k => k.command && !k.disabled && !this.tried.has(k.command))?.command;
  }
  // Follows the page until the condition holds, or it leads nowhere new, or the company falls.
  async until(done: () => boolean, most = 60): Promise<boolean> {
    for (let i = 0; i < most && !done(); i++) {
      if (this.s.campaign.history.length && this.g.screen.party.every(m => m.hp <= 0)) { return false; }
      if (!await this.step()) { return done(); }
    }
    return done();
  }
  aim(): string | undefined { return this.g.screen.aims?.find(a => a.followed)?.text; }
}
