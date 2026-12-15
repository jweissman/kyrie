import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { ReaderOpening } from '../../web/reader/reader-opening';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { SavedGame } from '../../web/reader/reader-store';

// A game opened at its campaign's address and reloaded is the same game (OR-8716): what is kept under the address's
// campaign is that campaign's (Channel.world), so the page carries it on, whatever title its summary was kept under.
// It had matched the summary's title to the campaign's name, and set out anew at the quay where they differed (the
// browser groups' reload step, 18 December).
describe('a game reloaded at its campaign\'s address', () => {
  it('is carried on, never set out on anew', async () => {
    const catalog = Creation.catalog(), campaign = catalog.campaigns.find(c => c.id !== 'world')!;
    const kept = { title: 'A title of its own', text: '{}', seed: 'kept' } as unknown as SavedGame;
    const did: string[] = [];
    const app = { props: { query: new URLSearchParams({ campaign: campaign.id }) }, savedGame: kept,
      engine: { request: () => Promise.resolve(catalog) }, setState: () => undefined } as unknown as ReaderApp;
    const opening = new ReaderOpening(app) as unknown as { boot(): Promise<void>; carryOn(): void;
      pick(c: string): Promise<void>; fail(e: unknown): void };
    opening.carryOn = () => { did.push('carried on'); };
    opening.pick = c => { did.push(`set out on ${c}`); return Promise.resolve(); };
    opening.fail = e => { did.push(`failed: ${String(e)}`); };
    await opening.boot();
    expect(did).toEqual(['carried on']);
  });
});
