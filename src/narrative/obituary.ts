import type { CampaignView } from '../campaign-view';
import { ObservationText, Endings, Delta } from 'kyr-lang';
import type { CampaignEvent } from '../record';
import type { CombatEvent } from '../model';
import { Content } from '../content';
import { FictionalTime } from '../time';
import { Telling } from './telling';
import { BandNames } from './band-names';
import { Provocation } from '../process';
import { CombatProjection } from '../combat-projection';
import type { Memorial } from '../memorial';
import { BlowWeight } from '../blows/blow-weight';

type Of<T extends CombatEvent['type']> = Extract<CombatEvent, { type: T }>;
type Death = Extract<CombatEvent, { type: 'defend' | 'death' | 'random' }>;
type Harm = Extract<CombatEvent, { type: 'damage' | 'heal' }>;
// How it came to this, when no one of the company is left standing: where and when, what began it, who struck the
// last blow and with what, and how long it went on. Told from the record of what happened, nothing more.
export class Obituary {
  // How the story ended, as every telling of it says it (the page's last page, the terminal, the runner): an ending the
  // world reached, else how the company fell. The terminal and the runner had said only that it had ended, the
  // barrow-king's minutes still counted over the dead (AB-04).
  static ending(campaign: CampaignView): { title: string; lines: string[]; memorial?: Memorial } {
    return Endings.reached(campaign.world, campaign.installations) ?? this.of(campaign);
  }
  static of(campaign: CampaignView): { title: string; lines: string[]; memorial?: Memorial } {
    const unrisen = this.unrisen(campaign);
    if (unrisen) { return unrisen; }
    const events = campaign.history, last = [...events].reverse().find(e => e.combat.some(c => c.type === 'death'));
    const party = new Set(campaign.readout.partyIds), names = this.names(campaign);
    const fallen = (last?.combat ?? []).filter((c): c is Death => c.type === 'death' && party.has(c.actor));
    const one = fallen.at(-1)?.actor, who = one ? names.get(one) ?? 'You' : 'You';
    // Everyone of the company who fell, the one who began it first (the cold playtest's epitaph named only the last
    // companion to fall, and not the one the player made).
    const first = campaign.readout.partyIds[0], all = [...new Set(fallen.map(c => c.actor))]
      .sort((a, b) => Number(b === first) - Number(a === first)).map(id => names.get(id) ?? 'You');
    const at = campaign.world.one('at', campaign.playerActor ?? 'party');
    const place = at && ObservationText.label(campaign.world, at);
    // The one who plays dead with someone of the company still standing is their death, not the company's (OR-683).
    const stands = campaign.readout.creatures.some(c => party.has(c.id) && c.state.hp > 0);
    const you = names.get(first ?? '') ?? 'You';
    const title = stands ? `${you} is dead` : party.size > 1 ? 'No one is left standing'
      : who === 'You' ? 'You are dead' : `${who} is dead`;
    if (!last || !one) { return { title, lines: [`It is over${place ? `, at ${place}` : ''}.`] }; }
    // Where they fell, and where they lie, which is where the company is: it may have carried them on.
    const where = campaign.world.one('at', campaign.playerActor ?? 'party') ?? '';
    const scene = this.scene(campaign, last), fell = scene ? ObservationText.label(campaign.world, scene) : place;
    // Who the next life finds the stones over: the one who plays, where they are down too, before anybody of the
    // country, who is alive in it again (Emeny Crane, on her knees by the fallen stones on its first day).
    const down = campaign.readout.creatures.some(c => c.id === first && c.state.hp <= 0);
    const laid = first && down ? first : one, lies = names.get(laid) ?? 'You';
    const blow = [...last.combat].reverse().find((c): c is Harm => c.type === 'damage' && c.target === one);
    const killer = blow ? names.get(blow.actor) ?? this.thing(campaign, blow.actor) : undefined;
    const weapon = blow ? this.weapon(campaign, last.combat, blow) : '';
    const rounds = last.combat.filter(c => c.type === 'initiative').length;
    const foes = this.foes(last.combat, party);
    return { title, lines: [
      `${this.list(all.length ? all : [who])} fell${fell ? ` at ${fell}` : ''}, ${FictionalTime.part(last.elapsed)} of ${
        this.day(last.elapsed)}.`,
      this.began(campaign, last, names),
      killer ? `${this.upper(killer)} struck the last blow${weapon ? ` with ${weapon}` : ''}${blow!.amount ? `, for ${BlowWeight.of(blow!)}` : ''}.` : '',
      // How many against how many, as it was: not "one against one" for one against two (the cold playtest).
      `${rounds > 1 ? `It lasted ${rounds} rounds` : 'It was over in a round'}; ${this.count(Math.max(1, foes.size))
      } against ${this.count(party.size)}.`,
      // What is true of beginning again: the same country from its first day, remembering the dead; "the country goes
      // on without you" had been said over a game that, begun again, rehung the padlock on day 1 (CO-06).
      this.again(lies),
    ].filter(Boolean), memorial: { name: lies, place: where, how: this.how(campaign, names, laid) } };
  }
  // The last blow that one of them took, in whichever fight it was.
  private static how(campaign: CampaignView, names: Map<string, string>, id: string): string {
    const blows = [...campaign.history].reverse().map(e => [...e.combat].reverse()
      .find((c): c is Harm => c.type === 'damage' && c.target === id));
    const blow = blows.find(b => !!b), killer = blow && (names.get(blow.actor) ?? this.thing(campaign, blow.actor));
    return killer ? `${this.upper(killer)} killed ${names.get(id) ?? 'You'}.` : 'Nobody saw how.';
  }
  // Beginning again: what is there of this life, which is the stones over them (Memorials), and nobody who knew them: a
  // country that "remembers you" had greeted the next life as "A new face" (OR-13058).
  private static again(who: string): string {
    return 'What you did there is in the story so far. Begun again, the country is as it was on its first day, but for '
      + `stones heaped where ${who === 'You' ? 'you lie' : `${who} lies`}.`;
  }
  // Those the company fought: whoever stood against it as the fight began (its first order), and whoever acted in it
  // after. Counted by who had acted alone, a second wolf that never came to its turn was not there: "one against one"
  // of a death to two (OR-8070).
  private static foes(combat: readonly CombatEvent[], party: ReadonlySet<string>): Set<string> {
    const began = combat.find((c): c is Of<'initiative'> => c.type === 'initiative')?.order.map(o => o.id) ?? [];
    const acted = combat.filter((c): c is Of<'action'> => c.type === 'action').map(c => c.command.actor);
    return new Set([...began, ...acted].filter(id => !party.has(id)));
  }
  // The one who plays, fallen and not come round at a rest (Orsino's system shock: FieldUse.shock), with someone of the
  // company still standing over them (OR-683): where they fell, and when they died.
  private static unrisen(campaign: CampaignView): { title: string; lines: string[]; memorial: Memorial } | undefined {
    const first = campaign.readout.partyIds[0], history = campaign.history;
    const ref = campaign.module.entities.find(e => e.creatureId === first)?.id, dies = [ref ?? ''];
    const died = ref ? [...history].reverse().find(e => !e.combat.some(c => c.type === 'initiative')
      && Delta.has(campaign.changed(e), '+', 'slain', dies)) : undefined;
    const since = died ? history.slice(history.indexOf(died) + 1) : [];
    if (!first || !died || since.some(e => e.combat.some(c => c.type === 'revive' && c.target === first))) { return undefined; }
    const who = this.names(campaign).get(first) ?? 'You', where = campaign.world.one('at', campaign.playerActor ?? 'party');
    const fight = [...history.slice(0, history.indexOf(died))].reverse()
      .find(e => e.combat.some(c => c.type === 'death' && c.actor === first));
    const fell = fight && this.scene(campaign, fight), place = where && ObservationText.label(campaign.world, where);
    return { title: who === 'You' ? 'You are dead' : `${who} is dead`, lines: [
      ...fight ? [`${who} fell${fell ? ` at ${ObservationText.label(campaign.world, fell)}` : ''}, ${this.when(fight)}.`] : [],
      `${who} did not come round${place ? `, at ${place}` : ''}, ${this.when(died)}, and has died of their wounds.`,
      this.again(who),
    ], memorial: { name: who, place: where ?? '', how: `${who} fell, and did not come round.` } };
  }
  // What began it: being fallen on while doing something, or the company's own command.
  private static began(campaign: CampaignView, event: CampaignEvent, names: Map<string, string>): string {
    const action = campaign.operator(event.prelude?.action ?? event.action);
    const words = action ? action.name.replace(/\{(\w+)\}/g, (_, k: string) => names.get(action.bindings?.[k] ?? '')
      ?? Telling.called(campaign, action.bindings?.[k] ?? k)) : '';
    // Standing its ground against a warning, the company chose the fight: the act pressed was "Stand your ground" (the
    // short wait, so worded while it is warned off: Engaged), not "wait a while", and it was not set upon (OR-8042).
    const stood = action && this.stood(action, event);
    if (stood) { return `It began when you stood your ground against ${names.get(stood) ?? Telling.called(campaign, stood)}.`; }
    // Fallen on while about something else; but a fight the company's own choice brought on (a challenge to single
    // combat) is not being set upon.
    if (event.prelude && !(action && Provocation.of(action))) {
      return words ? `You were set upon as you went to ${this.lower(words)}.` : 'You were set upon going about your business.';
    }
    if (action?.resolve?.name === 'combat') {
      const foe = action.bindings?.opponent;
      return `It began when you attacked ${foe ? Telling.called(campaign, foe) : 'them'}.`;
    }
    return words ? `It began when you chose to ${this.lower(words).replace(/\.$/, '')}.` : '';
  }
  // Whom the company stood its ground against: a short wait, after which one who had warned it off came on, its warning
  // spent (data/rules/inhabitants.kyr: temper_closes, temper_defends, temper_keeps_post, temper_seizes).
  private static stood(action: NonNullable<ReturnType<CampaignView['operator']>>, event: CampaignEvent): string | undefined {
    if ((action.schema ?? action.id.split('(')[0]) !== 'wait' || !event.prelude) { return undefined; }
    return event.prelude.perceptions?.find(p => p.warningSpent)?.warningSpent;
  }
  // Who each creature is, as the company knew them (see BandNames).
  private static names(campaign: CampaignView): Map<string, string> { return BandNames.of(campaign); }
  // A wound that struck it by its condition's name ("Bleeding"), not its id: Orsino's bleed had been told as "Bleed".
  private static thing(campaign: CampaignView, id: string): string {
    const bare = id.replace(/^.*?:/, '');
    const condition = Object.hasOwn(Content.statuses, bare) ? Content.statuses[bare] : undefined;
    return condition?.name ?? Telling.called(campaign, bare);
  }
  // Where the company was when it happened: where the last move up to then had taken it (it may have gone on since,
  // carrying whoever fell).
  private static scene(campaign: CampaignView, event: CampaignEvent): string | undefined {
    const who = campaign.playerActor ?? 'party', history = campaign.history;
    for (const e of history.slice(0, history.indexOf(event) + 1).reverse()) {
      const at = Delta.facts(campaign.changed(e), 'at').find(a => a.length === 2 && a[0] === who)?.[1];
      if (at) { return at; }
    }
    return undefined;
  }
  // What the blow was struck with: a weapon, or its own (its mandibles), or an ability.
  private static weapon(campaign: CampaignView, combat: CombatEvent[], blow: Harm): string {
    const attack = [...combat].reverse().find((c): c is Of<'attack'> => c.type === 'attack' && c.target === blow.target
      && c.actor === blow.actor);
    const striker = campaign.readout.creatures.find(c => c.id === blow.actor);
    const own = striker && CombatProjection.fighter(campaign.catalog, striker, 'goblins').equipment?.weapon?.natural;
    if (attack?.weapon) { return `${own ? 'its' : 'a'} ${attack.weapon.replace(/_/g, ' ')}`; }
    const action = [...combat].reverse().find((c): c is Of<'action'> => c.type === 'action' && c.command.actor === blow.actor);
    const ability = action && Content.abilities.find(a => a.id === action.command.ability);
    return ability && !['melee', 'ranged'].includes(ability.id) ? ability.name.toLowerCase() : '';
  }
  private static when(e: CampaignEvent): string { return `${FictionalTime.part(e.elapsed)} of ${this.day(e.elapsed)}`; }
  private static day(elapsed: number): string {
    const n = Number(/^Day (\d+)/.exec(FictionalTime.at(elapsed))?.[1] ?? 1);
    return ['the first day', 'the second day', 'the third day', 'the fourth day', 'the fifth day'][n - 1] ?? `day ${n}`;
  }
  private static count(n: number): string { return ['one', 'two', 'three', 'four', 'five', 'six'][n - 1] ?? String(n); }
  private static list(items: string[]): string {
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)!}`;
  }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
  private static lower(s: string): string { return s.charAt(0).toLowerCase() + s.slice(1); }
}
