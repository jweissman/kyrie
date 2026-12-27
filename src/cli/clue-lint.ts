import type { CampaignLint } from './campaign-lint';
import { LintSource } from './lint-source';

// Something declared to be learned that nothing in the module teaches: an act, a talk, a sight, a rule, what somebody
// knows and tells, or a deduction. The Bumping at Fendley's third memory of the stone was one, so that the three could
// never be put together, and reach only said that nobody had put them together.
export class ClueLint {
  static run(lint: CampaignLint) {
    const facts = lint.module.entities.filter(e => e.type === 'fact' && e.id.includes('__'));
    if (!facts.length) { return; }
    const taught = this.taught(lint);
    for (const f of facts.filter(x => !taught.has(x.id))) {
      // The story's own: one a kit has and this story does without (its hint, its board's news) is the kit's.
      // Nor a fact that is a kind of thing and nothing learned (`Entity lc_cult: fact "…"`).
      const at = LintSource.at(lint.path, f.id, 'Discovery');
      if (!at || /(?:^|\/)data\/(?:goings-on|kits|situations)\//.test(at)) { continue; }
      lint.add('warning', 'untaught', `${at}${f.id} is taught by nothing: no act, talk, sight or rule teaches it, and `
        + 'nobody is told of it');
    }
  }
  private static taught(lint: CampaignLint): Set<string> {
    const { actions, rules, observations, initial } = lint.module;
    // (Every Discovery is established from the start: that it is so, not that anyone knows it.)
    const start = initial.filter(c => !(c.kind === 'assert' && c.call.name === 'established'));
    const given = JSON.stringify([actions.map(a => ({ ...a, requires: undefined })), start,
      (rules ?? []).map(r => [r.effects, r.teaches]), (observations ?? []).map(o => o.teaches)]);
    return new Set(given.match(/\w+__\w+/g));
  }
}
