import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { PlayTool } from '../../../src/cli/play-tool';
import { ModuleDrafts } from '../../../src/campaign/module-drafts';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { StudioReplay } from '../../../src/composition/studio-replay';
import { StudioSources } from '../../../src/composition/studio-sources';
import { Journey } from '../../../src/session/journey';

// The minimal Studio (OR-8136; the owner, 9 December: "opening the source of an experienced scene, making a meaningful
// change, validating it and replaying it should become an extremely inexpensive operation"). Held headlessly: a row
// and a told line of the oubliette carry the file and line an author wrote them at (the scene script's own line, not
// the Kyr it lowers to); and a question added to Wenna in the script, the session's commands replayed to the same
// point read it, and asking it tells what was written. One drawn life and one replay of it, about eight seconds.
const scene = 'data/openings/oubliette/opening.scene', kyr = 'data/openings/oubliette/opening.kyr';
const lit = ['Strike a match', 'Strike the second match', 'Strike the last match', 'Feel through the straw'];
const added = `---
SCENE wenna-wheel with wenna
> [id wenna_wheel] [once] Ask Wenna why the wheel stands still
WENNA. Morrow's men drove a spoke through the paddles at midnight. Father says it cracks the axle if they turn it.
`;
const ends = (file: string | undefined, path: string) => !!file && file.endsWith(path);

describe('the minimal Studio: from a row or a line to its source, and an edit replayed to the same point', () => {
  let journey: Journey;
  beforeAll(async () => {
    ModuleDrafts.studio = true;
    journey = (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Aud', '--opening',
      'oubliette']))).journey;
    await journey.play(...lit);
  }, 30000);
  afterAll(() => { ModuleDrafts.studio = false; });

  it('gives a row and a told line the file and line they were written at', async () => {
    const text = await readFile(kyr, 'utf8'), lines = text.split('\n');
    const view = await StudioSources.view(journey.session, NodeBundleSource.shared);
    // A topic of the opening's Kyr, at its declaration's line.
    const who = view.rows.find(r => r.command === 'oubliette__wenna_who')?.source;
    expect(ends(who?.file, kyr)).toBe(true);
    expect(lines[who!.line - 1]).toContain('Topic wenna_who');
    // A shared act on someone the opening wrote (Talk to Wenna Hale) is at that person's declaration.
    const talk = view.rows.find(r => r.command.startsWith('talk_to('))?.source;
    expect(lines[talk!.line - 1]).toContain('Person wenna');
    // A told line of the script (the yard's daylight is the script's; the pit's dark is the Kyr's): each at its line.
    const told = view.told.find(l => l.id === 'oubliette__wenna_seen')?.source;
    expect(lines[told!.line - 1]).toContain('Observe wenna_seen');
    const yard = await new StudioSources(journey.campaign, NodeBundleSource.shared).of('oubliette__yard_seen');
    expect(ends(yard?.file, scene)).toBe(true);
    expect((await readFile(scene, 'utf8')).split('\n')[yard!.line - 1]).toContain('[id yard_seen]');
  });

  it('replays the commands to the same point after an edit, and the edit is there to ask', async () => {
    const was = await readFile(scene, 'utf8');
    const edited = was.replace('cast: captain (Captain Morrow)', 'cast: captain (Captain Morrow), wenna (Wenna Hale)')
      + added;
    const source = StudioReplay.over(NodeBundleSource.shared, { [scene]: edited });
    const replayed = await StudioReplay.replay(journey.session.transcript, source);
    expect(replayed.stopped).toBeUndefined();
    expect(replayed.steps).toBe(lit.length);
    const again = Journey.of(replayed.session);
    // The same point: the same place and watch as the session replayed.
    expect(again.at('party')).toBe(journey.at('party'));
    const view = await StudioSources.view(replayed.session, source);
    const row = view.rows.find(r => r.label === 'Ask Wenna why the wheel stands still');
    expect(row?.command).toBe('oubliette__wenna_wheel');
    expect(ends(row?.source?.file, scene)).toBe(true);
    expect(edited.split('\n')[row!.source!.line - 1]).toContain('[id wenna_wheel]');
    expect(await again.play('Ask Wenna why the wheel stands still')).toContain('drove a spoke through the paddles');
  }, 30000);

  it('says where a replay stops when an edit takes a command away', async () => {
    const was = await readFile(kyr, 'utf8');
    const source = StudioReplay.over(NodeBundleSource.shared,
      { [kyr]: was.replace('Action feel_straw', 'Action grope_straw') });
    const replayed = await StudioReplay.replay(journey.session.transcript, source);
    expect(replayed.stopped?.step).toBe(lit.length);
    expect(replayed.stopped?.command).toBe('oubliette__feel_straw');
  }, 30000);
});
