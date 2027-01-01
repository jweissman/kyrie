import type { CampaignView } from '../campaign-view';
import { EntityIndex, type Operator, ModuleWriter, ItemNames, type World } from 'kyr-lang';
import { Spells } from '../process';
import { SpellActs } from '../record';
import { PartyCapabilities } from '../rules/party-capabilities';
import { ActionPresentation, type PublicChoice } from './action-presentation';
import { SkillSources } from './skill-sources';
import { PlayerRevision } from './player-revision';

// A choice the company could make with a skill it lacks: the skill, and anything else that would do instead (a crowbar,
// for brawn), which it has not got either.
export interface Wanting {
  choice: PublicChoice; action: Operator; skill: string; name: string; or: string[];
  // A kind of thing rather than a skill: "a ten-foot pole", which nobody in the company is carrying.
  thing?: boolean;
  // Where the skill is to be had, as the page says it: "Bertilak, at the shrine, sells a glossary of the old script."
  had?: string;
  // Who of the company knows a spell that answers it and cannot cast it now (Spells), "you" for the one who plays.
  knower?: string;
}
// Who does each skilled choice, and what a skill the company lacks would open.
interface Read { uses: Map<string, string[]>; wanting: Wanting[] }
// How the company's skills bear on what it can do here: which skill each choice relies on (and so who does it),
// and what the company could do if anyone in it had a skill it lacks, read from the same legal commands in a world
// that differs by that one skill. Nothing is assumed about any particular skill or place.
export class SkillReading {
  // The module's skills, by its entities' index: every entity of the world had been gone through for them, three times
  // a screen (OR-863).
  private static capabilities(campaign: CampaignView) { return EntityIndex.of(campaign.module.entities).typed('capability'); }
  private static has(campaign: CampaignView, actor: string, skill: string): boolean {
    return campaign.world.test(ModuleWriter.call('capable', actor, skill));
  }
  // Kept for the player's revision it was read in (PlayerRevision; a content key of the world, which sorts every fact,
  // had cost a screen tens of milliseconds).
  static read(campaign: CampaignView): Read {
    return PlayerRevision.of(campaign).reading('skills', () => this.reading(campaign));
  }
  private static reading(campaign: CampaignView): Read {
    const world = campaign.world, actor = campaign.playerActor;
    const uses = new Map<string, string[]>(), wanting: Wanting[] = [];
    if (!actor) { return { uses, wanting }; }
    const { asks } = campaign.operators, { named, needing } = asks;
    const live = campaign.readout, you = live.partyIds[0];
    const creatures = live.creatures.filter(c => live.partyIds.includes(c.id));
    const needs = world.related('needs');
    // Who does a skilled choice: the providers of the skill it names, or of what its thing or way needs.
    for (const op of PlayerRevision.of(campaign).offered) {
      // One a spell does itself is its caster's, whoever else has a hand for it.
      if (SpellActs.cast(op)?.tried) { continue; }
      const schema = op.schema ?? op.id, bound = Object.values(op.bindings ?? {});
      const skills = [...[...named].filter(([, ids]) => ids.has(schema)).map(([skill]) => skill),
        ...(needing.has(schema) || schema === 'go'
          ? needs.filter(r => bound.includes(r.args[0]!)).map(r => r.args[1]!) : [])]
        .filter(s => this.has(campaign, actor, s));
      const able = skills.flatMap(s => PartyCapabilities.providers(campaign.catalog, s, creatures));
      // What the one who plays can do is their own act, and says nobody (OR-10997).
      const by = able.some(c => c.id === you) ? [] : [...new Set(able.map(c => c.name))];
      if (by.length) { uses.set(op.id, by); }
    }
    // What a skill nobody has would open here: the schemas that could ask for it, in a world where the company has it.
    // One a spell of theirs answers is offered already, with its cast (SpellAnswers), and wants nothing.
    const legal = new Set(PlayerRevision.of(campaign).offered.flatMap(a => [a.id, SpellActs.act(a)]));
    const nearNeeds = asks.needs(world, actor);
    const lacking = [...this.capabilities(campaign).filter(e => !this.has(campaign, actor, e.id))
      .map(skill => ({ skill, only: new Set([...named.get(skill.id) ?? [],
        ...nearNeeds.some(r => r.args[1] === skill.id) ? needing : []]) })), ...this.things(campaign, actor, nearNeeds)
      .map(skill => ({ skill, only: needing }))].filter(l => l.only.size);
    if (!lacking.length) { return { uses, wanting }; }
    // Grounded once, as if the company had every skill it lacks; each choice that opens is kept for the one skill
    // that opens it alone. One that will not have some skill in whoever does it (a song no priest would sing so) is
    // grounded as if they had all but that, or the one lack had hidden what the other would open (OR-11193).
    const wanted = new Set(lacking.flatMap(l => [...l.only])), lacked = new Set(lacking.map(l => l.skill.id));
    const apart = [...wanted].filter(id => [...asks.refused.get(id) ?? []].some(x => lacked.has(x)));
    const together = new Set([...wanted].filter(id => !apart.includes(id)));
    const gained = [...campaign.operators.applicable(this.having(world, actor, lacked), actor, together),
      ...apart.flatMap(id => campaign.operators.applicable(
        this.having(world, actor, lacked, asks.refused.get(id)), actor, new Set([id])))]
      .filter(op => !legal.has(op.id));
    for (const { skill, only } of lacking) {
      // A world where the company has it is supposed only where something that asks for it opened.
      const asking = gained.filter(op => only.has(op.schema ?? op.id));
      if (!asking.length) { continue; }
      const one = world.apply([{ kind: 'assert', call: ModuleWriter.call('capable', actor, skill.id) }]);
      const opened = asking.filter(op => one.test(op.requires) && one.admits(op.success));
      for (const row of ActionPresentation.choices(opened, campaign.schemaList)) {
        const or = this.instead(campaign, row.action, needs, skill.id).filter(n => n !== skill.name);
        const had = 'thing' in skill ? undefined : SkillSources.where(campaign, skill.id);
        const knower = 'thing' in skill ? undefined : Spells.unready(campaign, creatures, skill.id);
        wanting.push({ ...row, skill: skill.id, name: skill.name, or, ...'thing' in skill ? { thing: true } : {},
          ...had ? { had } : {}, ...knower ? { knower } : {} });
      }
    }
    // One choice wanting a skill or a thing is told once, by the first that opens it (the skill, with the thing as
    // what else would do).
    const once = wanting.filter((w, i) => wanting.findIndex(x => x.choice.id === w.choice.id) === i);
    return { uses, wanting: once };
  }
  // The world as it would be if the company had these skills, but for those left out.
  private static having(world: World, actor: string, skills: ReadonlySet<string>, but?: ReadonlySet<string>): World {
    return world.apply([...skills].filter(x => !but?.has(x))
      .map(x => ({ kind: 'assert' as const, call: ModuleWriter.call('capable', actor, x) })));
  }
  // The kinds of thing what is here needs that nobody in the company is carrying, as one of each (a ten-foot pole).
  private static things(campaign: CampaignView, actor: string, near: readonly { args: readonly string[] }[]) {
    const skills = new Set(this.capabilities(campaign).map(e => e.id));
    return [...new Set(near.map(r => r.args[1]!))].filter(k => !skills.has(k)
      && !campaign.world.test(ModuleWriter.call('meets', actor, k)))
      .map(k => ({ id: k, name: this.called(campaign, k), thing: true }));
  }
  private static called(campaign: CampaignView, k: string): string {
    return ItemNames.called(campaign.catalog.find(k)?.name ?? EntityIndex.of(campaign.module.entities).byId.get(k)?.name
      ?? k.replace(/_/g, ' '));
  }
  // What else a choice's thing or way would take in place of a skill: the kinds of thing that would do. Of what wants
  // the skill alone: to slip past a keeper wants stealth, and a rope that the way behind it asks for does not stand in
  // for it ("needs stealth or a coil of rope, and the company has neither", to one with the rope in hand: OR-14179).
  private static instead(campaign: CampaignView, action: Operator,
    needs: readonly { args: readonly string[] }[], skill: string): string[] {
    const wants = new Set(needs.filter(r => r.args[1] === skill).map(r => r.args[0]!));
    const bound = Object.values(action.bindings ?? {}).filter(x => wants.has(x));
    const skills = new Set(this.capabilities(campaign).map(e => e.id));
    return [...new Set(needs.filter(r => bound.includes(r.args[0]!) && !skills.has(r.args[1]!)).map(r => r.args[1]!))]
      .map(k => this.called(campaign, k));
  }
}
