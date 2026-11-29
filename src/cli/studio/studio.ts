import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AuthoredHost } from './authored-host';
import { StudioSources } from './studio-sources';
import { StudioDrafts, type Draft } from './studio-drafts';
import { StudioLive } from './studio-live';
import { StudioWorktree } from './studio-worktree';
import { StudioGuard, type Saved } from './studio-guard';
import { Provenance, type LineSource } from '../../frame/provenance';
import type { SourceLiteral } from '../../frame/source-literals';
import { SourceIndex } from '../../frame/source-index';
import { Sentences } from '../../presentation/sentences';
import type { Frame, Member } from '../../creation/protocol';

// How a life is begun in Studio: a world's seed, the origin and the opening, and who; or an authored campaign.
export interface StudioStart {
  seed?: string; origin?: string; opening?: string; as?: string; campaign?: string;
}
// A line found: its sentences' sources, and the literal of each an author can open, whole.
export interface StudioFound { text: string; sources: LineSource[]; literals: SourceLiteral[] }

// Studio (OR-3820; the owner, 29 November: "an evolution of the Mono player to have editable conversations and
// prose"): the page's own host in its author's mode, played by the same requests the page sends (begin, perform,
// travel, checkpoint, resume), each frame with where its words were written; and the author's drafts over the source,
// seen at once in the world it plays. A draft is seen by the game being taken up again from just before the last act
// with the draft's words in its world, and that act done again (StudioLive): what the act tells, and the scene after
// it, are told in the draft's words. Nothing here writes a file; saving is StudioGuard's.
export class Studio {
  readonly drafts: StudioDrafts;
  readonly host: AuthoredHost;
  private last?: Frame;
  // The game as it stood before the last act of the world (the host's checkpoint), and that act's command.
  private before?: string;
  private again?: Parameters<AuthoredHost['handle']>[0];
  private began?: string;
  private kept?: StudioWorktree;
  // Drafts saved: the source now, and still written into a game taken up from before they were saved.
  private readonly kept_: Draft[] = [];
  // session: the name of the Studio worktree it saves into (StudioWorktree), made at its first save.
  constructor(readonly sources: StudioSources, readonly session = `${process.pid}`) {
    this.drafts = new StudioDrafts(sources);
    this.host = new AuthoredHost(() => undefined, () => sources.index);
  }
  static open(root = process.cwd(), session?: string): Studio { return new Studio(new StudioSources(root), session); }
  // The session's own worktree, made from the commit Studio's sources are of where it is not there yet.
  get worktree(): StudioWorktree { return this.kept ??= StudioWorktree.made(this.session, 'HEAD', this.sources.root); }
  // Every draft saved, through the guard, into the session's worktree (or refused, a target other than it among the
  // refusals); or the drafts as a patch, written nowhere.
  async save(message?: string, target?: string): Promise<Saved> {
    const drafts = this.drafts.all;
    const guard = new StudioGuard(this.sources, this.worktree);
    const saved = await guard.save(drafts, target ?? this.worktree.path, message);
    if (!saved.saved) { return saved; }
    // Saved, the drafts are the source: read again from the worktree, and still the running world's words.
    for (const file of new Set(drafts.map(d => d.file))) {
      this.sources.update(file, readFileSync(join(this.worktree.path, file), 'utf8'));
    }
    this.kept_.push(...drafts); this.drafts.drop();
    return saved;
  }
  exported(): string { return this.drafts.patch(); }
  // The guard's checks on the drafts, in the session's worktree, nothing kept.
  check(): Promise<Saved> {
    return new StudioGuard(this.sources, this.worktree).save(this.drafts.all, this.worktree.path, undefined, true);
  }
  get frame(): Frame | undefined { return this.last; }
  async start(s: StudioStart = {}): Promise<Frame> {
    const [raceId = 'human', classId = 'warrior', name = 'Wenna'] = (s.as ?? '').split('/').map(x => x || undefined);
    const party: Member[] = [{ name, raceId, classId } as Member];
    const frame = await this.ask({ kind: 'begin', campaign: s.campaign ?? 'world', seed: s.seed ?? 'iscoed',
      party, ...s.campaign ? {} : { origin: s.origin ?? 'drove', opening: s.opening ?? 'none' } } as never);
    this.before = undefined; this.again = undefined;
    this.began = await this.host.handle({ kind: 'checkpoint' }) as string;
    return this.drafts.all.length ? this.redraw() : frame;
  }
  // An act, by its command or by a row's words as the frame shows it.
  async act(asked: string): Promise<Frame> {
    const command = this.command_(asked);
    return this.anew({ kind: 'perform', command });
  }
  // Where the map's journey to a place leads, leg by leg, as the page sets out on one (a jump to a scene).
  async travel(destination: string): Promise<Frame> {
    return this.anew({ kind: 'travel', destination });
  }
  // An act of the world, the game kept as it stood before it, so that a draft can be seen in what it tells.
  private async anew(request: Parameters<AuthoredHost['handle']>[0]): Promise<Frame> {
    this.before = await this.host.handle({ kind: 'checkpoint' }) as string;
    this.again = request;
    return this.ask(request);
  }
  private command_(asked: string): string {
    const rows = Provenance.rows(this.last?.question);
    const row = rows.find(r => r.command === asked) ?? rows.find(r => r.id === asked)
      ?? rows.find(r => r.label.toLowerCase() === asked.toLowerCase());
    return row?.command ?? asked;
  }
  private async ask(request: Parameters<AuthoredHost['handle']>[0]): Promise<Frame> {
    const value = await this.host.handle(request);
    if (!AuthoredHost.framed(value)) { throw new Error(`${request.kind} told no frame`); }
    return this.last = value;
  }
  find(text: string): StudioFound {
    const sources = Provenance.sources(this.sources.index, text);
    const literals = [...new Set(sources.flatMap(s => s.file && s.at !== undefined
      ? [this.sources.index.literal(s.file, s.at)!] : []))];
    return { text, sources, literals };
  }
  // A draft of a literal's words, by where it begins; or of the literal a line's first sentence is, its sentence
  // replaced by the words given (the rest of the literal kept).
  draft(at: { file: string; at: number; words: string; raw?: boolean } | { line: string; words: string })
    : Draft | { refused: string } {
    if ('file' in at) { return this.drafts.draft(at.file, at.at, at.words, !!at.raw); }
    const found = this.find(at.line), source = found.sources.find(s => s.file && s.origin !== 'typescript');
    const literal = source && this.sources.index.literal(source.file!, source.at!);
    if (!literal) { return { refused: `no author's words hold "${at.line}"` }; }
    return this.drafts.draft(literal.file, literal.at, Studio.within(literal.text, source.text, at.words));
  }
  // A literal's words with one sentence of it (as told, its holes filled) replaced by another.
  static within(words: string, told: string, replacement: string): string {
    const sentence = Sentences.split(words).find(s => SourceIndex.matches(s, told));
    if (!sentence) { return replacement; }
    const i = words.indexOf(sentence);
    return `${words.slice(0, i)}${replacement}${words.slice(i + sentence.length)}`;
  }
  // The game told again with every draft in it: taken up from before the last act, and the act done again.
  async redraw(): Promise<Frame & { replaced: number }> {
    const base = this.before ?? this.began;
    if (!base) { throw new Error('No game is under way'); }
    const { saved, replaced } = StudioLive.patched(base, [...this.kept_, ...this.drafts.all]);
    let frame = await this.ask({ kind: 'resume', saved });
    if (this.before && this.again) { frame = await this.ask(this.again); }
    return { ...frame, replaced };
  }
}
