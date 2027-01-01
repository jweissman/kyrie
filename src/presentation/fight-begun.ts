import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import { Delta } from 'kyr-lang';
import type { BattleState, CombatEvent } from '../model';
import { Conditions } from '../ports/conditions';
import { Fought } from './fought';
import { ProperNames } from '../rules/proper-names'; import { Words } from './words';
import { CombatPresenter } from './combat-presenter';

// What a fight opens on, one rule for the page and the runner: what was seen and said in the moment the company was
// set upon, if it was ("The agile ghouls come at you without a sound."), never what was told before the command that
// began it (a fight with bats begun by the company opened on "Brann lights a torch.": play 13). Or, set upon in the
// midst of something done (a firebomb thrown through a crack at what will not wait for it), that it was done: the fight
// had opened on nothing, and the act was told after it as an attack (Mission 20's cold play). The runner's fights had
// opened on a line of hit points, the ghouls drawn out of the bone hall unsaid (cold play 4, CL-42).
// since: how long the story was when the command under way began; doing: that command's words.
export class FightBegun {
  // As a page opens it, never empty once the fight has begun.
  static opening(campaign: CampaignView | undefined, since: number, doing?: string): string[] {
    const said = campaign ? this.lines(campaign, since, doing) : [];
    return said.length ? said : [''];
  }
  static lines(campaign: CampaignView, since: number, doing?: string): string[] {
    const history = campaign.history, last = history.length > since ? history.at(-1) : undefined;
    // A try that failed into the fight is said by its roll first, as a word said is (Spoken.rolled): "Tell Morrow he
    // has no right · likely" had opened on his laugh and his axe, no roll said (careful-reader-v3-3, OR-10120).
    // And a light that ran out in it, before a blow: the page had opened with everyone in the dark and no word why, and
    // the candle's end was told ten presses later, the fight won (impatient-presser-v3-7, P125 and P135; OR-11888).
    const seen = [...last ? [this.rolls, this.lapsed, this.learnt].flatMap(f => f.call(this, campaign, last)) : [],
      ...(last?.perceptions ?? []).filter(p => p.kind === 'event').map(p => p.text),
      ...(last?.response ? [last.response] : [])];
    const set = last?.perceptions?.flatMap(p => p.assailants ?? []) ?? [];
    if (seen.length) { return [...this.once(seen), ...this.introduced(campaign, id => set.includes(id))]; }
    // A fight the company began by its own Attack opens on that ("You fall on the footpads."), where it had opened on
    // a line of hit points (OR-749: the footpads at the fen of Addermoss, the ossuary's adders).
    const fell = doing && /^(?:Attack|Fight) (.+)$/.exec(doing)?.[1];
    if (fell) {
      return [`You fall on ${Fought.there(campaign, fell.replace(/^(?:a|an) /, 'the '))}.`,
        ...this.introduced(campaign, id => this.named(campaign, id) === fell)];
    }
    return doing && !/^(Attack|Fight)\b/.test(doing) ? [`You ${doing.charAt(0).toLowerCase()}${doing.slice(1)}.`] : [];
  }
  // Foes of a kind that has names (ProperNames) are told by them from the first blow, so the fight opens on who they
  // are: "Two pixies" of the place's page are Pimpernel and Rushlight in every line after it (DR-587).
  private static introduced(campaign: CampaignView, foe: (id: string) => boolean): string[] {
    const members = (campaign.live ?? []).filter(a => foe(a.id)).flatMap(a => a.members);
    const names = campaign.readout?.creatures.filter(c => members.includes(c.id)
      && ProperNames.own(campaign.catalog, c)).map(c => c.name!) ?? [];
    return names.length > 1 ? [`They call to each other: ${Words.listed(names)}.`]
      : names.length ? [`It gives you its name: ${names[0]!}.`] : [];
  }
  // A line said within another is said once, in the other: a band drawn out came "at you without a sound" as the
  // world's event, and again as the last words of the draw-out's result under it (OR-2965: cold rounds D1 and D2); and
  // so in the story's entry of it (OR-10531). Whichever stop each ends on: "The cantor comes at you." had stood over
  // "The cantor comes at you!" (OR-12975).
  static once(seen: readonly string[]): string[] {
    return [...new Set(seen)].filter((l, i, all) => !all.some((o, j) => o !== l && o.includes(this.bare(l))
      && (this.bare(o) !== this.bare(l) || j > i)));
  }
  private static bare(line: string): string { return line.replace(/[.!]$/, ''); }
  // The checks an act made before any fight of its own, each as its roll is told (CombatPresenter's check).
  static rolls(campaign: CampaignView, event: CampaignEvent): string[] {
    return this.worded(campaign, this.before(event).filter(e => e.type === 'check'));
  }
  // What ran out in it before any fight of its own: a light, a ward.
  private static lapsed(campaign: CampaignView, event: CampaignEvent): string[] {
    return this.worded(campaign, this.before(event).filter(e => e.type === 'expire'
      && Conditions.of(e.detail)?.lifetime === 'persistent'));
  }
  // What the company learnt by the act that it was set upon in, where it stood: a notebook read as the eels came had
  // been read, and no page ever said what was in it (careful of batch 67's plays, press 53; OR-14176). What a place
  // come into has to teach is the place's to tell, once the fight is done.
  private static learnt(campaign: CampaignView, event: CampaignEvent): string[] {
    const found = (event.perceptions ?? []).filter(p => p.kind === 'discovery').map(p => p.text);
    const moved = found.length > 0
      && Delta.facts(campaign.changed(event), 'at', '+').some(([who]) => who === campaign.playerActor);
    return moved ? [] : found;
  }
  private static before(event: CampaignEvent): CombatEvent[] {
    const combat = event.combat ?? [], fought = combat.findIndex(e => e.type === 'initiative');
    return combat.slice(0, fought < 0 ? combat.length : fought);
  }
  private static worded(campaign: CampaignView, events: CombatEvent[]): string[] {
    if (!events.length) { return []; }
    const ids = events.flatMap(e => ['actor', 'target'].flatMap(k => {
      const id = (e as unknown as Record<string, unknown>)[k]; return typeof id === 'string' ? [id] : [];
    }));
    const state = { you: campaign.readout?.partyIds[0], combatants: [...new Set(ids)].map(id => ({ id,
      name: this.named(campaign, id) })) } as unknown as BattleState;
    // A sentence, as the narrator draws it: "the pedlar makes …" opens one with "The" (OR-10120).
    return events.map(e => CombatPresenter.format(e, state)).map(l => `${l.charAt(0).toUpperCase()}${l.slice(1)}`);
  }
  private static named(campaign: CampaignView, id: string): string {
    return campaign.readout?.creatures.find(c => c.id === id)?.name
      ?? campaign.module?.entities.find(e => e.id === id)?.name.split(', ')[0] ?? id;
  }
}
