import { ActionSchemas } from '../campaign/action-schemas';
import type { Operator, ExitDefinition } from 'kyr-lang';
import { SpellActs } from '../record';
import { ActIndex } from './act-index';
import { PlayCensus } from './play-census';

export interface PublicChoice {
  interaction?: 'inventory' | 'training' | 'spell' | 'door' | 'search';
  id: string; name: string; time: number; encounter: boolean;
  description?: string; speaker?: string; category?: string; targets?: string[]; movement?: ExitDefinition;
  // Its words with everyone by name, where the one who plays stands in it (RowPerson): what its row's id is made of,
  // and what alike rows are known by, whoever plays.
  keyed?: string;
  // What doing it takes from the purse (ChoiceWording.costs): a talk opened never says it as it opens (OR-9890).
  fee?: number;
  // Whether, failed, it cannot be tried again (ChoiceWording.closes).
  final?: true;
  // How many minutes a press spends, half an hour or more (ChoiceWording.spends).
  spends?: number;
  // What follows from it that its words leave out: a load that slows the company, a lamp with no oil
  // (ChoiceWording.follows).
  follows?: string;
  // How its try looks to whoever would make it, as its words say it (ChoiceWording.odds).
  looks?: string;
  // Who of the company would make its try, where it is not the one who plays (ChoiceWording.hand).
  hand?: string;
  // Whether it rules out others said to the same person, offered now (Alternatives.said): a talk opened never says it
  // as it opens either, the words left for the player to choose among (OR-10432).
  decides?: true;
}
// Author label templates name the parameters a player may see; the rest stay implied by the situation.
export class ActionPresentation {
  static present(action: Operator, schemas: readonly Operator[]): PublicChoice {
    const schema = ActIndex.of(schemas).get(action.schema);
    const encounter = action.resolve?.name === 'combat', time = action.time;
    const kind = action.schema ?? action.id;
    const category = ['pay', 'give_food'].includes(kind) ? 'gift' : action.speaker || ['tell', 'ask'].includes(kind) ? 'conversation' :
      action.movement || ['travel', 'walk', 'cross', 'passage', 'climb', 'risk_passage',
        'cleared_passage', 'escort'].includes(kind) ? 'travel' :
        ['rest', 'rest_unfed', 'field_spell', 'eat'].includes(kind) ? 'care' : ['learn_reward', 'take_item', 'buy_item'].includes(kind) ? 'reward' :
          encounter ? 'combat' : kind.startsWith('wait') ? 'wait' : kind === 'examine' ? 'investigate' : 'interact';
    const detail = { ...(this.interaction(action) ? { interaction: this.interaction(action) } : {}),
      targets: [...new Set([...(Object.entries(action.bindings ?? {}).filter(([key]) => key !== 'actor'
        && schema?.parameters?.find(p => p.name === key)?.type !== 'fact')
        .map(([, value]) => value)),
      ...(action.movement ? [action.movement.destination,
        ...(action.movement.door ? [action.movement.door] : [])] : []),
      ...(action.searchPlace ? [action.searchPlace] : [])])],
      ...(action.movement ? { movement: action.movement } : {}),
      ...(action.description ? { description: action.description } : {}), category,
      ...(action.speaker ? { speaker: action.speaker } : {}) };
    // One a spell is cast for is its own row, known by its whole id: the act's and the cast's.
    if (!schema || !action.bindings || SpellActs.cast(action)) {
      return { id: action.id, name: action.name, time, encounter, ...detail };
    }
    const shown = ActionSchemas.placeholders(schema.name).filter(name => schema.parameters?.some(p => p.name === name));
    const implicit = !!action.speaker || (schema.parameters ?? []).every(p => p.name === 'actor');
    if (!shown.length && !implicit) { return { id: action.id, name: action.name, time, encounter, ...detail }; }
    const id = shown.length ? `${schema.id}(${shown.map(name => action.bindings![name]).join(',')})` : schema.id;
    return { id, name: action.name, time, encounter, ...detail };
  }
  private static interaction(action: Operator): PublicChoice['interaction'] {
    if (['acquire', 'purchase', 'purchase_lot', 'equip', 'consume', 'transfer_item', 'drop'].includes(action.resolve?.name ?? '')) {
      return 'inventory';
    }
    if (action.resolve?.name === 'train') { return 'training'; }
    if (action.resolve?.name === 'invoke' || action.resolve?.name === 'petition'
      || action.resolve?.name === 'convey' || action.resolve?.name === 'rite') { return 'spell'; }
    if (['open_door', 'close_door', 'unlock_door', 'pick_door'].includes(action.schema ?? action.id)) { return 'door'; }
    if (action.searchPlace) { return 'search'; }
    return undefined;
  }
  static choices(available: readonly Operator[],
    schemas: readonly Operator[]): { choice: PublicChoice; action: Operator }[] {
    // One offer whose presenting throws is dropped and counted, the rest drawn (the soft prune: PlayCensus.row).
    const choices = available.flatMap(action => {
      const choice = PlayCensus.row(() => this.present(action, schemas), 'present', action.id);
      return choice ? [{ choice, action }] : [];
    });
    if (new Set(choices.map(c => c.choice.id)).size === choices.length) { return choices; }
    return this.apart(choices);
  }
  // Two acts the player would see as one, the same public id (the owner, 30 November: "Ambiguous public command",
  // a sev-0 thrown to the page at the portal stone's counterweight, a hard lock; drawn-first and two-beds before it):
  // never thrown. The same words are the same act done by other means ("needing brawn or crowbar", lowered once for
  // each), offered once, the first; other words are other acts, each told apart by every binding it has.
  static apart<T extends { choice: PublicChoice; action: Operator }>(choices: T[]): T[] {
    const groups = Map.groupBy(choices, c => c.choice.id), out: T[] = [];
    for (const group of groups.values()) {
      const kept = group.filter((c, i) => group.findIndex(d => d.choice.name === c.choice.name) === i);
      // Counted for the census: other acts that met one id as collided, and the same act grounded twice (the same
      // words, the same bindings: what its requirements ask met two ways) as twinned, one act offered once but a
      // grounding the census must see (OR-4701).
      const acts = group.filter((c, i) => group.findIndex(d => ActionPresentation.twins(c, d)) === i);
      PlayCensus.collided += acts.length - 1; PlayCensus.twinned += group.length - acts.length;
      if (kept.length === 1) { out.push(kept[0]!); continue; }
      out.push(...kept.map(c => ({ ...c, choice: { ...c.choice, id: `${c.action.schema ?? c.action.id}(${Object.values(
        c.action.bindings ?? {}).join(',')})` } })));
    }
    // Told apart by its bindings, an id could meet another's: the later of any two is numbered.
    const seen = new Map<string, number>();
    return out.map(c => {
      const n = seen.get(c.choice.id) ?? 0;
      seen.set(c.choice.id, n + 1);
      return n ? { ...c, choice: { ...c.choice, id: `${c.choice.id}#${n}` } } : c;
    });
  }
  private static twins(a: { choice: PublicChoice; action: Operator }, b: { choice: PublicChoice; action: Operator }) {
    return a.choice.name === b.choice.name
      && JSON.stringify(a.action.bindings ?? {}) === JSON.stringify(b.action.bindings ?? {});
  }
  // How many offered acts collided since the process began (the census and /health read it; never the page).
  static get collided(): number { return PlayCensus.collided; }
}
