import type { Campaign } from '../../campaign/campaign';
import { FictionalTime } from '../../time/fictional-time';

// Closed projections of the current simulation. A missing relation is different from an empty one.
// No native queries, arbitrary predicates, advance of the clock or speculative execution.
export class PlayInquiry {
  static readonly views = ['topology', 'beliefs', 'allegiances', 'undertakings', 'clocks'] as const;
  private static readonly relations = {
    topology: ['at', 'connects', 'on', 'inside'],
    beliefs: ['knows', 'assumesFalse', 'believes', 'doubts', 'refutes', 'heardOf', 'passesTo', 'reasoned'],
    allegiances: ['hostile', 'serves', 'inDebtTo', 'holdsOffice', 'guild_member', 'memberOf', 'scorns'],
    undertakings: ['pursues', 'won', 'foiled', 'engaged_in', 'assails'],
    clocks: [],
  };
  static read(campaign: Campaign, input: Record<string, unknown>) {
    const view = this.views.find(v => input.view === v);
    if (!view) { throw new Error('Unsupported DM view'); }
    const { world, state } = campaign, filter = input.id, page = Number(input.from ?? 0);
    if (!Number.isSafeInteger(page) || page < 0 || (filter !== undefined && typeof filter !== 'string')) {
      throw new Error('Invalid inspection range or subject');
    }
    const limit = Math.min(100, Math.max(1, Number(input.limit ?? 30)));
    if (!Number.isInteger(limit)) { throw new Error('Invalid limit'); }
    const names: string[] = this.relations[view];
    const measures = view === 'clocks' ? ['watch', 'untilDark', 'untilLight', 'untilTurn',
      'longman__hiringEnds', 'longman__crewDue']
      : view === 'beliefs' ? ['conviction'] : [];
    const facts = [...world.view.relations.filter(c => names.includes(c.name))
      .map(c => ({ name: c.name, args: c.args })), ...world.view.measures.filter(m =>
      measures.includes(m.call.name)).map(m => ({ name: m.call.name, args: m.call.args, value: m.value }))]
      .filter(c => filter === undefined || c.args.includes(filter));
    const rows = facts.slice(page, page + limit), ids = new Set(rows.flatMap(r => r.args));
    const entities = campaign.module.entities.filter(e => ids.has(e.id))
      .map(({ id, name, type }) => ({ id, name, type }));
    return { view, from: page, total: facts.length, rows, entities,
      clock: FictionalTime.at(state.elapsed, state.minutes),
      absent: [...names.filter(n => !world.relates(n)), ...measures.filter(n => !world.measures(n))],
      limitations: ['Only listed relations are projected', 'No general forecast or inference of hidden intentions'] };
  }
}
