import { Happenings } from '../../src/narrative/happening';
import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Delta } from 'kyr-lang';
import { EventDelta } from '../../src/campaign/event-delta';
import { Tiny } from '../support/tiny';

// A command carries what it changed in the world as values (OR-9505; the owner's architecture review of 24 December,
// asks/2026-12-24-arch-review.md §2): Commanded.delta, the one its result's durable text was written from. Within the
// engine and the player no one reads the text back: only a history restored (a game taken up again, a checkpoint put
// back) is read from its words, once (EventDelta.of, WorldChange.delta), and the diagnostics read their reports' words.
const world = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place gate "the gate" is room at 1, 0 outdoors.
  Company party "You" of 1 at yard.
  Action drive(actor: group) "Drive the beasts on" { Requires at(actor, yard). Time 1.
    On success { Set quantity(actor, gold) to 1. Retract at(actor, yard). Assert at(actor, gate). } Result "The beasts go in at a run.". }
  Goal false.`;
const root = join(import.meta.dir, '../..');
// The engine's and the player's readers of what a command did: everything but the persistence boundary (EventDelta,
// where a restored history is read) and the diagnostics (src/cli, scripts).
const readers = ['src/**/*.ts', 'web/**/*.ts', 'web/**/*.tsx'];
const boundary = /^src\/(?:cli\/|campaign\/event-delta\.ts$)/;
const files = () => readers.flatMap(g => [...new Glob(g).scanSync(root)]).filter(f => !boundary.test(f)).sort();
// The change text read: its reader, a change's words written to be looked for ("+ at(", `- ${r}(`), a pattern for
// them (/^\+ knows\(/, /^- at\(/, /^[+-] /), or an event's changes taken as text.
const parsed = [/\bWorldChange\b/, /[`'"][+-] (?:\w+|\$\{[^}]+\})\(/, /\^(?:\\\+|-|\[\+-\]) [^/]*\\\(/,
  /\b(?:e|ev|event|last|lastMove|died|decision|\w+Event)\??\.changes\b/];
const found = () => files().flatMap(f => readFileSync(join(root, f), 'utf8').split('\n')
  .flatMap((line, i) => !line.trim().startsWith('//') && parsed.some(p => p.test(line)) ? [`${f}:${i + 1}`] : []));

describe('a command\'s structured delta', () => {
  it('attributes hostility only to the actor the evidence concerns, even with misleading command names', () => {
    const delta = Delta.made([
      { sign: '+', name: 'objected', args: ['keeper', 'ring'] },
      { sign: '+', name: 'hostile', args: ['keeper', 'party'] },
      { sign: '+', name: 'hostile', args: ['guard', 'party'] },
    ]);
    for (const action of ['run_errand()', 'pick_flowers()', 'cast_vote()']) {
      const turns = Happenings.read({ action, delta }, 'party', new Set()).filter(h => h.kind === 'turn');
      expect(turns.map(h => [h.actor, h.cause])).toEqual([['keeper', 'theft'], ['guard', undefined]]);
    }
  });
  it('uses the target of a fight or a spell and the animal bound by a repeated pat', () => {
    const delta = Delta.made([{ sign: '+', name: 'hostile', args: ['guard', 'party'] }]);
    const event = { action: 'unrelated', delta };
    const cause = (name: string, ...args: string[]) =>
      Happenings.read(event, 'party', new Set(), { resolve: { kind: 'call', name, args } })[0]?.cause;
    expect(cause('combat', 'guard')).toBe('attack');
    expect(cause('invoke', 'bolt', 'mage', 'guard')).toBe('spell');
    expect(cause('invoke', 'bolt', 'guard', 'other')).toBeUndefined();
    const pet = { schema: 'pet', bindings: { animal: 'patch' } };
    expect(Happenings.read({ ...event, delta: Delta.none }, 'party', new Set(['patch']), pet))
      .toEqual([{ actor: 'patch', command: 'unrelated', kind: 'pet' }]);
  });
  it('is carried live, its result\'s text written from it, never read back', async () => {
    const t = await Tiny.start(world, { horizon: [] });
    const restored = EventDelta.restored, act = t.campaign.offered().find(o => o.id.includes('drive'))!.id;
    const done = await t.session.command({ key: act, act });
    expect(Delta.has(done.delta, '+', 'at', ['party', 't__gate'])).toBe(true);
    expect(Delta.has(done.delta, '-', 'at', ['party', 't__yard'])).toBe(true);
    expect(done.delta.entities.has('t__gate')).toBe(true);
    expect(Delta.lines(done.delta)).toEqual(done.result.changes);
    expect(EventDelta.of(done.result)).toBe(done.delta);
    expect(EventDelta.of(t.campaign.history.at(-1)!)).toBe(done.delta);
    // And so the player has it, of the campaign it reads (CampaignView.changed), the record's own.
    expect(t.campaign.changed(t.campaign.history.at(-1)!)).toBe(done.delta);
    done.projection(); done.telling();
    expect(EventDelta.restored).toBe(restored);
    // A history restored from its text reads back the same values, once.
    const kept = { changes: [...done.result.changes] };
    expect(EventDelta.of(kept)).toEqual(done.delta);
    expect(EventDelta.of(kept)).toBe(EventDelta.of(kept));
    expect(EventDelta.restored).toBe(restored + 1);
  });
  it('is the only way any reader in the engine or the player has what a command changed', () => {
    expect(files().length).toBeGreaterThan(500);
    expect(found()).toEqual([]);
  });
  it('sees a reading of the text, where one is written', () => {
    for (const line of ['WorldChange.of(event.changes, \'at\')', 'last.changes.includes(x)', '`+ at(${a}, ${b})`',
      '"- weary(party)"', '/^\\+ knows\\(/.test(c)', '/^[+-] (at|been)\\(/', '/^- at\\(${p}, (.+)\\)$/', 'lastMove?.changes']) {
      expect(parsed.some(p => p.test(line))).toBe(true);
    }
    for (const line of ['EventDelta.of(event)', 'Delta.facts(delta, \'at\')', 'this.changes.includes(s)',
      'after.changesSince(before)', '/^\\+(\\d+d\\d+) healing$/', 'text.replace(/^- /, \'\')']) {
      expect(parsed.some(p => p.test(line))).toBe(false);
    }
  });
});
