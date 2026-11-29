import type { Studio } from './studio';
import { StudioText } from './studio-text';

// Studio's fast track for an agentic author (OR-3821; the owner, 29 November: "it should have an MCP and offer any
// fast-track capabilities it has to agentic authors of prose for testing and fast iteration of content"): each tool by
// its name, what it does, what it is given, and its doing, every one through Studio and so through the page's own host
// and the save's guard. A tool answers in text an author reads: the scene as told, each line and row with where its
// words were written (StudioText).
export interface StudioTool {
  name: string; description: string;
  inputSchema: { type: 'object'; properties: Record<string, { type: string; description: string }>; required?: string[] };
}
type Args = Record<string, unknown>;
export class StudioTools {
  private static text(description: string) { return { type: 'string', description }; }
  static readonly list: StudioTool[] = [
    { name: 'start', description: 'Begin a life as the page begins one (a drawn world by its seed, Iscoed by default, '
      + 'the drove origin, no opening; or an authored campaign by its manifest path). Answers with the first scene.',
    inputSchema: { type: 'object', properties: { seed: StudioTools.text('the world\'s seed (iscoed)'),
      origin: StudioTools.text('the origin (drove)'), opening: StudioTools.text('a stock opening, or none'), as: StudioTools.text('race/calling/Name'),
      campaign: StudioTools.text('an authored campaign\'s manifest, data/campaigns/….campaign.json') } } },
    { name: 'act', description: 'Do what a row offers, by its command or its words as shown. Answers with the scene after it.',
      inputSchema: { type: 'object', properties: { command: StudioTools.text('a row\'s command, or its words') }, required: ['command'] } },
    { name: 'travel', description: 'Set out for a place by its id, leg by leg, as the page\'s map does (a jump to a scene).',
      inputSchema: { type: 'object', properties: { destination: StudioTools.text('a place id') }, required: ['destination'] } },
    { name: 'frame', description: 'The scene as it stands: every line told and every row offered, each sentence with '
      + 'where its words were written (file:line, or a TypeScript writer, read only).',
    inputSchema: { type: 'object', properties: {} } },
    { name: 'find', description: 'Where a line\'s words were written: each sentence\'s file, line and offset, and the '
      + 'whole string it is a sentence of, with its holes.',
    inputSchema: { type: 'object', properties: { text: StudioTools.text('the line as the scene tells it') }, required: ['text'] } },
    { name: 'draft', description: 'Draft new words, held in memory and seen at once: the game taken up from before '
      + 'the last act with the draft in its world, and the act done again. Give file and at (the offset find gave) '
      + 'and the whole string\'s new words; or line (a sentence as told) and the words to put in its place.',
    inputSchema: { type: 'object', properties: { file: StudioTools.text('a source file'), at: StudioTools.text('where its words begin (find)'),
      line: StudioTools.text('a sentence as the scene told it'), words: StudioTools.text('the new words; {holes} as the source has them'),
      raw: StudioTools.text('"true": the words are Kyr as written between the quotes, not words') }, required: ['words'] } },
    { name: 'drafts', description: 'Every draft held, or with drop (an id, or "all") let go of.',
      inputSchema: { type: 'object', properties: { drop: StudioTools.text('a draft\'s id, or all') } } },
    { name: 'check', description: 'The guard\'s checks on the drafts (read, lint --module, kyr fmt, the prose '
      + 'ratchets of test/small) run in the Studio worktree, nothing kept.',
    inputSchema: { type: 'object', properties: {} } },
    { name: 'save', description: 'Save the drafts through the guard: one commit in this session\'s own Studio '
      + 'worktree, or refused with why. Any other target is refused.',
    inputSchema: { type: 'object', properties: { message: StudioTools.text('the commit\'s message'),
      target: StudioTools.text('where to save: only the Studio worktree is taken') } } },
    { name: 'export', description: 'The drafts as a patch (git\'s unified form), written nowhere.',
      inputSchema: { type: 'object', properties: {} } },
  ];
  static async call(studio: Studio, name: string, a: Args): Promise<string> {
    const s = this.said.bind(this, a);
    switch (name) {
      case 'start': return StudioText.frame(await studio.start({ seed: s('seed'), origin: s('origin'),
        opening: s('opening'), as: s('as'), campaign: s('campaign') }));
      case 'act': return StudioText.frame(await studio.act(s('command') ?? ''));
      case 'travel': return StudioText.frame(await studio.travel(s('destination') ?? ''));
      case 'frame': return studio.frame ? StudioText.frame(studio.frame) : 'No game is under way: start one.';
      case 'find': return StudioText.found(studio.find(s('text') ?? ''));
      case 'draft': return this.draft(studio, a);
      case 'drafts': return StudioText.drafts(studio, s('drop'));
      case 'check': return StudioText.saved(await studio.check());
      case 'save': return StudioText.saved(await studio.save(s('message'), s('target')));
      case 'export': return studio.exported() || 'Nothing is drafted.';
      default: throw new Error(`no tool ${name}`);
    }
  }
  private static async draft(studio: Studio, a: Args): Promise<string> {
    const words = String(a.words ?? ''), file = a.file === undefined ? undefined : String(a.file);
    const drafted = file ? studio.draft({ file, at: Number(a.at), words, raw: String(a.raw) === 'true' })
      : studio.draft({ line: String(a.line ?? ''), words });
    if ('refused' in drafted) { return `Refused: ${drafted.refused}`; }
    const said = `Drafted ${drafted.id} (line ${drafted.line}):\n  was: ${drafted.was}\n  now: ${drafted.words}`;
    if (!studio.frame) { return `${said}\nNo game is under way: start one to see it.`; }
    const t = performance.now(), frame = await studio.redraw();
    return `${said}\nSeen again in ${Math.round(performance.now() - t)} ms (${frame.replaced} strings of the world `
      + `rewritten):\n\n${StudioText.frame(frame)}`;
  }
  private static said(a: Args, key: string): string | undefined {
    return typeof a[key] === 'string' ? a[key] : undefined;
  }
}
