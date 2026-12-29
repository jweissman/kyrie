// `kyrie new`: an adventure begun, with everything it needs to be played, linted, tested and placed in a generated
// world: its module (a region, a town, a room and the company in a file of its own), its campaign, a placed bundle,
// the steps of a first journey, and a journey test that plays them. Or a part of an adventure that is there (a scene,
// an item, a chapter, a character: see new-parts, new-character), or a site of the generator's library (new-site).
// Each is a working example: it lints clean and its test passes as written. Nothing it writes is overwritten.
//   bin/kyrie new <id> ["Title"] | new scene|item|chapter|character <id> --in <adventure> | new site <id>
import { existsSync, readdirSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Parts } from './new-parts';
import { Adventures, type Home } from './new-home';
import { Characters } from './new-character';
import { Sites } from './new-site';
import { AdventureNames } from './adventure-names';
import { LintSource } from './lint-source';

export class NewTool {
  // The scaffold's test company's one member: a name that is plainly no one's, never written into an adventure.
  static readonly tester = 'Tester';
  private static json(v: unknown): string { return `${JSON.stringify(v, null, 2)}\n`; }
  static files(id: string, title: string): Record<string, string> {
    const q = JSON.stringify.bind(JSON), json = NewTool.json.bind(NewTool);
    // Its country is a country of Imbar, the world's own (data/imbar), as every country is.
    const module = { version: 1, source: ['site.kyr', 'company.kyr'], rules: ['world'], globals: ['party'],
      canon: ['imbar'], exports: { party: 'party', region: 'country', road: 'road' } };
    return {
      [`data/adventures/${id}/site.kyr`]: [`Module ${id} ${q(title)} {`,
        `  Description ${q(`${title}: what it is, in a sentence.`)}.`,
        '  Place country "the country" is region within imbar.',
        '  Place town "the town" is settlement within country.',
        '  Place road "the road into town" is room within town outdoors.',
        '  Place square "the square" is room within town outdoors.',
        '  Passage gate "the town gate" is road between road and square taking 10 minutes.',
        '  Observe road_scene at road when true "The road comes up to a gate in a low wall.".',
        '  Observe square_scene at square when true "A square of trodden earth, and a well.".',
        '  // How it ends: Ending done "The End" when … "Here the story ends." also when … "And this, where this is so too.".',
        '}', ''].join('\n'),
      [`data/adventures/${id}/company.kyr`]: [`Module ${id} ${q(title)} {`,
        // Played alone, by a test company of one: placed in a world (placed.json), the world's own company comes in.
        '  Company party "You" of 1 at road.',
        '  Initially Set quantity(party, gold) to 10. Initially Set quantity(party, rations) to 2.', '}', ''].join('\n'),
      [`data/adventures/${id}/placed.kyr`]: [`Module ${id} ${q(title)} {`,
        '  // The country beyond a march of a generated world: the company that comes in by the road is the world\'s own.',
        '  Entity party: group "Your company".', '}', ''].join('\n'),
      [`data/adventures/${id}/module.json`]: json(module),
      [`data/adventures/${id}/placed.json`]: json({ ...module, source: ['site.kyr', 'placed.kyr'], imports: ['party'],
        roles: { party: { type: 'group' } } }),
      [`data/campaigns/${id}.campaign.json`]: json({ version: 1, name: title,
        pitch: { heading: title, text: LintSource.blankPitch },
        modules: [{ id, bundle: `../adventures/${id}/module.json` }],
        // A test company for playing the adventure alone (bin/kyrie play), named as what it is, so that no author
        // takes it for a character to write for (AU-22, M19-75: "Elen gains …"); a player's own company is the world's.
        party: [{ name: NewTool.tester, raceId: 'elf', classId: 'ranger', backgroundId: 'hunter' }] }),
      [`data/adventures/${id}/NOTES.md`]: [`# ${title}: notes`, '', 'What it is for, who comes to it, and what is open.',
        '', '## Before you hand it in', '', '```', ...NewTool.path(id), '```', '',
        'Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.', '',
        `The campaign's company is a test company of one, ${NewTool.tester}: no line of the adventure names them, as no`
          + ' line names a player\'s company (a player comes with their own).', ''].join('\n'),
      // Its specs are its own folder's, played by test/adventures.test.ts, and never a file of test/: each adventure's
      // had been written there by this scaffold and rewritten when it was integrated (The Bumping at Fendley's).
      [`data/adventures/${id}/specs/walks.json`]: json({ arrive: ['^To the square'] }),
      [`data/adventures/${id}/specs/first.kyr`]: [`// ${title}, played by the labels a player sees: what each spec's`
        + ' words say is so once its steps are played (doc/dev/authoring.md).',
        '// "Roll pass." or "Roll fail." before a step says how its checks come out, whatever the seed.',
        `Module ${id}_first ${q(`${title}, the way in`)} {`,
        `  Spec arrives "the road comes into the square" seed ${id} {`, '    Play arrive.',
        '    Expect at(party, square).', '  }', '}', ''].join('\n'),
    };
  }
  // The author's path, in the order to take it, each with the question it answers (the owner, 20 November: an
  // adventure-writing agent missed verify, reach, voice repeats and the name lint): printed after scaffolding, and
  // kept in the adventure's NOTES.md; the whole checklist is doc/authoring/checklist.md.
  static path(id: string): string[] {
    const c = `data/campaigns/${id}.campaign.json`;
    return ['The author\'s path (doc/authoring/checklist.md), in this order:',
      `  bin/kyrie names <Surname> <Place> <relation> ... --in ${id}   is each name free, across every other adventure and`
        + ' the shared rules?',
      `  bin/kyrie lint ${c}   does it load and lint clean?`,
      `  bin/kyrie play ${c} --choices   does it play as you meant, by hand?`,
      `  bin/kyrie inspect --why fact ${c} "<fact>"   why is something so, or not?`,
      `  bin/kyrie reach ${c} --detail   what does a curious player never reach?`,
      `  bin/kyrie voice repeats data/adventures/${id}   which of your phrases come again and again?`,
      `  bin/kyrie test ${id}   do its specs play as written (data/adventures/${id}/specs)?`,
      `  bin/kyrie verify ${id} [--played "who, when, how far"]   all of it at once, before you hand it in`,
      `People or scenes in files of their own, if you like: bin/kyrie new character <id> --in ${id}`
        + ` [--major|--companion|…], bin/kyrie new scene <id> --in ${id}.`];
  }
  static readonly usage = ['usage: kyrie new <id> ["Title"]   an adventure (an id of lower-case letters and digits)',
    '       kyrie new scene|item|chapter <id> --in <adventure> [--from <place>]',
    `       kyrie new character <id> --in <adventure> [${Characters.tiers.map(t => `--${t}`).join('|')}] [--from <place>]`,
    '       kyrie new site <id> ["Name"]'].join('\n');
  static async main(args: string[], root = process.cwd(), print: (line: string) => void = console.log):
    Promise<number> {
    const [kind = '', ...rest] = args;
    // Asked how, it says how: `new character <id> --in <adventure> --help` had written the files.
    if (args.includes('--help') || args.includes('-h')) { print(this.usage); return 0; }
    if (['scene', 'item', 'chapter', 'character'].includes(kind)) { return this.part(kind, rest, root, print); }
    if (kind === 'site') { return this.site(rest, root, print); }
    const [id, title] = kind === 'adventure' ? rest : args;
    if (!id || !/^[a-z][a-z0-9]*$/.test(id)) { print(this.usage); return 1; }
    const taken = this.taken(root, id);
    if (taken.length) { print(`Not written: the id ${id} is taken (${taken.join('; ')}); choose another`); return 1; }
    const wrote = await this.write(this.files(id, title ?? id.charAt(0).toUpperCase() + id.slice(1)), root, print);
    if (wrote) {
      // The browser's bundle of data/ is not written here; it is now behind what was (AU-20: a scaffold run had
      // rewritten it in the author's tree unsaid).
      print('  (web/bundles.generated.json, the browser\'s copy of data/, is not written; a build or `bin/kyrie preview`'
        + ' rewrites it, and it is committed with the adventure only when the adventure lands)');
      for (const line of this.path(id)) { print(line); }
    }
    return wrote ? 0 : 1;
  }
  // A part of an adventure that is there: its own file of the adventure's module, which the module (and the bundle
  // that places it in a generated world) now names among its sources, and a test of it.
  private static async part(kind: string, args: string[], root: string, print: (line: string) => void):
    Promise<number> {
    const id = args[0], adventure = this.flag(args, 'in'), from = this.flag(args, 'from');
    const tier = Characters.tiers.find(t => args.includes(`--${t}`)) ?? 'recurring';
    if (!id || !/^[a-z][a-z0-9_]*$/.test(id) || !adventure) { print(this.usage); return 1; }
    let home: Home;
    try { home = Adventures.read(root, adventure, from); } catch (e) { print((e as Error).message); return 1; }
    const part = kind === 'character' ? Characters.make(home, id, tier)
      : kind === 'scene' ? Parts.scene(home, id) : kind === 'item' ? Parts.item(home, id) : Parts.chapter(home, id);
    if (!await this.write(part.files, root, print)) { return 1; }
    for (const manifest of ['module.json', 'placed.json'].filter(m => existsSync(join(root, home.dir, m)))) {
      const path = join(root, home.dir, manifest), m = JSON.parse(await readFile(path, 'utf8')) as { source: string | string[] };
      m.source = [...[m.source].flat(), part.source];
      await writeFile(path, this.json(m));
      print(`  named ${part.source} in ${home.dir}/${manifest}`);
    }
    print(`Next: ${part.next}; bin/kyrie test ${adventure}`);
    return 0;
  }
  private static async site(args: string[], root: string, print: (line: string) => void): Promise<number> {
    const [id, name] = args;
    if (!id || !/^[a-z][a-z0-9_]*$/.test(id)) { print(this.usage); return 1; }
    if (!await this.write(Sites.files(id, name ?? id.charAt(0).toUpperCase() + id.slice(1)), root, print)) { return 1; }
    print(`Next: bun test test/${id}.test.ts; bin/kyrie play test/fixtures/${id}/probe.campaign.json --choices;`
      + ' to place it in generated worlds, a scenario binds its imports (data/scenarios/brood-hollow.scenario.json)');
    return 0;
  }
  // Why an id cannot be a new adventure's: an adventure of that name, a module of that id in any adventure's files, or
  // a journey's fixtures there already (AU-19: `pellam`, The Liberty of the Ice's, scaffolded over without a word).
  static taken(root: string, id: string): string[] {
    const why: string[] = [], adventures = join(root, 'data/adventures');
    if (existsSync(join(adventures, id))) { why.push(`data/adventures/${id} is there`); }
    const by = existsSync(adventures) ? AdventureNames.modules(adventures).get(id) : undefined;
    if (by) { why.push(`Module ${id} is declared by ${[...by].map(d => `data/adventures/${d}`).join(', ')}`); }
    const fixtures = join(root, 'test/fixtures', id);
    if (existsSync(fixtures) && readdirSync(fixtures).length) { why.push(`test/fixtures/${id} is not empty`); }
    return why;
  }
  private static flag(args: string[], name: string): string | undefined {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  }
  // Writes files, none over one that is there.
  private static async write(files: Record<string, string>, root: string, print: (line: string) => void):
    Promise<boolean> {
    const there = Object.keys(files).filter(f => existsSync(join(root, f)));
    if (there.length) { print(`Already there, so nothing is written: ${there.join(', ')}`); return false; }
    for (const [path, text] of Object.entries(files)) {
      await mkdir(join(root, path, '..'), { recursive: true });
      await writeFile(join(root, path), text);
      print(`  wrote ${path}`);
    }
    return true;
  }
}
