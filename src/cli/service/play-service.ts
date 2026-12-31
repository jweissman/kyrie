import { createHash } from 'node:crypto';
import { Runner, type Said } from '../runner';
import { EntityCard } from '../../ui/entity-card';
import { PlaySession } from '../../session/play-session';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { CountryCache } from '../../campaign/country-cache';
import { DrawnWorld } from '../../composition/drawn-world';
import { AutoPlayer, type PolicyName } from '../../autoplay/player';
import { Draw } from '../../autoplay/draw';
import { AutoplayRun } from '../../autoplay/run';
import { PlayInquiry } from './play-inquiry';
import { PlaySetup } from './play-setup';
import { PlaySituation } from './play-situation';
import { PlayCountry } from './play-country';
import { PlayCatalog } from './play-catalog';
import { PlayExtras } from './play-extras';
import { PlayAdjudication } from './play-adjudication';
import { PlayRuling } from './play-ruling';
import { PlayDesk } from './play-desk';
import { RulingVet } from './play-ruling-vet';
import { PlayRecord } from './play-record';
import { PlayNarration } from './play-narration';
import { PlayPursuit } from './play-pursuit';
import { PlayRegistry } from './play-registry';
import { PlayHandbook } from './play-handbook';
import { PlayRooms } from './play-rooms';
import { PlayTrace } from './play-trace';
import { FileSessionRepository, type Suggestion, type SessionRepository, type StoredSession,
  type ServiceReceipt } from './session-repository';

export type ServiceRole = 'player' | 'dm' | 'advisor' | 'observer';
export interface ServiceAccess { role: ServiceRole; principal?: string; sessionId?: string; tenant?: string }
export interface ServiceCall { operation: string; input?: Record<string, unknown> }
interface LiveSession { stored: StoredSession; runner: Runner; current: Said }
type Input = Record<string, unknown>;

export class PlayService {
  readonly extras = new PlayExtras();
  private readonly live = new Map<string, LiveSession>();
  private readonly locks = new Map<string, Promise<unknown>>();
  // The countries its rooms are opened in, each made once: a second room into one had it written, its stories placed
  // and its modules installed again (DR-467).
  private readonly countries = new CountryCache();
  private waiting = 0;
  constructor(private readonly repository: SessionRepository, private readonly limit = 4,
    private readonly maxRssMb = Infinity) {}

  static files(directory: string, limit?: number, maxRssMb?: number): PlayService {
    return new PlayService(new FileSessionRepository(directory), limit, maxRssMb);
  }

  // For the request log: the room as it stands, and the act asked for (PlayTrace). Nothing of a room not yet read.
  trace(id: unknown, act?: unknown): Record<string, unknown> {
    const live = this.live.get(String(id));
    // A log that cannot be written is no reason to refuse a player.
    try { return live ? act === undefined ? PlayTrace.room(live) : PlayTrace.act(live, act) : {}; } catch { return {}; }
  }
  async call({ operation, input = {} }: ServiceCall, access: ServiceAccess): Promise<unknown> {
    if (!input || Array.isArray(input) || typeof input !== 'object') { throw new Error('Invalid input'); }
    input = PlayRegistry.admit(operation, input, access);
    if (operation === 'capabilities') { return this.capabilities(access, !!input.schemas); }
    if (operation === 'catalog') { return this.catalog(input); }
    if (operation === 'create_character') { return PlaySetup.create(input); }
    if (operation === 'creation_flow') { return PlaySetup.flow(input); }
    if (operation === 'draw_situation') { return PlaySituation.draw(input); }
    if (operation === 'draw_country') { return PlayCountry.draw(input); }
    if (operation === 'info' && input.sessionId === undefined) { return PlayHandbook.info(this.required(input, 'id')); }
    if (operation === 'list_sessions') {
      return { sessions: (await this.repository.list())
        .filter(s => (!access.sessionId || s.id === access.sessionId) && PlayRooms.visible(access, s.owner))
        .map(({ build, ...s }) => ({ ...s, resumable: this.current(build) })) };
    }
    if (operation === 'start_session') {
      const id = input.sessionId === undefined ? crypto.randomUUID() : this.required(input, 'sessionId');
      if (!FileSessionRepository.idPattern.test(id)) { throw new Error('Invalid sessionId'); }
      return this.lock(':start', () => this.lock(id, () => this.start(id, input, access)));
    }
    const id = this.required(input, 'sessionId');
    if (!FileSessionRepository.idPattern.test(id)) { throw new Error('Invalid sessionId'); }
    if (access.sessionId && access.sessionId !== id) { throw new Error('Room authority required'); }
    return this.lock(id, () => this.inRoom({ operation, input }, id, access));
  }
  private async inRoom({ operation, input = {} }: ServiceCall, id: string, access: ServiceAccess) {
    const stored = this.live.get(id)?.stored ?? await this.repository.read(id);
    if (!stored) { throw new Error(`No session ${id}`); }
    PlayRooms.enter(access, stored);
    if (PlayDesk.operations.has(operation)) {
      const answer = await PlayDesk.answer(operation, input, stored, { repository: this.repository, live: this.live });
      // A room closes whether or not its links could be taken back; the sweep has them when their week is up.
      if (operation === 'close_session') { await Promise.resolve(this.extras.shares?.revoke(id)).catch(() => undefined); }
      return answer;
    }
    const across = operation === 'resume_session' && input.acrossBuilds === true && access.role === 'dm';
    const live = this.load(stored, across), { current, runner } = live, revision = this.revision(stored);
    const at = { sessionId: id, revision, pending: runner.session.acting };
    switch (operation) {
      case 'propose_adjudication': {
        const { terms, proposalId } = await PlayAdjudication.prepare(live, input);
        return { terms, proposalId, status: 'proposed' };
      }
      case 'propose_ruling': {
        const { terms, proposalId } = await PlayAdjudication.prepareRuling(live, input);
        return { terms, proposalId, status: 'proposed' };
      }
      case 'adjudicate': case 'rule': return this.mutate(live, { operation, input }, access);
      case 'autoplay': return this.autoplay(live, input, access);
      case 'pursue': return this.pursue(live, input, access);
      case 'resume_session': if (across) { await this.persist(live); } return this.summary(live);
      case 'observe': return { ...at, observation: PlayRecord.observation(current, runner),
        ...input.includeActions === true ? { actions: runner.choices(current).map(PlayRecord.row) } : {} };
      case 'available_actions': return { ...at, actions: runner.choices(current).map(PlayRecord.row) };
      case 'character_sheet': case 'share_sheet': return this.extras.sheet(operation, runner.session.campaign, input, at);
      case 'visible_images': case 'share_image': return this.extras.image(operation, runner.session.campaign, input, at);
      case 'focus': return this.focus(live, input);
      case 'suggestions': return { ...at, suggestions: stored.suggestions?.filter(s => s.revision === revision) ?? [] };
      case 'suggest': case 'command': return this.mutate(live, { operation, input }, access);
      case 'info': case 'inspect': return this.info(live, input, operation === 'inspect' || input.scope === 'dm');
      case 'checkpoint': {
        if (runner.session.acting) { throw new Error('Checkpoint only between campaign commands'); }
        await this.persist(live);
        return { ...at, savedAt: stored.updatedAt };
      }
      default: throw new Error(`No such play-service operation: ${operation}`);
    }
  }

  capabilities(access: ServiceAccess = { role: 'player' }, schemas = false) {
    return { version: 1, operations: PlayRegistry.for(access).map(c => c.name), access, build: PlayRecord.build(),
      ...schemas ? { schemas: PlayRegistry.schemas(access) } : {},
      available: ['authored company or explicit party', 'seeded character drafts', 'shared company commands',
        'room suggestions are untrusted player text', 'read-only focus', 'canonical receipts and teleplay',
        'Merrow relief setup and surety adjudication', 'rulings on attempts in Mercy phrases',
        'DM relation views and capped autoplay', 'a generated country designed (draw_country)'],
      design: PlayCountry.design(),
      unsupported: ['separate character controllers', 'a country designed past its choices', 'arbitrary scenario particulars',
        'general NPC command authority', 'free Kyr in a ruling', 'raw fact mutation', 'mid-command checkpointing'],
      narration: PlayNarration.all(),
      ...access.role === 'dm' ? { adjudication: { phrases: PlayRuling.vocabulary(), refused: PlayRuling.refused,
        open: RulingVet.open, caps: RulingVet.caps } } : {} };
  }
  catalog(input: Input = {}) { return PlayCatalog.read(input); }
  private async start(id: string, input: Input, access: ServiceAccess) {
    const existing = await this.repository.read(id);
    if (existing) {
      PlayRooms.enter(access, existing);
      if (existing.startKey !== this.key(input)) { throw new Error('Session already exists with different choices'); }
      return this.inRoom({ operation: 'resume_session' }, id, { role: 'dm', tenant: access.tenant });
    }
    // A save another build made cannot be resumed here without a DM's say, so it holds no room's place. A tenant's
    // limit is its own rooms'.
    const held = (await this.repository.list())
      .filter(s => this.current(s.build) && PlayRooms.visible(access, s.owner));
    if (held.length >= this.limit) { throw new Error('Session limit reached'); }
    this.capacity();
    const { session, manifest, setup, prepared } = await PlaySetup.begin(input, this.countries);
    manifest.build = PlayRecord.build();
    const runner = new Runner(session), current = runner.said(), now = new Date().toISOString();
    const stored: StoredSession = { version: 1, id, ...PlayRooms.owned(access), createdAt: now, updatedAt: now,
      manifest, startKey: this.key(input),
      country: await this.repository.country?.(prepared), checkpoint: session.checkpoint(true), setup,
      settled: session.campaign.settled,
      opening: PlayRecord.opening(current, runner), receipts: [], requests: {} };
    const live = { stored, runner, current };
    await this.repository.write(stored);
    this.live.set(id, live);
    return this.summary(live);
  }
  private summary({ stored, current, runner }: LiveSession) {
    const last = stored.receipts.at(-1);
    return { session: FileSessionRepository.summary(stored), manifest: stored.manifest,
      observation: PlayRecord.observation(current, runner),
      pending: runner.session.acting, lastReceipt: last && PlayRecord.player(last), groundRules: PlayNarration.rules };
  }
  private focus({ runner, current, stored }: LiveSession, input: Input) {
    if (runner.session.acting) { throw new Error('Finish the fight before inspecting the scene'); }
    const subjects = EntityCard.subjects(runner.session.campaign);
    const at = { sessionId: stored.id, revision: this.revision(stored) };
    if (input.id === undefined) {
      return { ...at, subjects: subjects.map(({ id, name, kind }) => ({ id, name, kind })) };
    }
    const subject = subjects.find(s => s.id === input.id);
    if (!subject) { throw new Error('No such visible subject'); }
    const card = EntityCard.of(runner.session.campaign, subject.id)!;
    const ids = new Set([...subject.choices, ...card.acts.map(a => a.choice)]);
    const actions = runner.choices(current).filter(a => ids.has(a.does ?? a.id)).map(PlayRecord.row);
    return { ...at, id: subject.id, name: subject.name, seen: card.seen, known: card.known, actions };
  }
  private info({ runner, stored }: LiveSession, input: Input, dm: boolean) {
    if (runner.session.acting) { throw new Error('Finish the fight before inspecting the scene'); }
    const campaign = runner.session.campaign;
    if (dm && input.view !== undefined) {
      if (input.view === 'situation') { return { scope: 'dm', situation: stored.setup ?? null }; }
      return { sessionId: stored.id, revision: this.revision(stored), scope: 'dm', ...PlayInquiry.read(campaign, input) };
    }
    const id = this.required(input, 'id');
    const known = EntityCard.recognized(campaign, id);
    const card = (dm || known) && EntityCard.of(campaign, id, dm ? 'author' : 'player');
    if (!card) { throw new Error('No entity in this view'); }
    return { sessionId: stored.id, revision: this.revision(stored), scope: dm ? 'dm' : 'player',
      kind: 'instance', known, card: dm ? card : { ...card, ties: undefined } };
  }

  private async mutate(live: LiveSession, { operation, input = {} }: ServiceCall, access: ServiceAccess) {
    const { stored, runner, current } = live, { session } = runner;
    const requestId = this.required(input, 'requestId'), by = access.principal ?? access.role;
    if (requestId.length > 100 || Object.hasOwn(Object.prototype, requestId)) { throw new Error('Invalid requestId'); }
    const fingerprint = this.key({ operation, input, by });
    const repeated = stored.requests['id:' + requestId];
    if (repeated) {
      if (repeated.fingerprint !== fingerprint) { throw new Error('Invalid reuse of requestId'); }
      return repeated.response;
    }
    if (stored.receipts.some(r => r.id === requestId) || stored.suggestions?.some(s => s.id === requestId)) {
      throw new Error('Request already recorded. Read history and suggestions.');
    }
    const before = this.revision(stored);
    if (input.expectedRevision !== before) { throw new Error(`Revision conflict: current ${before}`); }
    if (operation === 'adjudicate' || operation === 'rule') {
      return this.adjudicate(live, input, { fingerprint, by, before, ruling: operation === 'rule' });
    }
    const command = operation === 'command' || input.actionId !== undefined ? this.required(input, 'actionId') : '';
    if (command && !runner.choices(current).some(a => (a.does ?? a.id) === command)) {
      throw new Error('Action not offered. Read available_actions.');
    }
    if (operation === 'suggest') {
      if (session.acting) { throw new Error('Finish the fight before suggesting another action'); }
      const intent = this.required(input, 'intent');
      const suggestions = stored.suggestions ??= [];
      if (intent.length > 500 || suggestions.filter(s => s.revision === before).length >= 8) {
        throw new Error('Invalid suggestion: 500 characters, 8 per revision');
      }
      const suggestion: Suggestion = { id: requestId, revision: before, intent, by, category: 'intention',
        ...command ? { actionId: command } : {} };
      suggestions.push(suggestion);
      stored.requests['id:' + requestId] = { operation, fingerprint, response: suggestion };
      await this.persist(live);
      return suggestion;
    }
    const suggestionId = this.text(input.suggestionId);
    if (suggestionId && !stored.suggestions?.some(s => s.id === suggestionId && s.revision === before
      && (!s.actionId || s.actionId === command))) { throw new Error('Invalid or stale suggestion'); }
    const take = { requestId, by, before, command, suggestionId, history: session.campaign.history.length,
      location: current.at ?? stored.receipts.at(-1)?.location, speaker: session.focus.owed?.by };
    try {
      return await this.commit(live, take, fingerprint);
    } catch (error) {
      this.live.delete(stored.id);
      throw error;
    }
  }
  private async adjudicate(live: LiveSession, input: Input,
    call: { fingerprint: string; by: string; before: number; ruling: boolean }) {
    const { proposalId, requestId, ...proposal } = (call.ruling ? PlayRuling.resolution : PlayAdjudication.resolution)
      .parse(input);
    const prepared = call.ruling ? await PlayAdjudication.prepareRuling(live, proposal)
      : await PlayAdjudication.prepare(live, proposal);
    if (prepared.proposalId !== proposalId) { throw new Error('Adjudication terms changed'); }
    const { terms, staged } = prepared;
    staged.stored = { ...live.stored, requests: { ...live.stored.requests }, receipts: [...live.stored.receipts] };
    const result = await this.commit(staged, { requestId, before: call.before, by: call.by, command: terms.actionId,
      history: live.runner.session.campaign.history.length, location: live.current.at,
      adjudication: { proposalId, terms } }, call.fingerprint);
    this.live.set(live.stored.id, staged);
    return result;
  }
  private async commit(live: LiveSession, take: import('./play-record').Taken, fingerprint: string) {
    const { runner, stored } = live, { session } = runner, { command, requestId } = take;
    const output = await runner.ask(JSON.stringify({ act: command }));
    if ('error' in output) { throw new Error(output.error); }
    live.current = output;
    const receipt = PlayRecord.receipt(stored, runner, take, output);
    stored.receipts.push(receipt);
    const response = { sessionId: stored.id, revision: receipt.revisionAfter, receipt: PlayRecord.player(receipt),
      observation: PlayRecord.observation(output, runner), pending: session.acting };
    stored.requests['id:' + requestId] = { operation: take.adjudication ? 'adjudicate' : 'command', fingerprint, response };
    if (!session.acting) { await this.persist(live); }
    return response;
  }
  private async autoplay(live: LiveSession, input: Input, access: ServiceAccess) {
    const { stored, runner } = live, { session } = runner, start = this.revision(stored);
    const id = this.required(input, 'requestId'), count = Number(input.steps), policy = input.policy as PolicyName;
    if (!Number.isInteger(count) || count < 1 || count > AutoPlayer.stretch || id.length > 64
      || !PlayPursuit.walkers.includes(policy)) { throw new Error('Invalid policy, requestId or steps'); }
    if (input.expectedRevision !== start) { throw new Error(`Revision conflict: current ${start}. Read history.`); }
    if (session.acting) { throw new Error('Finish the fight before autoplay'); }
    const player = new AutoPlayer(policy, new Draw(`${session.seed}:${start}:${policy}`));
    let stopped = 'limit';
    for (let step = 0; step < count; step++) {
      if (session.acting || !session.campaign.running) { stopped = session.acting ? 'fight' : 'ended'; break; }
      const situation = AutoplayRun.situation(session, step);
      const offered = new Set(runner.choices(live.current).map(r => r.does ?? r.id));
      const move = player.next({ ...situation, offered: situation.offered.filter(r => offered.has(r.id)),
        destinations: situation.destinations.filter(d => offered.has('travel:' + d.id)) });
      if (!move) { stopped = 'no policy move'; break; }
      const actionId = move.kind === 'command' ? move.id : 'travel:' + move.to;
      const done = await this.mutate(live, { operation: 'command', input: { sessionId: stored.id,
        expectedRevision: start + step, requestId: `auto:${id}:${step}`, actionId } },
      { ...access, principal: `autoplay:${policy}:${access.principal ?? access.role}` }) as
        { receipt: Partial<ServiceReceipt>; observation: Partial<Said> };
      const moment = input.stopAt === 'moment' && PlayPursuit.stop(done.receipt, done.observation);
      if (moment) { stopped = moment; break; }
    }
    return { revision: this.revision(stored), policy, pending: session.acting, stopped,
      ...PlayRecord.script(stored, { from: start, limit: count }) };
  }
  // Commits a plan of offered actions until one is no longer offered or a receipt holds something the player should
  // meet in the moment (PlayPursuit). Each step is an ordinary command with its own request id.
  private async pursue(live: LiveSession, input: Input, access: ServiceAccess) {
    const { stored, runner } = live, start = this.revision(stored), id = this.required(input, 'requestId');
    const plan = input.plan as string[], receipts: unknown[] = [];
    let stopped: { reason: string; step: number; actionId?: string } = { reason: 'done', step: plan.length };
    for (const [step, actionId] of plan.entries()) {
      if (runner.session.acting || !runner.session.campaign.running) {
        stopped = { reason: runner.session.acting ? 'fight' : 'ended', step }; break;
      }
      if (!runner.choices(live.current).some(a => (a.does ?? a.id) === actionId)) {
        stopped = { reason: 'not offered', step, actionId }; break;
      }
      const done = await this.mutate(live, { operation: 'command', input: { sessionId: stored.id, actionId,
        expectedRevision: start + step, requestId: `${id}:${step}` } }, access) as
        { receipt: Partial<ServiceReceipt>; observation: Partial<Said> };
      receipts.push(done.receipt);
      const reason = PlayPursuit.stop(done.receipt, done.observation);
      if (reason) { stopped = { reason, step: step + 1, actionId }; break; }
    }
    return { sessionId: stored.id, revision: this.revision(stored), stopped, receipts,
      observation: PlayRecord.observation(live.current, runner), pending: runner.session.acting };
  }
  // Rooms are put down, least recently entered first, before a new one is refused.
  private capacity() {
    for (let idle; this.full() && (idle = PlayRooms.idle(this.live, id => this.locks.has(id)));) {
      this.live.delete(idle);
      (globalThis as { Bun?: { gc(sync: boolean): void } }).Bun?.gc(true);
    }
    if (this.full()) {
      throw new Error('Session capacity reached');
    }
  }
  private full(): boolean {
    return this.live.size >= this.limit || process.memoryUsage().rss > this.maxRssMb * 1024 * 1024;
  }
  private current(build: string | undefined) { return !build || build === PlayRecord.build(); }
  private load(stored: StoredSession, across = false): LiveSession {
    const found = this.live.get(stored.id);
    if (found) { this.live.delete(stored.id); this.live.set(stored.id, found); return found; }
    this.capacity();
    if (!across && !this.current(stored.manifest.build)) {
      throw new Error('Incompatible build: resume with the recorded release, or (DM) resume_session with acrossBuilds');
    }
    // Its facts as they were written, where this very build wrote them settled and the room is as it wrote it; worked
    // out again of its creatures and checked in any other, whose rules or data may be others.
    const settled = !!stored.settled && stored.manifest.build === PlayRecord.build();
    const session = DrawnWorld.again(PlaySession.resume(stored.checkpoint, { owned: true, trusted: true, settled }),
      NodeBundleSource.shared);
    const runner = new Runner(session, stored.receipts.at(-1)?.turn ?? stored.receipts.length);
    const live = { stored, runner, current: runner.said() };
    // Tried on this build at a DM's word, it is saved under it from the next commit (no save-compatibility, DR-013).
    stored.manifest.build = PlayRecord.build();
    this.live.set(stored.id, live);
    return live;
  }
  private async persist(live: LiveSession): Promise<void> {
    const { stored, runner } = live;
    try {
      // Not a copy: it is written out as it stands, before the room goes on.
      stored.checkpoint = runner.session.checkpoint(true);
      stored.settled = runner.session.campaign.settled;
      stored.updatedAt = new Date().toISOString();
      for (const key of Object.keys(stored.requests).slice(0, -32)) { delete stored.requests[key]; }
      await this.repository.write(stored);
    } catch (error) {
      // No reader may see a failed write. The next request reloads the last atomically committed file.
      this.live.delete(stored.id);
      throw error;
    }
  }
  private revision(stored: StoredSession): number {
    return stored.receipts.at(-1)?.revisionAfter ?? stored.checkpoint.transcript.steps.length;
  }
  private key(input: Input): string {
    const stable = JSON.stringify(input, (_k, v) => v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
    return createHash('sha256').update(stable).digest('hex');
  }
  private async lock<T>(id: string, run: () => Promise<T>): Promise<T> {
    if (this.waiting >= 16) { throw new Error('Request queue full'); }
    this.waiting++;
    const before = this.locks.get(id) ?? Promise.resolve(), next = before.catch(() => undefined).then(run);
    this.locks.set(id, next);
    try { return await next; } finally {
      this.waiting--;
      if (this.locks.get(id) === next) { this.locks.delete(id); }
    }
  }
  private required(input: Input, name: string): string {
    const value = this.text(input[name]);
    if (!value) { throw new Error(`${name} is required`); }
    return value;
  }
  private text(value: unknown): string | undefined { return typeof value === 'string' && value.trim() ? value.trim() : undefined; }
}
