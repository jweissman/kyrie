import { EntityIndex, ModuleWriter, type Change, type Operator, type World } from 'kyr-lang';
import { Flames } from '../rules/flames';
import { ActionTime } from '../time/action-time';
import type { CampaignView, Foresight, LedAhead } from '../campaign-view';
import type { Creature } from '../creature';
import type { Battle } from '../battle';
import { CreatureStore } from '../creature-store';
import { FightLease } from '../fight-lease';
import { Beside } from './beside';
import { CampaignTick } from './campaign-tick';
import { Environment } from './environment';
import { FieldResolver } from './field-resolver';
import { FieldUse } from './field-use';
import { Journey } from './journey';

// The company as an act offered here would leave it: rested (a bed, a camp, a healer's hour), warded, with a light lit
// in the dark, or with whoever would join it. Every fight a page weighs is another fight for a company that stands
// otherwise, so the page after a night's rest, or after a companion was asked along, had weighed all of a dungeon's
// bands again at the act: 534 fights and 318, more than a second (OR-13131). While the player reads the page that
// offers it, they are played for the company it would leave (ReckonedAhead). A guess at what is worth playing, never
// at what is said: each fight is kept by who stands in it and how, so one guessed wrong is never read.
// And as the time an act takes would leave it (OR-13222): a candle and a ward run out on a journey, and a company two
// hours the wearier for it, are another company too, and what a page leads with is what is most often done next.
export class StandingAhead {
  // Each standing once, and none where a step found nothing new: the caller has a turn after each.
  static *of(campaign: CampaignView, sight: Foresight): Generator<CampaignView | undefined> {
    const { world, playerActor: you } = campaign, seen = new Set([this.mark(campaign)]);
    for (const next of this.likely(campaign, sight)) {
      const minutes = next.minutes ?? (next.act ? ActionTime.minutes(next.act, world) : 0);
      const left = this.later(this.done(campaign, next), minutes, next.act?.resolve?.name), mark = this.mark(left);
      yield seen.has(mark) ? undefined : left;
      seen.add(mark);
    }
    // One in the dark, with a light lit: the first thing it is led to there.
    if (you && Environment.dark(world, you).dark) {
      yield this.standing(campaign, [], campaign.partyIds, world.apply([{ kind: 'assert', call: this.light(you) }]));
    }
  }
  // What the page leads with first, whatever it does to them; then the rest of what is offered that would lay them
  // down, ward them for hours or bring another along; then the next hour alone, whatever it is spent on: a wait of ten
  // minutes had left s0's monk weary, and 330 fights to play. Longer than that is a rest's, or the led act's: every
  // time offered, to a day, was 11,000 fights more over s4's mage's sixty steps, and spared none of his pages one.
  private static likely(campaign: CampaignView, { lasting, led }: Foresight): LedAhead[] {
    const leads = new Set(led.map(l => l.act?.id));
    const offered = campaign.offered().map(act => ({ act, minutes: ActionTime.minutes(act, campaign.world) }));
    return [...led, ...offered.filter(({ act }) => !leads.has(act.id) && this.lasts(campaign, act, lasting)),
      ...[...new Set(offered.map(o => o.minutes))].filter(n => n <= this.hour).map(minutes => ({ minutes }))];
  }
  private static readonly hour = 60;
  private static done(campaign: CampaignView, { act, to }: LedAhead): CampaignView {
    return to ? this.gone(campaign, to) : act ? this.after(campaign, act) : campaign;
  }
  // The company at a place a way on, whoever follows it with it: the ground they would fight on is another.
  private static gone(campaign: CampaignView, to: string): CampaignView {
    const { world, playerActor: you } = campaign, here = you && world.one('at', you);
    if (!you || !here || here === to) { return campaign; }
    const there = world.apply([{ kind: 'retract', call: ModuleWriter.call('at', you, here) },
      { kind: 'assert', call: ModuleWriter.call('at', you, to) }]);
    return this.standing(campaign, [], campaign.partyIds, Journey.along(world, there, you));
  }
  private static light(you: string) { return ModuleWriter.call('capable', you, 'light'); }
  // As a fight would leave it, won by the next blow: as they stand in it now (FightLease), the last of the foes down.
  // Of sixteen fights of three lives, the blow that ended it left the company as it stood when asked for it in fifteen.
  // None while the foes have more than three fifths of the life they came with: no blow ends it, nor do they yet lose
  // heart (the adit's three broke with eight hit points of fifteen left, and 162 fights were played on the page after).
  // So long on as the act the fight is of has yet to take (after the fight: an attack; a way gone by is behind them).
  static won(campaign: CampaignView, battle: Battle): CampaignView | undefined {
    const { catalog, state: { combatants } } = battle, foes = combatants.filter(f => f.team !== 'fighters');
    const came = foes.reduce((sum, f) => sum + (battle.original(f.id)?.state.hp ?? 0), 0);
    if (foes.reduce((sum, f) => sum + f.hp, 0) > came * this.spirited) { return undefined; }
    const those = combatants.flatMap(f => battle.original(f.id) ?? []), store = new CreatureStore(catalog, those);
    FightLease.commit(store.acquire(those.map(c => c.id)),
      combatants.filter(f => battle.original(f.id)).map(f => foes.includes(f) ? { ...f, hp: 0 } : f));
    const act = campaign.command === undefined ? undefined : campaign.operator(campaign.command);
    return this.later(this.standing(campaign, store.live),
      act?.resolve?.name === 'combat' ? ActionTime.minutes(act, campaign.world) : 0);
  }
  private static readonly spirited = 0.6;
  // What a fight is weighed by of the company there: who they are and how they stand, and where: the ground, its laws,
  // weary or not, and in the dark or not (ForecastKey). Not what light they go by, nor how long what they are under has
  // to run. And where they stand, and who is a step on: another place has other bands about it, and so has another hour
  // (ReckonedAhead.about).
  private static mark(at: CampaignView): string {
    const { world, playerActor: you, readout: { partyIds } } = at;
    return JSON.stringify([you && world.one('at', you), this.those(at, partyIds).map(({ id, base, state: s }) => [id,
      base, s.hp, s.mana, s.daily, s.ready, s.learnedAbilities,
      s.conditions.map(c => c.id).filter(c => !Flames.idle(c)),
      s.inventory?.filter(i => i.equipped)]), Environment.encounter(world, you, [...partyIds]),
      Beside.near(world, you, at.readout)]);
  }
  private static those({ readout }: CampaignView, ids: readonly string[]): Creature[] {
    return ids.flatMap(id => readout.creatures.filter(c => c.id === id));
  }
  // What an act does to the company itself, by its resolver: laid down to rest, mended, warded, dosed, armed or taught.
  private static readonly does = new Set(['recover', 'rough', 'tend', 'raise', 'restore', 'rite', 'convey', 'invoke',
    'petition', 'consume', 'equip', 'unequip', 'prepare', 'improve', 'endow', 'learn', 'feat', 'perk', 'bestow']);
  private static readonly sleeps = new Set(['recover', 'rough']);
  // The company after an act: by the rule the act itself comes to (FieldResolver), on a copy of them, by the dice it
  // would throw (Campaign.fieldSeed), so that a cure is foreseen to the hit point.
  private static after(campaign: CampaignView, act: Operator): CampaignView {
    const { partyIds, inhabitants } = campaign.readout, { name = '', args = [] } = act.resolve ?? {};
    if (name === 'enlist') { return this.standing(campaign, [], [...partyIds, ...inhabitants[args[0]!] ?? []]); }
    if (!this.does.has(name) || !args.every(id => this.ours(campaign, id))) { return campaign; }
    const store = new CreatureStore(campaign.catalog, this.those(campaign, partyIds));
    FieldResolver.resolve(act, { module: campaign.module, creatures: store, world: campaign.world,
      actors: [...campaign.live], seed: campaign.fieldSeed(act), minutes: campaign.minutes });
    return this.standing(campaign, store.live);
  }
  // Whether what an act names is nobody but the company: any other's creatures are not here to be changed.
  private static ours({ module, live, playerActor: you, readout }: CampaignView, id: string): boolean {
    const who = EntityIndex.of(module.entities).byId.get(id)?.creatureId ?? id;
    return live.some(a => a.id === id) ? id === you
      : readout.partyIds.includes(who) || !readout.creatures.some(c => c.id === who);
  }
  // Of the acts a page only offers: a rest, a friend asked along, or a spell that lasts laid on the one who plays.
  private static lasts(campaign: CampaignView, { resolve, bindings: b }: Operator, lasting: Foresight['lasting']):
    boolean {
    const { module, partyIds, playerActor } = campaign, name = resolve?.name ?? '';
    return name === 'enlist' || ['recover', 'rough', 'tend'].includes(name) && resolve!.args[0] === playerActor
      || name === 'invoke' && !!b?.recipient && lasting(b.technique ?? '')
        && EntityIndex.of(module.entities).byId.get(b.recipient)?.creatureId === partyIds[0];
  }
  // So many minutes on, as the hours alone would leave them (by: what they are done with, by its resolver): what runs
  // on the world's clock has run out, their light with it, and they are weary, or hungry, as the world's own rules have
  // it by then (needs.kyr); and whoever comes or goes by the hour has (the conger that is in the gate-well from nine:
  // its fight had been played out, 102 times over, in the turn that searched the room above it).
  private static later(at: CampaignView, minutes: number, by = ''): CampaignView {
    const { readout: was, playerActor: you, world } = at, asleep = this.sleeps.has(by);
    const watches = Math.floor(((at.minutes ?? 0) + minutes) / 10);
    if (!you || !watches) { return at; }
    const burning = FieldUse.wanted(world, you, asleep);
    const company = this.those(at, was.partyIds), left = company.map(c => ({ ...c, state: { ...c.state,
      conditions: c.state.conditions.filter(s => !FieldUse.spent(s, watches, burning)) } }));
    const passed = world.apply([...CampaignTick.clock(world, { ...was, elapsed: was.elapsed + watches }),
      ...this.lit(company) && !this.lit(left) ? [{ kind: 'retract' as const, call: this.light(you) }] : [],
      ...asleep ? [{ kind: 'retract' as const, call: ModuleWriter.call('weary', you) }] : []]);
    return this.standing(at, left, was.partyIds, this.passed(passed, you, asleep));
  }
  private static lit(company: readonly Creature[]): boolean {
    return company.some(c => c.state.conditions.some(s => Flames.light(s.id)));
  }
  private static readonly wants = new Set(['weary', 'hungry']);
  // What of a rule's is foreseen: what they come to want, unless they sleep, and where anybody but them is.
  private static foreseen({ kind, call }: Change, you: string, asleep: boolean): boolean {
    return call.name === 'at' ? call.args[0] !== you : !asleep && kind === 'assert' && this.wants.has(call.name);
  }
  private static passed(world: World, you: string, asleep: boolean): World {
    return world.apply((world.module.rules ?? []).filter(r => r.effects.some(c => this.foreseen(c, you, asleep)))
      .flatMap(r => CampaignTick.solved(r, world))
      .flatMap(([changes]) => changes.filter(c => this.foreseen(c, you, asleep))));
  }
  // The campaign as it stands, with these creatures so, the company of these, and the world this.
  private static standing(campaign: CampaignView, left: readonly Creature[],
    partyIds: readonly string[] = campaign.readout.partyIds, world = campaign.world): CampaignView {
    const was = campaign.readout, creatures = was.creatures.map(c => left.find(x => x.id === c.id) ?? c);
    const readout = Object.create(was, { partyIds: { value: partyIds }, creatures: { value: creatures } }) as unknown;
    return Object.create(campaign, { readout: { value: readout }, world: { value: world } }) as CampaignView;
  }
}
