import { describe, expect, it, spyOn } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { PlaySession } from '../../src/session/play-session';
import { Content } from '../../src/content';
import { AskedAbout } from '../../src/presentation/asked-about';
import { AttentionReads } from '../../src/presentation/attention-reads';
import { Acts } from '../../src/process';

// What the attention reads of every act of the module, worked out while the player reads (AttentionReads.ready: the
// host's idle slot, the runner's idle; OR-4881's first telling leg) changes nothing it reads: the schemas a leg grounds
// are those of a game where nothing was readied, and the acts that teach, carried across the outlaws' hold and folk
// joined, are those the joined module's acts say.
const start = (id: string) => PlaySession.start('test/fixtures/fells/campaign.json', id, NodeBundleSource.shared);
const read = (s: PlaySession, signs: string[]) => [...AttentionReads.schemas(s.campaign, signs)].sort();
describe('the attention readied while the player reads', () => {
  it('reads what a game readied nowhere reads, before and after a join', async () => {
    const [a, b] = [await start('attention-ready'), await start('attention-ready')];
    const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
      Content.vocabulary(), 'attention-ready');
    const signs = ['', ...a.campaign.module.entities.slice(0, 40).map(e => e.id)];
    AttentionReads.ready(a.campaign);
    expect(read(a, signs)).toEqual(read(b, signs));
    for (const s of [a, b]) {
      for (const id of ['fellHold', 'fellFolk']) {
        await s.campaign.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared, false, true);
        if (s === a) { AttentionReads.ready(s.campaign); }
      }
    }
    expect(read(a, signs)).toEqual(read(b, signs));
    const acts = a.campaign.module.actions;
    expect(Acts.teaching(a.campaign.module)).toEqual(acts
      .filter(x => x.success.some(c => c.kind === 'assert' && c.call.name === 'knows')).map(x => x.id));
  }, 30000);
  it('has read what every question rests on before a press asks it', async () => {
    const { campaign } = await start('attention-asked'), facts = spyOn(AskedAbout, 'facts');
    try {
      AttentionReads.ready(campaign);
      expect(facts.mock.calls.length).toBe(campaign.module.actions.filter(a => a.topic).length);
      facts.mockClear();
      AskedAbout.marked(campaign, [{ parts: [{ text: 'Boots stand at the stair.', teaches: 'boots' }] }]);
      expect(facts).not.toHaveBeenCalled();
    } finally { facts.mockRestore(); }
  }, 30000);
});
