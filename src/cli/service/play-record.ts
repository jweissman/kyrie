import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { FictionalTime } from '../../time/fictional-time';
import type { Offered, Runner, Said } from '../runner';
import type { ServiceReceipt, StoredSession } from './session-repository';

export interface Taken {
  before: number; requestId: string; by: string; command: string; suggestionId?: string;
  history: number; speaker?: string; location?: string;
  adjudication?: ServiceReceipt['adjudication'];
}

export class PlayRecord {
  private static identity?: string;
  // Include the sources read on later expansion too. A saved module alone cannot pin an unvisited region.
  static build(): string {
    if (this.identity) { return this.identity; }
    const root = NodeBundleSource.root, hash = createHash('sha256');
    const files = ['bun.lock', 'web/scenarios.ts', 'web/bundles.generated.json'];
    for (const dir of ['src', 'web/engine', 'packages/kyr-lang/src', 'data']) {
      for (const path of readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })) {
        if (dir === 'data' && /^(sources|paintings|service)\//.test(path)) { continue; }
        if (/\.(ts|json|kyr|kyrt|scene|persona|mercy|ohm)$/.test(path)) { files.push(`${dir}/${path}`); }
      }
    }
    for (const path of files.sort()) {
      const data = readFileSync(join(root, path));
      hash.update(JSON.stringify([path, data.length])).update(data);
    }
    return this.identity = hash.digest('hex');
  }
  // Row ids belong to the menu. One #look row can successively look, open a sluice and shut it.
  // Only advertise the actual grounded command as executable, even under a folded opener.
  static row(row: Offered): Offered {
    return { ...row, id: row.does ?? row.id, ...row.opens ? { opens: row.opens.map(PlayRecord.row) } : {} };
  }
  static opening(current: Said, runner: Runner) {
    const p = runner.leaf?.prologue;
    return p ? [p.title, ...p.beats, ...p.meeting ? [p.meeting.text] : [], ...current.scene.prose]
      : current.scene.prose;
  }
  static observation(said: Said, runner: Runner) {
    const visible = { ...said };
    delete visible.changed;
    delete visible.kept;
    delete visible.broken;
    if (said.moment === 'fight') { return visible; }
    const { offer, led } = said, { elapsed, minutes } = runner.session.campaign.state;
    const lenses = offer.lenses && Object.fromEntries(Object.entries(offer.lenses).map(([k, rows]) =>
      [k, rows.map(PlayRecord.row)]));
    return { ...visible, clock: FictionalTime.at(elapsed, minutes), offer: { ...offer,
      primary: offer.primary.map(PlayRecord.row), rest: offer.rest.map(PlayRecord.row), lenses },
    led: led?.map(id => offer.primary.find(r => r.id === id)?.does ?? id) };
  }
  static committed(stored: StoredSession): ServiceReceipt[] {
    let end = stored.receipts.length;
    while (end && stored.receipts[end - 1]?.outcome === 'pending') { end--; }
    return stored.receipts.slice(0, end);
  }
  private static adjudication(take: Taken, runner: Runner) {
    if (!take.adjudication) { return; }
    // A ruling's effects are its receipt's own consequences, told from its delta as any act's.
    if (take.adjudication.terms.form === 'ruling') { return take.adjudication; }
    // Only the public facts of this bargain. Never expose the raw delta to prove an outcome.
    const effects = runner.session.campaign.world.view.relations.filter(({ name, args }) =>
      ['longman__suretyTried', 'longman__owesSpades', 'longman__hiredCrew'].includes(name) && args[0] === 'party'
      || name === 'scorns' && args[0] === 'longman__folk' && args[1] === 'party'
      || name === 'inDebtTo' && args[0] === 'party' && args[1] === 'longman__folk'
      || name === 'at' && args[0] === 'longman__folk' && args[1] === 'longman__springs')
      .map(({ name, args }) => ({ name, args }));
    return { ...take.adjudication, effects };
  }
  static receipt(stored: StoredSession, runner: Runner, take: Taken, observation: Said): ServiceReceipt {
    const { session } = runner, { campaign } = session, end = campaign.history.length;
    const pending = observation.moment === 'fight', continued = take.command === 'focus:on' && take.speaker;
    const event = !pending && end > take.history ? runner.last?.event : undefined;
    const kind = pending ? 'fight' : continued ? 'continuation' : event ? 'action' : 'focus';
    const dialogue: ServiceReceipt['dialogue'] = [];
    if (continued) {
      for (const text of observation.scene.prose) { dialogue.push({ by: take.speaker, text }); }
    } else if (event) {
      for (let i = take.history; i < end; i++) {
        for (const line of session.said(i) ?? []) {
          if (line.kind === 'speech') { dialogue.push({ by: line.by ?? campaign.history[i]?.speaker, text: line.text }); }
        }
      }
    }
    const sequence = event ? campaign.history.slice(take.history) : [];
    const engine = !pending ? session.receipts.at(-1) : undefined;
    const steps = session.transcript.steps;
    return { id: take.requestId, category: take.adjudication ? 'adjudicated' : 'canonical',
      adjudication: this.adjudication(take, runner), sessionId: stored.id, revisionBefore: take.before,
      revisionAfter: take.before + 1, command: take.command, by: take.by, suggestionId: take.suggestionId, kind,
      turn: observation.turn, location: observation.at ?? take.location,
      actor: event?.resolution?.actor ?? campaign.playerActor, outcome: pending ? 'pending' : event?.result ?? 'success',
      action: event?.action, act: event?.act, parameters: event?.resolution?.bindings ?? {},
      resolution: event?.resolution?.outcome, elapsed: event?.resolution?.elapsed,
      eventId: event?.resolution?.id,
      checks: sequence.flatMap(e => e.combat.filter(c => c.type === 'check')),
      changes: sequence.flatMap(e => e.changes), consequences: sequence.flatMap(e => e.consequences ?? []),
      narration: event || continued ? observation.scene.prose : pending ? observation.scene.lines : [],
      dialogue, digest: !pending ? steps.at(-1)?.digest : undefined, worldStep: steps.length,
      timings: engine ? { ...engine.timings } : undefined, at: new Date().toISOString() };
  }
  static player(r: ServiceReceipt) {
    const safe: Partial<ServiceReceipt> = { ...r };
    delete safe.changes;
    delete safe.parameters;
    delete safe.timings;
    return safe;
  }
  static script(stored: StoredSession, input: Record<string, unknown>) {
    const format = input.format ?? 'complete', from = Number(input.from ?? 0);
    if (!['dialogue', 'canonical', 'complete'].includes(String(format))) { throw new Error('Invalid format'); }
    const receipts = this.committed(stored).slice(from, from + Math.min(200, Math.max(1, Number(input.limit ?? 50))));
    const scenes = receipts.map(r => ({ revision: r.revisionAfter, command: r.command, location: r.location,
      kind: r.kind, category: r.category, eventId: r.eventId, source: r.act, receipt: r.id,
      ...format === 'dialogue' ? { lines: r.dialogue } : format === 'canonical' ? { lines: r.narration }
        : { narration: r.narration, dialogue: r.dialogue } }));
    const category = scenes.some(s => s.category === 'adjudicated') ? 'mixed' : 'canonical';
    return { sessionId: stored.id, category, format, from, scenes,
      ...!from && format !== 'dialogue' ? { opening: stored.opening } : {} };
  }
}
