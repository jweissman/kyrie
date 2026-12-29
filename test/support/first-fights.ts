import { PlayTool } from '../../src/cli/play-tool';
import type { CampaignEvent } from '../../src/record/command-event';
import type { PlaySession } from '../../src/session/play-session';
import { QuantityExpeditions } from '../../scripts/quantity/expeditions';
import { HonestPlayer } from './honest-player';

// The first fights of a reference life, as two players meet them (OR-8129, the lead's ruling of 21 December: "a fight
// costs something that matters after it, and its outcome changes what the next steps offer, never a trivial skirmish
// whose only trace is experience"): the gold-follower (HonestPlayer, the page's leads alone) and the careful player of
// the quantity gate's expeditions (its first trip down). Each fight is read from the life's record alone: what it left
// that the world keeps beyond the experience it gave.
// - hurt: a blow the company took;
// - spent: a use of what comes back only with a rest (a warrior's Second Wind), or a thing used up in it;
// - won: a thing taken up after it where it was fought, which the fight freed or left (a broken vessel's silver);
// - routed: the band put to flight, not destroyed;
// - town: the band on the tally-board's bounty, or a job of the board done;
// - way: a way that the foe held, and let nobody go by, gone on by after it (whatever is among the bones under a
//   village's church and the slab before the founder's vault: DR-510, 28 December).
export type Trace = 'hurt' | 'spent' | 'won' | 'routed' | 'town' | 'way';
export interface Fight { at: number; foe: string; command: string; traces: Trace[]; told: string[];
  // Each of the company's members' Second Winds in it, by who.
  winds: Record<string, number> }
// talked: the bands met below that were talked round in place of a fight.
export interface Walked { seed: string; player: 'gold' | 'careful'; fights: Fight[]; talked: number;
  history: readonly CampaignEvent[] }
export class FirstFights {
  static readonly as = 'human/warrior/Wenna';
  // The acts that are a rest, whatever gives a Second Wind back (Ability.recharges 'rest': any rest).
  static readonly rest = /^(rest|take_lodging|take_healing|camp|bed|work_keep|take_lodging_guest)/;
  static async walk(seed: string, player: Walked['player'], most = 2): Promise<Walked> {
    const s = player === 'gold' ? await this.gold(seed, most) : await this.careful(seed, most);
    const history = s.campaign.history, fights = this.fights(history).slice(0, most);
    for (const f of fights) { if (this.opened(s, f)) { f.traces.push('way'); } }
    const talked = history.filter(e => e.action.startsWith('talk_round(') && e.result !== 'failure').length;
    return { seed, player, fights, talked, history };
  }
  // Followed by the page's leads until it has fought so many fights, and a few steps on (what it takes up after).
  private static async gold(seed: string, most: number): Promise<PlaySession> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', this.as, '--opening', 'none',
      '--origin', QuantityExpeditions.origin]));
    const s = journey.session, h = new HonestPlayer(s);
    for (let i = 0; i < 250 && s.campaign.running && this.fights(s.campaign.history).length < most; i++) {
      if (!await h.step()) { break; }
    }
    for (let i = 0; i < 6 && s.campaign.running; i++) { if (!await h.step()) { break; } }
    return s;
  }
  // The careful player's first expedition, from the town down and back; and the second with it, played from the start
  // again, where the first came home hurt from its one fight (s4's two wolves, 28 December).
  private static async careful(seed: string, most: number): Promise<PlaySession> {
    for (const trips of [1, 2]) {
      await QuantityExpeditions.run(trips, { grammar: true }, seed);
      if (this.fights(QuantityExpeditions.session!.campaign.history).length >= most) { break; }
    }
    return QuantityExpeditions.session!;
  }
  static fights(history: readonly CampaignEvent[]): Fight[] {
    return history.flatMap((e, at) => e.combat.some(c => c.type === 'end') ? [this.read(history, at)] : []);
  }
  private static read(history: readonly CampaignEvent[], at: number): Fight {
    const e = history[at]!, foe = /^(?:attack|draw_out)\(party,([^,)]+)/.exec(e.action)?.[1] ?? '';
    const ours = new Set(e.combat.flatMap(c => c.type === 'initiative' ? c.order.map(o => o.id) : [])
      .filter(id => !foe || !id.startsWith(foe)));
    const winds: Record<string, number> = {};
    for (const c of e.combat) {
      if (c.type === 'action' && c.command.ability === 'second_wind' && ours.has(c.command.actor)) {
        winds[c.command.actor] = (winds[c.command.actor] ?? 0) + 1;
      }
    }
    const traces: Trace[] = [];
    if (e.combat.some(c => c.type === 'damage' && ours.has(c.target) && c.amount > 0)) { traces.push('hurt'); }
    if (Object.keys(winds).length || e.combat.some(c => c.type === 'action' && c.source?.kind === 'item'
      && ours.has(c.command.actor))) { traces.push('spent'); }
    if (this.won(history, at)) { traces.push('won'); }
    if (e.changes.some(c => c.startsWith('+ routed('))) { traces.push('routed'); }
    if (e.changes.some(c => /^\+ \w+_(owed\(party\)|done\()/.test(c))) { traces.push('town'); }
    const told = [...(e.voiced ?? []).map(v => v.text), ...(e.perceptions ?? []).filter(p => p.kind !== 'observation')
      .map(p => p.text)];
    return { at, foe, command: e.action, traces, told, winds };
  }
  // A thing taken up where the fight was, within the next few acts: what lay in the band's lair, or what it left.
  private static won(history: readonly CampaignEvent[], at: number): boolean {
    const room = /,(region__[^,)]+)\)$/.exec(history[at]!.action)?.[1];
    return !!room && history.slice(at + 1, at + 7).some(e => /^(take_item|take_pile|take_out)\(/.test(e.action)
      && e.action.includes(room));
  }
  // Whether a way that the foe filled was gone by after it was fought.
  private static opened(s: PlaySession, f: Fight): boolean {
    const held = s.campaign.world.related('fills', f.foe).map(r => r.args[1]!);
    return s.campaign.history.slice(f.at + 1).some(e => held.some(way => e.action.includes(way)));
  }
  // Second Winds between rests, the most any member used: one, as the SRD has it.
  static winded(history: readonly CampaignEvent[]): number {
    let since: Record<string, number> = {}, most = 0;
    for (const e of history) {
      if (this.rest.test(e.action)) { since = {}; continue; }
      for (const c of e.combat) {
        if (c.type === 'action' && c.command.ability === 'second_wind') {
          since[c.command.actor] = (since[c.command.actor] ?? 0) + 1;
          most = Math.max(most, since[c.command.actor]!);
        }
      }
    }
    return most;
  }
}
