// The Kyrie command line (bin/kyrie): play a campaign in the terminal, and the authoring and checking tools.
import { readFile } from 'node:fs/promises';
// Kyrie booted before anything is asked of it (src/boot/preload.ts: the setting's parts, the paintings, the
// installation carried and the parse store), whatever directory the command is run from.
import '../boot/preload';
import { TerminalCreation } from './terminal-creation';
import { TerminalPlay } from './terminal-play';
import { TerminalAhead } from './terminal-ahead';
import { EngineHost } from '../../web/engine/engine-host';
import { SetOut } from './set-out';
import { TerminalMode } from './terminal-mode';
import { TerminalSlots } from './terminal-slots';
import { Stopwatch } from '../stopwatch';
import { Content } from '../content';
import { Campaign } from '../campaign/campaign';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { Canon } from '../canon/canon';
import { batch } from '../arena';
import { KeptRecord } from '../session/kept-record';
import { ModuleParser, KyrCommand } from 'kyr-lang';
import { CanonVocabulary } from '../canon/canon-vocabulary';
import { KyrLint } from './kyr-lint';
import { Preview } from './preview';
import { WorldTool } from './world';
import { VoiceTool } from './voice';
import { HandbookTool } from './handbook';
import { LookbookTool } from './lookbook';
import { OrsinoRegistryTool } from './orsino-registry';
import { BestiaryTool } from './bestiary-tool';
import { Playtext } from './playtext';
import { PlayTool } from './play-tool';
import { Runner } from './runner';
import { InspectTool } from './inspect-tool';
import { Traces } from './traces';
import { VerifyTool } from './verify-tool';
import { NewTool } from './new-tool';
import { CountriesTool } from './countries-tool';
import { SceneTool } from './scene-tool';
import { ListTool } from '../canon/list-tool';
import { ReachTool } from './reach-tool';
import { ForecastTool } from './forecast-tool';
import { TranscriptsTool } from './transcripts-tool';
import { ProseTool } from './prose-tool';
import { Terminal } from './terminal';
import { Frontier } from '../world/frontier';
import { AdventureNames } from './adventure-names';
import { SuggestTool } from './suggest-tool';
import { CheckpointStore } from '../session/checkpoint-store';
import { Serve } from './serve';
import { JourneyRead } from './journey-read';
import { ReviewTool } from './review-tool';
import { ReviseTool } from './revise-tool';
import { DeemWorkbench } from './deem-workbench';
import { StatsTool } from './stats-tool';
import { existsSync, readFileSync } from 'node:fs';

export class KyrieCli {
  static readonly usage = [
    'Play:      bin/kyrie adventure (Play: the game kept in the slot taken up, else a new one begun)',
    '           bin/kyrie adventure --world <seed> [--origin o] [--as race/calling/Name] | resume [save.json]',
    '           (a picker on a terminal, plain lines through a pipe; --interactive or --headless to say which;',
    '            save keeps the game in one slot, resume takes it up; --save-as asks for a path instead)',
    '           bin/kyrie run --world <seed> [--origin o] [--as race/calling/Name] [--transcript out.jsonl] (JSON lines)',
    '           bin/kyrie read record|render|note|replay|scene <dir> … (a journey read as the player met it, for review)',
    '           bin/kyrie review record|replay|step|render <dir> … (a played journey step by step: frames, delta, makers)',
    '           bin/kyrie serve [--http] | remote [--mcp] <operation|tools> [JSON] | info <symbol> [sessionId]',
    '           bin/kyrie play-server status | start | restart [--as-is] | stop | files (the hosted one, on this machine)',
    '           bin/kyrie play-server logs [--tail] [--all] [--tunnel] [-n 200]',
    '           bin/kyrie campaign <campaign.json> [seed] | replay <transcript.json>',
    'Author:    bin/kyrie new <id> ["Title"] | new scene|item|chapter|character <id> --in <adventure> | new site <id>',
    '           bin/kyrie lint [campaign.json] [--world seed] [--errors] [--inventory] [--exports] | compile <module.kyr> | names <surname ...> [--in <adventure>]',
    '           bin/kyrie suggest names [--kind given|family|place] [--people p] [--like <adventure>] | suggest paintings',
    '           bin/kyrie preview <campaign.json> [--port 8080]',
    '           bin/kyrie world <seed> [--terrain forest|marsh|mountain|frost] [--json] | playtext <seed> [steps]',
    '           bin/kyrie play <campaign.json | module.kyr> [--seed s] [--steps steps.json] [--probe "fact args"|"#measure args"] [step ...]',
    '                (the steps file first, then the steps written after it)',
    '           bin/kyrie play --world <seed> [--origin debt] [--as elf/ranger/Aud] [step ...]',
    '           bin/kyrie inspect <campaign.json | module.kyr> | --world <seed> "<choice>" [--seed s] [--steps steps.json] [step ...]',
    '           bin/kyrie inspect --why fact|placement|draw <campaign.json> | --world <seed> "at(x, ?)" | <id> [step ...]',
    '           bin/kyrie inspect --dependents <campaign.json> | --world <seed> <symbol> (what reads, writes or names it)',
    '           bin/kyrie revise keep <name> <play …> | where <name> ["words"] | again <name>  (a line met in play, the',
    '                file and line it is written at, and after an edit the same moment again, old words beside new)',
    '           bin/kyrie play scene|character <id> --in <adventure> [--context name] [step ...] [--keep name]',
    '           bin/kyrie keep <transcript.json> <name> (a game saved from the browser, kept as a test)',
    '           bin/kyrie countries [--diff [before.json]] [seed ...] (where each authored country lies; what a change moves)',
    '           bin/kyrie scene lower <file.scene | adventure dir>... [--seams] (a scene script\'s World Kyr, and its seams)',
    '           bin/kyrie scene lint <file.scene | adventure dir>... (each fault at the script\'s own line and column)',
    '           bin/kyrie scene play <file.scene> [--watch] [--seed s] [step ...] (played from its head, again on each save)',
    '           bin/kyrie list [professions|callings|spells|items|portraits|…] [--kind=k] [--count] [--json] (one a line)',
    '           bin/kyrie reach <campaign.json> [--seed s] [--steps n] | --all [--detail] (what a curious player reaches)',
    '           bin/kyrie forecast <campaign.json> [--callings warrior,mage] (each band against novices of each calling)',
    '           bin/kyrie transcripts <campaign.json> --out <dir> [--seed s] <steps.json>... (journeys as the page told them)',
    '           bin/kyrie prose <campaign.json>          (a campaign\'s own words, each under its id)',
    '           bin/kyrie deem browse | sample <generator> <study> | show | compare | inspect | select | reject | replay',
    '           bin/kyrie deem place <file.json> [<template>] [--keys a,b,c]  (a floor\'s shape, and what 200 keys draw)',
    '                (the Deem workbench: generated things drawn by seed, judged, the data revised, drawn again)',
    '           bin/kyrie voice show|moments|coverage|review|orsino | voice repeats <module dir> | handbook [--html <dir>] | lookbook [--html <dir>] [--watch [--port 8090]]',
    '           bin/kyrie stats [<adventure folder or id>]  (the corpus\'s counts and derived figures, or one adventure\'s',
    '                beside the corpus\'s median; counted from the compiled modules, nothing played)',
    '           bin/kyrie kyr check <file.kyr> | kyr run <file.kyr> [<act> ...]  (Kyr alone, on its reference interpreter:',
    '                packages/kyr-lang/src/examples/door.kyr; packages/kyr-lang/doc/reference/semantics.md)',
    'Check:     bin/kyrie verify <adventure> [--steps n] [--played "who, when"]  (before handing in: compiled, lint, names,',
    '                repeats, tests, traces, reach, and what no play reached; doc/authoring/checklist.md)',
    '           bin/kyrie test <adventure> (its own specs) | test [bun test arguments] | validate',
    '           bin/kyrie orsino check|report|generate|catalog|world|inventory',
    'Look up:   bin/kyrie ancestries | species | classes | abilities | batch [count]'].join('\n');
  static async main(args: string[]): Promise<number> {
    const [mode = 'help', path = '', argument] = args, rest = args.slice(1);
    switch (mode) {
      case 'lint': return KyrLint.main(rest);
      case 'kyr': return this.kyr(rest);
      case 'names': return AdventureNames.main(rest);
      case 'suggest': return SuggestTool.main(rest);
      case 'compile': return this.compile(path);
      case 'test': return this.test(rest);
      case 'preview': await Preview.main(rest); return 0;
      case 'world': await WorldTool.main(rest); return 0;
      case 'voice': return VoiceTool.main(rest);
      case 'handbook': return HandbookTool.main(rest);
      case 'lookbook': return LookbookTool.main(rest);
      case 'orsino': return OrsinoRegistryTool.main(rest);
      case 'bestiary': return BestiaryTool.main(rest);
      case 'playtext': await Playtext.main(rest); return 0;
      case 'play': return PlayTool.main(rest);
      case 'serve': return Serve.main(rest);
      case 'play-server': return (await import('./play-server')).PlayServer.main(rest);
      case 'remote': return (await import('./remote-play')).RemotePlay.main(rest);
      case 'info': {
        if (argument) {
          return (await import('./remote-play')).RemotePlay.main(['info', JSON.stringify({ sessionId: argument, id: path })]);
        }
        const answer = await new Serve().handle({ operation: 'info', input: { id: path } }) as { result: unknown };
        console.log(JSON.stringify(answer.result, null, 2));
        return 0;
      }
      case 'inspect': return InspectTool.main(rest);
      case 'keep': return this.keep(path, argument);
      case 'verify': return VerifyTool.main(rest);
      case 'new': return NewTool.main(rest);
      case 'countries': return CountriesTool.main(rest);
      case 'scene': return SceneTool.main(rest);
      case 'list': return ListTool.main(rest);
      case 'reach': return ReachTool.main(rest);
      case 'forecast': return ForecastTool.main(rest);
      case 'transcripts': return TranscriptsTool.main(rest);
      case 'prose': return ProseTool.main(rest);
      case 'adventure': return this.adventure(rest);
      case 'run': return Runner.main(rest);
      case 'read': return JourneyRead.main(rest);
      case 'review': return ReviewTool.main(rest);
      case 'revise': return ReviseTool.main(rest);
      case 'deem': return DeemWorkbench.main(rest);
      case 'stats': return StatsTool.main(rest);
      case 'campaign': await Terminal.playCampaign(await Campaign.load(path, TerminalMode.rest(rest)[1] ?? 'campaign',
        NodeBundleSource.shared), TerminalMode.input(rest)); return 0;
      case 'replay': return this.replay(path);
      case 'resume': return this.resume(rest);
      default: return this.lookUp(mode, path, argument);
    }
  }
  // Its own usage on asking, before anything is parsed as a path, drawn or written (the owner's headless review,
  // 14 November: `adventure --help` was taken for a campaign and failed with a stack trace).
  static readonly adventureUsage = [
    'usage: bin/kyrie adventure --world <seed> [--origin o] [--as race/calling/Name[/background]] [--create]',
    '         [--interactive | --headless] [--save-as] [--profile]',
    '       bin/kyrie adventure --people lizardfolk (a new life in a people\'s own country; one of them: play --as lizardfolk/thief/Name)',
    '       bin/kyrie resume [save.json]',
    '  With no --as at a terminal (or with --create), you choose who you are as the page does; through a pipe with',
    '  nothing named, a new life at once begins, as the page\'s does (creation\'s who and where); --as fixes who.',
    '  --interactive is the picker, --headless plain numbered lines (the default through a pipe).',
    '  save keeps the game in the one slot and resume takes it up; --save-as asks for a path instead.',
    '  e.g. bin/kyrie adventure --world a1 --origin wanderer --as human/ranger/Rowan --headless'].join('\n');
  private static async adventure(all: string[]): Promise<number> {
    if (all.includes('--help') || all.includes('-h')) { console.log(this.adventureUsage); return 0; }
    const args = TerminalMode.rest(all), options = PlayTool.parse(args);
    // No world named, at the keys (or asked, --create): the title's Play, as the page's (TerminalPlay, OR-160).
    // --people: a new life in that people's own country (FreshSeeds.home), of a people creation offers there.
    if (!options.world && !options.campaign && (!!process.stdin.isTTY || args.includes('--create') || !!options.people)) {
      return TerminalPlay.main(all);
    }
    if (!options.world && !options.campaign) { console.error(PlayTool.usage); return 1; }
    // Who you are, chosen as the page chooses, where someone is at the keyboard and has not said (--as); then the
    // world, said as it is made, phase by phase, and how long it took (with --profile, each phase, and each command).
    // A life made through the engine's own requests (world, creation, set-out), as the page's worker answers them,
    // where someone is at the keyboard and has not said who (--as), or a blind player asks (--create): the start is
    // the page's own Begin, and the session played the one it began (the owner, 14 November: no second creator).
    // Its world made ahead where one is (TerminalAhead: Set out now on a seed of the pool, as the title's), and its
    // country kept where a life comes into one made before.
    const { input, ...played } = TerminalMode.play(all);
    TerminalAhead.open(); TerminalAhead.countries();
    const create = !!options.world && !options.as && (!!process.stdin.isTTY || args.includes('--create'));
    if (create) {
      const host = new EngineHost(() => undefined);
      // How the game begins is asked first, as the page asks it: Build a character, or Set out now (OR-120).
      let begun: { rolled: boolean } | { campaign: string } | undefined;
      try { begun = await new TerminalCreation(input).begin(host, options.world!); } catch (error) {
        if (error instanceof Error && error.message === TerminalCreation.left) { input.close(); return 0; }
        throw error;
      }
      // Back, with no title behind it here: leaving.
      if (!begun) { input.close(); return 0; }
      if ('campaign' in begun) {
        await Terminal.playCampaign(await Campaign.load(begun.campaign, 'campaign', NodeBundleSource.shared), input);
        return 0;
      }
      TerminalPlay.waiting();
      await host.handle({ kind: 'set-out', ...begun.rolled ? { rolled: true } : {} });
      await Terminal.play(host.played!, { input, profile: options.profile, ...played });
      return 0;
    }
    const watch = Stopwatch.forTerminal(options.profile);
    TerminalPlay.waiting();
    // Nothing named, through a pipe: the page's own new life at once, creation's who and where (OB-21).
    if (SetOut.unnamed(options)) {
      const session = await SetOut.begin(options.world!, options.earned);
      await Terminal.play(session, { input, profile: options.profile, ...played });
      return 0;
    }
    // An origin the world has no premise for is not begun: said as the world's, not thrown (creation never offers it).
    const started = await PlayTool.start(options, watch).catch((e: unknown) => {
      if (e instanceof Error && /^no \S+ origin in /.test(e.message)) { return e.message; }
      throw e;
    });
    if (typeof started === 'string') { console.error(`${started}: its premise is not placed there.`); return 1; }
    watch.done();
    await Terminal.play(started.journey.session, { input, profile: options.profile, ...played });
    return 0;
  }
  // A save file, or with none named the game kept in the terminal's slot (TerminalSlots).
  private static async resume(args: string[]): Promise<number> {
    const path = TerminalMode.rest(args)[0];
    const parsed = path ? CheckpointStore.parse(await readFile(path, 'utf8'))
      : TerminalSlots.store().read(CheckpointStore.autosave);
    await Terminal.play(TerminalPlay.opened(parsed, path), TerminalMode.play(args));
    return 0;
  }
  // A game saved from the browser kept as a regression test (see Traces).
  private static async keep(path: string, name?: string): Promise<number> {
    if (!path || !name) { console.error('usage: bin/kyrie keep <transcript.json> <name>'); return 1; }
    console.log(`kept as ${await Traces.keepTranscript(path, name)}: bun test test/traces.test.ts plays it again`);
    return 0;
  }
  // A Kyr module as the engine reads it: the parsed module, as JSON, or the first error with its place.
  // Kyr's own command line (KyrCommand), given each file's text.
  private static kyr(args: string[]): number {
    const { lines, status } = KyrCommand.main(args, file => readFileSync(file, 'utf8'));
    for (const line of lines) { console.log(line); }
    return status;
  }
  private static async compile(path: string): Promise<number> {
    if (!path) { console.error('usage: bin/kyrie compile <module.kyr>'); return 1; }
    try { console.log(JSON.stringify(ModuleParser.parseWithin(CanonVocabulary.context(), await readFile(path, 'utf8')), null, 1)); return 0; }
    catch (error) { console.error(`${path}: ${error instanceof Error ? error.message : String(error)}`); return 1; }
  }
  // The suite, as bun runs it, with whatever arguments are given (a file, a pattern, --changed); or one adventure's own
  // specs, by its name.
  private static test(args: string[]): number {
    const own = args[0] && existsSync(`data/adventures/${args[0]}`) ? args[0] : undefined;
    const given = own ? ['test/adventures.test.ts', ...args.slice(1)] : args.length ? args : ['--parallel'];
    const run = Bun.spawnSync(['bun', 'test', ...given], { stdio: ['inherit', 'inherit', 'inherit'],
      env: { ...process.env, ...own ? { KYRIE_ADVENTURE: own } : {} } });
    return run.exitCode ?? 1;
  }
  // A transcript played again from its start, and the game it comes to; a generated world is drawn again first, from
  // its seed and what it was drawn for.
  private static async replay(path: string): Promise<number> {
    const t = KeptRecord.read(await readFile(path, 'utf8'));
    if (Frontier.generated(t.scenario) && !t.drawn) {
      console.error(`${path}: a generated world's transcript from before what it was drawn for was kept`);
      return 1;
    }
    const session = await Traces.begun(t);
    // The terminal draws it where it stands; the browser named it by itself.
    if (session.scenario !== t.scenario && !session.scenario.endsWith(`/${t.scenario}`)) {
      console.error(`${path}: drawn again, the world is ${session.scenario}, not ${t.scenario}`);
      return 1;
    }
    await session.replay(t.steps);
    console.log(session.canonical());
    return 0;
  }
  private static lookUp(mode: string, path: string, argument?: string): number {
    switch (mode) {
      case 'ancestries': console.table(Canon.ancestries, ['name', 'classes']); return 0;
      case 'species': console.table(Object.fromEntries(Object.keys(Canon.species).map(id => [id, Canon.creature(id)])),
        ['name', 'type', 'variantOf']); return 0;
      case 'classes': console.table(Canon.classes, ['name', 'hitDie', 'specializations']); return 0;
      case 'abilities':
        Object.entries(Canon.abilities)
          .forEach(([id, a]) => console.log(`${id}: ${a.name} (${a.kind})\n  ${a.effect ?? a.description ?? ''}`));
        return 0;
      case 'validate': Content.validate(); console.log(`${Content.abilities.length} abilities; canonical catalogs valid.`); return 0;
      case 'batch': console.log(JSON.stringify(batch(Number(argument ?? path ?? 1000), 'arena'), null, 2)); return 0;
      default: console.log(this.usage); return mode === 'help' ? 0 : 1;
    }
  }
}

if (import.meta.main) { process.exitCode = await KyrieCli.main(process.argv.slice(2)); }
