import { describe, expect, it } from 'bun:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { ModuleParser, MercyPhrases, SceneLowering, WorldReceipts } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PlaySession } from '../../src/session/play-session';
import { Played } from '../support/played';

// OR-7968 (the language track's gate 2; asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28) §1):
// every Action and Topic has one installation-qualified identity, carried in the module made (conformed) and qualified
// as it is installed; every reference to one is bound or refused before installation, where it was written; and the
// committed act's event and receipt read the identity off the act carried out, so that an act an installation renames
// is still the act it is.
const phrases = MercyPhrases.library(readFileSync(join(import.meta.dir, '../../data/rules/scene.mercy'), 'utf8'),
  'scene.mercy');
const bell = (more = '') => `Module bell "A bell" {
  Place yard "the yard" is wilderness.
  Situation peal "The bells" at yard {
    Core toll "the bell rings" resolved when done(ring).
    Done when done(ring).
  }
  Event ring at yard when done(ring) "A peal rolls over the fields.".
  Action ring(actor: group) "Ring the bell" once {
    Requires able(actor)${more}. Time 1.
  }
}`;
const home = `Module home "Home" {
  Place field "a field" is wilderness.
  Place barley "the barley" is room within field at 0, 0.
  Company party "You" of 1 at barley.
  // Its own wait: the shared rules' (core's) wait too, so its installation stores it as its own_ (ModuleShadow).
  Action wait(actor: group) "Wait by the barley" {
    Requires able(actor) and not done(ring). Time 1.
  }
  Action ring(actor: group) "Ring the hand-bell" once {
    Requires able(actor). Time 1.
  }
}`;
function campaign(dir: string, bellText: string) {
  writeFileSync(join(dir, 'home.kyr'), home);
  writeFileSync(join(dir, 'bell.kyr'), bellText);
  writeFileSync(join(dir, 'home.json'), JSON.stringify({ version: 1, source: ['home.kyr'], rules: ['core'],
    globals: ['party'], exports: { party: 'party' } }));
  writeFileSync(join(dir, 'bell.json'), JSON.stringify({ version: 1, source: ['bell.kyr'], rules: ['core'] }));
  writeFileSync(join(dir, 'probe.campaign.json'), JSON.stringify({ version: 1, name: 'Probe: act identity',
    modules: [{ id: 'home', bundle: 'home.json' }, { id: 'east', bundle: 'bell.json' },
      { id: 'west', bundle: 'bell.json' }], party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] }));
  return join(dir, 'probe.campaign.json');
}
async function within<T>(run: (dir: string) => Promise<T>): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'kyrie-act-identity-'));
  try { return await run(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}

describe('an act known by its identity (OR-7968)', () => {
  it('is given one as its module is made, its references bound or left to its installation, each where written', () => {
    const m = ModuleParser.parse(home);
    expect(m.actions.map(a => a.identity)).toEqual([{ installation: 'home', declaration: 'wait' },
      { installation: 'home', declaration: 'ring' }]);
    const done = m.bound.acts.find(r => r.name === 'ring')!;
    expect(done).toMatchObject({ within: 'act:wait', to: { installation: 'home', declaration: 'ring' } });
    // At the column its name was written: `done(ring)` on the wait's Requires line.
    const line = home.split('\n')[done.span!.line! - 1]!;
    expect(line.slice(done.span!.column! - 1)).toStartWith('ring)');
  });
  it('keeps the line its author wrote where the Kyr is a scene script\'s lowering', () => {
    const script = ['---', 'id: chime', 'title: A chime', '---', '```kyr', 'Place quay "the quay" is room at 0, 0 outdoors.',
      'Action pay(actor: group) "Pay the toll" { Requires able(actor) and not done(nope). Time 1. }', '```',
      'SCENE toll at quay', '*The toll-gate creaks.*', ''].join('\n');
    const kyr = SceneLowering.lower([{ file: 'chime.scene', text: script }], phrases).modules[0]!.kyr;
    const nope = ModuleParser.parse(kyr).bound.acts.find(r => r.name === 'nope')!;
    expect(nope.to).toBeUndefined();
    expect(nope.authored).toMatchObject({ file: 'chime.scene', line: 7 });
    expect(script.split('\n')[6]!.slice(nope.authored!.column - 1)).toStartWith('nope)');
  });
  it('two installations of same-named acts keep distinct identities; a renamed act keeps its own', async () => {
    await within(async dir => {
      const s = await PlaySession.start(campaign(dir, bell()), 'act-identity', new NodeBundleSource());
      const ids = (id: string) => s.campaign.module.actions.find(a => a.id === id)?.identity;
      expect(ids('east__ring')).toEqual({ installation: 'east', declaration: 'ring' });
      expect(ids('west__ring')).toEqual({ installation: 'west', declaration: 'ring' });
      expect(ids('home__ring')).toEqual({ installation: 'home', declaration: 'ring' });
      // Stored as its own (renamed apart from the shared rules' wait), and still the wait its module declared.
      expect(ids('home__own_wait')).toEqual({ installation: 'home', declaration: 'wait' });
      expect(ids('wait')).toEqual({ installation: 'world_core', declaration: 'wait' });
    });
  }, 20000);
  it('is what the committed act\'s event and receipt record, whatever its installation stores it by', async () => {
    await within(async dir => {
      const s = await PlaySession.start(campaign(dir, bell()), 'act-identity', new NodeBundleSource());
      const own = s.campaign.offered().find(a => a.schema === 'home__own_wait')!;
      const event = await Played.perform(s, own.id);
      expect(event.action).toBe(own.id);
      expect(event.act).toEqual({ installation: 'home', declaration: 'wait' });
      expect(s.receipts.at(-1)!.act).toEqual({ installation: 'home', declaration: 'wait' });
      const shared = s.campaign.offered().find(a => a.schema === 'wait')!;
      await Played.perform(s, shared.id);
      expect(s.receipts.at(-1)!.act).toEqual({ installation: 'world_core', declaration: 'wait' });
    });
  }, 20000);
  it('keeps one receipt for each installation\'s act, by its identity, through a save and a resume (OR-7634)', async () => {
    await within(async dir => {
      const s = await PlaySession.start(campaign(dir, bell()), 'act-identity', new NodeBundleSource());
      const offered = (schema: string) => s.campaign.offered().some(a => a.schema === schema);
      await Played.perform(s, s.campaign.offered().find(a => a.schema === 'east__ring')!.id);
      expect(WorldReceipts.held(s.campaign.world)).toEqual([{ installation: 'east', declaration: 'ring' }]);
      // East's bell is rung once; west's is another act, and home's wait reads home's own ring's receipt.
      expect([offered('east__ring'), offered('west__ring'), offered('home__own_wait')]).toEqual([false, true, true]);
      expect(WorldReceipts.source(s.campaign.module, 'east:act:ring')?.id).toBe('east__ring');
      await Played.perform(s, s.campaign.offered().find(a => a.schema === 'home__ring')!.id);
      expect(offered('home__own_wait')).toBe(false);
      const resumed = PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint())) as ReturnType<PlaySession['checkpoint']>);
      const phases = resumed.campaign.module.semantic!.filter(r => r.name === 'peal');
      expect(phases).toHaveLength(2);
      for (const r of phases) {
        expect(r.reads).toContain('receipt');
        expect(r.phases.find(p => p.id === 'toll')!.serves).toContain('ring');
        const done = r.phases.find(p => p.id === 'done')!;
        expect(resumed.campaign.world.test(done.holds)).toBe(r.names!.installation === 'east');
      }
      const rules = resumed.campaign.world.related('receipt').map(c => c.args[0]).filter(k => k?.includes(':rule:ring'));
      expect(rules).toEqual(['east:rule:ring']);
      expect(WorldReceipts.held(resumed.campaign.world)).toEqual(WorldReceipts.held(s.campaign.world));
      expect(resumed.campaign.offered().some(a => a.schema === 'home__own_wait')).toBe(false);
    });
  }, 20000);
  it('refuses a reference to no act before installation, where it was written', async () => {
    await within(async dir => {
      const text = bell(' and not done(nope)'), line = text.split('\n').findIndex(l => l.includes('done(nope)')) + 1;
      const refused = await PlaySession.start(campaign(dir, text), 'act-identity', new NodeBundleSource())
        .then(() => '', (e: Error) => e.message);
      expect(refused).toContain(`bell.kyr:${line}:`);
      expect(refused).toContain('nope (in act:ring) is no action or topic of east');
    });
  }, 20000);
});
