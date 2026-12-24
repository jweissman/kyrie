import type { CampaignView } from '../campaign-view';
import { EntityIndex, type Operator, type Predicate, ModuleWriter, ItemNames } from 'kyr-lang';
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
}
interface Call { kind: 'call'; name: string; args: string[] }
// Which schemas name a skill outright, and which ask for whatever a thing or a way needs.
interface Shape { named: Map<string, Set<string>>; needing: Set<string> }
// Who does each skilled choice, and what a skill the company lacks would open.
interface Read { uses: Map<string, string[]>; wanting: Wanting[] }
// How the company's skills bear on what it can do here: which skill each choice relies on (and so who does it),
// and what the company could do if anyone in it had a skill it lacks, read from the same legal commands in a world
// that differs by that one skill. Nothing is assumed about any particular skill or place.
export class SkillReading {
  // The skills a schema names outright (capable(actor, lore)), and the schemas that ask for whatever a thing or a
  // way needs (equippedFor, meets): a change that needs lockwork, a way that needs climbing.
  private static calls(p: Predicate | undefined, out: Call[] = []): Call[] {
    if (!p) { return out; }
    const node = p as unknown as { kind: string; name?: string; args?: string[]; left?: Predicate; right?: Predicate;
      value?: Predicate };
    if (node.kind === 'call' && node.name) { out.push(node as Call); }
    if (node.kind === 'and' || node.kind === 'or') { this.calls(node.left, out); this.calls(node.right, out); }
    if (node.kind === 'not') { this.calls(node.value, out); }
    return out;
  }
  // Read once for a module's actions (and again if they grow), not for every screen.
  private static readonly shapes = new WeakMap<readonly Operator[], { length: number; shape: Shape }>();
  private static shape(campaign: CampaignView): Shape {
    const actions = campaign.module.actions, kept = this.shapes.get(actions);
    if (kept?.length === actions.length) { return kept.shape; }
    const shape = this.shaped(campaign);
    this.shapes.set(actions, { length: actions.length, shape });
    return shape;
  }
  private static shaped(campaign: CampaignView): Shape {
    const named = new Map<string, Set<string>>(), needing = new Set<string>();
    for (const a of campaign.module.actions) {
      const params = new Set((a.parameters ?? []).map(p => p.name));
      for (const c of this.calls(a.requires)) {
        if (c.name === 'capable' && c.args[1] && !params.has(c.args[1])) {
          (named.get(c.args[1]) ?? named.set(c.args[1], new Set()).get(c.args[1])!).add(a.id);
        }
        if (['equippedFor', 'meets'].includes(c.name) && a.id !== 'go') { needing.add(a.id); }
      }
    }
    return { named, needing };
  }
  // The module's skills, by its entities' index: every entity of the world had been gone through for them, three times
  // a screen (OR-863).
  private static capabilities(campaign: CampaignView) { return EntityIndex.of(campaign.module.entities).typed('capability'); }
  private static has(campaign: CampaignView, actor: string, skill: string): boolean {
    return campaign.world.test(ModuleWriter.call('capable', actor, skill));
  }
  // The things at the company's place, the ways out of it and what is on or guards them, and their changes.
  // Read by each relation's index, not by going through every fact the world holds.
  private static near(campaign: CampaignView, actor: string): Set<string> {
    const world = campaign.world, here = world.one('at', actor);
    if (here === undefined) { return new Set(); }
    const ways = new Set(this.firsts(world, 'connects', here));
    const things = new Set([...this.firsts(world, 'at', here),
      ...[...ways].flatMap(w => [...this.firsts(world, 'on', w), ...this.firsts(world, 'guards', w)])]);
    const changes = [...things].flatMap(t => this.firsts(world, 'changeOf', t));
    return new Set([...ways, ...things, ...changes]);
  }
  // Whatever stands in a relation to this one (on(?, way)).
  private static firsts(world: CampaignView['world'], name: string, second: string): string[] {
    return world.relatedTo(name, second).map(r => r.args[0]!);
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
    const { named, needing } = this.shape(campaign);
    const live = campaign.readout, you = live.partyIds[0];
    const creatures = live.creatures.filter(c => live.partyIds.includes(c.id));
    const needs = world.related('needs');
    // Who does a skilled choice: the providers of the skill it names, or of what its thing or way needs.
    for (const op of PlayerRevision.of(campaign).offered) {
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
    // Only needs of what is near the company count: the things here, the ways out, and what stands on them.
    const legal = new Set(PlayerRevision.of(campaign).offered.map(a => a.id)), near = this.near(campaign, actor);
    const nearNeeds = needs.filter(r => near.has(r.args[0]!));
    const lacking = [...this.capabilities(campaign).filter(e => !this.has(campaign, actor, e.id))
      .map(skill => ({ skill, only: new Set([...named.get(skill.id) ?? [],
        ...nearNeeds.some(r => r.args[1] === skill.id) ? needing : []]) })), ...this.things(campaign, actor, nearNeeds)
      .map(skill => ({ skill, only: needing }))].filter(l => l.only.size);
    if (!lacking.length) { return { uses, wanting }; }
    // Grounded once, as if the company had every skill it lacks; each choice that opens is kept for the one skill
    // that opens it alone.
    const all = world.apply(lacking.map(l => ({ kind: 'assert' as const,
      call: ModuleWriter.call('capable', actor, l.skill.id) })));
    const gained = campaign.operators.applicable(all, actor, new Set(lacking.flatMap(l => [...l.only])))
      .filter(op => !legal.has(op.id));
    for (const { skill, only } of lacking) {
      const one = world.apply([{ kind: 'assert', call: ModuleWriter.call('capable', actor, skill.id) }]);
      const opened = gained.filter(op => only.has(op.schema ?? op.id) && one.test(op.requires)
        && one.admits(op.success));
      for (const row of ActionPresentation.choices(opened, campaign.schemaList)) {
        const or = this.instead(campaign, row.action, needs).filter(n => n !== skill.name);
        const had = 'thing' in skill ? undefined : SkillSources.where(campaign, skill.id);
        wanting.push({ ...row, skill: skill.id, name: skill.name, or, ...'thing' in skill ? { thing: true } : {},
          ...had ? { had } : {} });
      }
    }
    // One choice wanting a skill or a thing is told once, by the first that opens it (the skill, with the thing as
    // what else would do).
    const once = wanting.filter((w, i) => wanting.findIndex(x => x.choice.id === w.choice.id) === i);
    return { uses, wanting: once };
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
  // What else a choice's thing or way would take, besides a skill: the kinds of thing that would do.
  private static instead(campaign: CampaignView, action: Operator,
    needs: readonly { args: readonly string[] }[]): string[] {
    const bound = Object.values(action.bindings ?? {}), skills = new Set(this.capabilities(campaign).map(e => e.id));
    return [...new Set(needs.filter(r => bound.includes(r.args[0]!) && !skills.has(r.args[1]!)).map(r => r.args[1]!))]
      .map(k => this.called(campaign, k));
  }
}
