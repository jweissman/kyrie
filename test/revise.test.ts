import { afterAll, describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { EditFaults } from '../src/cli/edit-faults';
import { KeptMoment } from '../src/cli/kept-moment';
import { MomentAgain } from '../src/cli/moment-again';
import { ReviseReport } from '../src/cli/revise-report';
import { ReviseTool } from '../src/cli/revise-tool';
import { Journey } from '../src/session/journey';
import { ThreeWagoners } from './support/three-wagoners';

// A line met in play, its source, an edit there, and the same moment again (`kyrie revise`, OR-13784): what is said
// now beside what was said, and whatever else the edit changed on the way, or where it ended the way.
class Revised {
  static readonly prologue = readFileSync(ThreeWagoners.template, 'utf8');
  static readonly dir = mkdtempSync(join(tmpdir(), 'kyrie-revise-'));
  static readonly story = join(this.dir, 'near/story.scene');
  // The talk of a small script: a second question that waits on what the first tells, and a third.
  private static readonly talk = ['---', 'id: near', 'title: near', 'cast: mara (Mara Venn)',
    'facts: the toll (Nobody pays the toll.)', '---', '## Glossary', 'the toll is known: knows(you, toll)',
    '---', 'PERSON mara: Mara Venn, at yard',
    'Role "a keeper". Ancestry human. Peaceable. Pronouns she. Manner stoic.', '---', 'SCENE talk with mara',
    '> [id ask_gate] [once] Ask who keeps the gate', 'MARA. I keep it for the whole of the valley.',
    '*She lifts the lantern off its nail.*', '(learn toll)',
    '> [id ask_toll] [when the toll is known] [once] Ask who pays the toll', 'MARA. Nobody has paid it since my father died.',
    '> [id ask_road] [once] Ask where the road goes', 'MARA. Over the hill and down to the salt pans.', ''].join('\n');
  static written(edit: (text: string) => string = t => t): void { this.put('near/story.scene', edit(this.talk)); }
  private static put(file: string, text: string): void {
    mkdirSync(dirname(join(this.dir, file)), { recursive: true });
    writeFileSync(join(this.dir, file), text);
  }
  // The command, as an author asks it, and all it says.
  static async asked(...args: string[]): Promise<{ code: number; said: string }> {
    const lines: string[] = [], code = await ReviseTool.main(args, l => lines.push(l));
    return { code, said: lines.join('\n') };
  }
  static readonly moment = join(this.dir, 'moment.json');
  // The three questions asked, kept as a moment.
  static async kept() {
    this.written();
    this.put('near/land.kyr', `Module near "Near" { Place yard "the yard" is wilderness.
      Company party "You" of 1 at yard. }`);
    this.put('near/module.json', JSON.stringify({ version: 1, source: ['land.kyr', 'story.scene'], rules: ['world'],
      globals: ['party'], exports: { party: 'party' } }));
    const { party } = JSON.parse(ThreeWagoners.files(true)['three-wagoners.campaign.json']!) as { party: unknown };
    this.put('near.campaign.json', JSON.stringify({ version: 1, name: 'Near',
      modules: [{ id: 'near', bundle: 'near/module.json' }], party }));
    return this.asked('keep', this.moment, '--force', join(this.dir, 'near.campaign.json'), 'Ask who keeps the gate',
      'Ask who pays the toll', 'Ask where the road goes');
  }
  static line(text: string, of: string): number { return text.split('\n').findIndex(l => l.includes(of)) + 1; }
  static row(of: string): number { return this.line(this.talk, of); }
  // The wagoner's question, asked in a world drawn from the template as it is, and again from one edited.
  static async drawn(prologue?: string) {
    const { source, written } = await ThreeWagoners.made(true, true, prologue);
    return { journey: await Journey.start(ThreeWagoners.scenario, 'story', { source }), sources: written };
  }
}
afterAll(() => { rmSync(Revised.dir, { recursive: true, force: true }); });

describe('a line of a template, revised', () => {
  const asked = 'Ask the wagoner what he is carrying, and where', { prologue } = Revised;
  it('is named by its file and line, and told as it was and as it is, with nothing else changed', async () => {
    const { journey, sources } = await Revised.drawn();
    const kept = await KeptMoment.keep(journey, { args: [], steps: [asked], sources });
    const at = Revised.line(prologue, 'Can you give me a hand?');
    expect(ReviseReport.where(kept, 'Can you give me a hand').join('\n')).toContain(`  ${ThreeWagoners.template}:${at}: Says `);
    const { journey: now } = await Revised.drawn(prologue.replace('Can you give me a hand?', 'Will you lift with me?'));
    const said = ReviseReport.again(kept, await MomentAgain.play(now, kept));
    expect(said[1]).toEndWith('was: ‘Meal for Ferry, and the wheel in the ditch a mile from town,’ he says. ‘Can you give me a hand?’');
    expect(said[2]).toEndWith('now: ‘Meal for Ferry, and the wheel in the ditch a mile from town,’ he says. ‘Will you lift with me?’');
    expect(said[3]).toStartWith('nothing else changed on the way');
  });
  it('that no longer compiles is said at its place in the template, and not in the Kyr drawn of it', async () => {
    const root = join(Revised.dir, 'tree'), file = join(root, ThreeWagoners.template);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, prologue);
    const files = EditFaults.files(root), head = prologue.split('\n').findIndex(l => l.includes(asked)) + 1;
    const edited = async (from: string, to: string) => {
      const text = prologue.replace(from, to);
      writeFileSync(file, text);
      const faults = EditFaults.since(files, root), [wrong] = faults.templates();
      return wrong ?? await Revised.drawn(text).then(() => 'it compiles', (e: Error) => faults.placed(e.message));
    };
    expect(await edited('Can you give me a hand?', 'Will you?')).toBe('it compiles');
    expect(await edited(`${asked}"`, asked)).toStartWith(`${ThreeWagoners.template}:${head}: a string of this line`);
    const column = prologue.split('\n')[head - 1]!.indexOf('state(cart, ditched)') + 1;
    expect(await edited(`${asked}" when state(cart, ditched)`, `${asked}" when state(crat, ditched)`))
      .toStartWith(`${ThreeWagoners.template}:${head}:${column}: `);
    expect(await edited('"\'Meal for {home}', '"\'Meal for {hme}'))
      .toMatch(new RegExp(`^${ThreeWagoners.template}:${head + 1}:\\d+: Text names unknown entity \\{hme\\}`));
    writeFileSync(file, prologue);
    expect(EditFaults.since(files, root).saved).toEqual([]);
  });
});

describe('a line of a scene, revised', () => {
  it('is named, edited on disk, and told anew; what else changed on the way is told after it', async () => {
    const kept = await Revised.kept();
    expect(kept.said).toContain(`story.scene:${Revised.row('salt pans')}: MARA. Over the hill`);
    const { said } = await Revised.asked('where', Revised.moment, 'lifts the lantern');
    expect(said).toContain('1. [Ask who keeps the gate]');
    expect(said).toContain(`story.scene:${Revised.row('lantern')}: *She lifts`);
    Revised.written(t => t.replace('down to the salt pans', 'down to the sea'));
    const one = await Revised.asked('again', Revised.moment);
    expect(one.code).toBe(0);
    expect(one.said).toMatch(/was: .*salt pans.*\n {2}now: .*down to the sea.*\nnothing else/);
    Revised.written(t => t.replace('salt pans', 'sea').replace('since my father died', 'in my time'));
    const two = await Revised.asked('again', Revised.moment);
    expect(two.code).toBe(0);
    const [last, way] = two.said.split('\nchanged on the way too:\n');
    expect(last).toMatch(/now: .*to the sea/);
    expect(way).toMatch(/^2\. \[Ask who pays the toll\]\n {2}was: .*\n {2}now: .*in my time/);
  });
  it('that ends the way is told by the step and why, and what came after it is not played', async () => {
    await Revised.kept();
    Revised.written(t => t.replace('(learn toll)\n', ''));
    const first = await Revised.asked('again', Revised.moment);
    expect(first.code).toBe(1);
    expect(first.said).toMatch(/PARTED at step 1 of 3, \[Ask who keeps the gate\]: no longer: .*near__toll/);
    expect(first.said).toEndWith('not played, as they would be another play: Ask who pays the toll'
      + ' | Ask where the road goes');
    Revised.written(t => t.replace('[when the toll is known]', '[when not the toll is known]'));
    const { said } = await Revised.asked('again', Revised.moment);
    expect(said).toContain('PARTED at step 2 of 3, [Ask who pays the toll]: it is not offered, as its condition '
      + 'fails: not ');
    expect(said).toContain('near__toll');
    Revised.written(t => t.replace('id ask_toll', 'id ask_due'));
    expect((await Revised.asked('again', Revised.moment)).said).toContain(
      'nothing is declared as near__ask_toll now; a choice of the same words is offered: near__ask_due');
    Revised.written(t => t.replace('(learn toll)', '(learns toll)'));
    expect((await Revised.asked('again', Revised.moment)).said)
      .toMatch(new RegExp(`it does not compile:\\n.*near/story\\.scene:${Revised.row('(learn')}: `));
  });
});
