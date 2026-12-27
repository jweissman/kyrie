import { describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { Serve } from '../src/cli/serve';
import { PlayHttpServer } from '../src/cli/service/play-http-server';
import { PlayService } from '../src/cli/service/play-service';
import { MemorySessionRepository } from '../src/cli/service/memory-session-repository';
import { ShelvedRooms } from './support/shelved-rooms';
import { Table } from './support/table';
import { Journey } from '../src/session/journey';

// The Long Man, what the company is for (doc/imbar/adventures/the-long-man.md (archived: docs-prune-2026-12-28)): the
// shipped party (ranger, warrior,
// cleric) played by the labels a player sees. Nothing here is given, put or asserted except where a test says so.
const home = 'data/campaigns/the-long-man.campaign.json';
type Pursued = { revision: number; stopped: unknown; receipts: unknown[] };
const told = (j: Journey) => j.taken.map(x => `${x.page} ${x.told}`).join('\n');
// (the page curls its quotes; a pattern here steers clear of them)

describe('The Long Man, the ranger\'s drain', () => {
  it('lets the shipped ranger into the sluice chamber without the steward\'s key, the grate or the steward\'s ill will', async () => {
    const j = await Journey.start(home, 'drain');
    await j.play('>taproom', 'Buy › A torch', '>springs');
    expect(j.holds('knows', 'party', 'longman__drain_known')).toBe(false);
    expect(j.offers('Walk the ditch at the springs')).toBe(true);
    await j.play('Walk the ditch at the springs');
    expect(j.holds('knows', 'party', 'longman__drain_known')).toBe(true);
    expect(j.offers('Walk the ditch at the springs')).toBe(false);
    await j.play('>sluice', 'a torch: Light');
    expect(j.at('party')).toBe('longman__sluice');
    // The key is the Hall's, and was never asked for; the grate is as it was; the steward has no quarrel with them.
    expect(j.holds('state', 'grate', 'locked')).toBe(true);
    expect(j.holds('holding', 'party', 'cell_key')).toBe(false);
    expect(j.holds('hostile', 'venn', 'party')).toBe(false);
    expect(told(j)).toContain('The grate over the culvert is still locked.');
    expect(told(j)).not.toContain('Nobody at the Hall knows you are inside the hill');
  }, 240000);
  it('keeps reading the grass exclusive to a ranger even when a pole can sound the stone', async () => {
    const j = await Journey.start(home, 'drain-without', {
      party: [{ name: 'Bran', raceId: 'human', classId: 'warrior' }, { name: 'Dori', raceId: 'dwarf', classId: 'cleric' },
        { name: 'Fenn', raceId: 'human', classId: 'thief' }] });
    await j.play('>springs');
    expect(j.offers('Walk the ditch at the springs')).toBe(false);
    expect(j.holds('knows', 'party', 'longman__drain_known')).toBe(false);
  }, 120000);
  it('leaves the ordinary way as it was: the steward lends his key to a company that asks', async () => {
    const j = await Journey.start(home, 'key');
    await j.play('>study', 'Ask Aldous Venn about the Mower', "Take the steward's iron key from the hook", '>springs', '>hollow_door');
    expect(j.holds('holding', 'party', 'cell_key')).toBe(true);
    await j.play('Unlock the grate');
    expect(j.holds('state', 'grate', 'open')).toBe(true);
  }, 240000);
});

describe('The Long Man, the quarrel is a choice', () => {
  const toQuarrel = async (seed: string) => {
    const j = await Journey.start(home, seed);
    // The notice is on the Ox's door; the notches are down the gauge shaft. Both are read, not handed over.
    await j.play('>taproom', 'Buy › A torch', '>green', '>study', 'Ask Aldous Venn about the Mower', '>crest', '>gauge_head',
      '>gallery', 'a torch: Light', '>shaft_foot', 'Read the notches');
    return j;
  };
  it('lets the warrior\'s way buy a foreman and shut out the chapel; the cleric\'s way wake the priest, and the other not both', async () => {
    const w = await toQuarrel('quarrel-w');
    await w.play('>green');
    expect(w.page).toMatch(/Forty crowns is forty crowns/);
    expect(w.holds('quarrelled', 'party')).toBe(true);
    await w.play('is right about the forty crowns');
    expect(w.holds('sidedWarrior', 'party')).toBe(true);
    expect(w.holds('promisedDoor', 'dunnet')).toBe(true);
    expect(w.holds('convinced', 'ysolt')).toBe(false);
    expect(w.offers('is right, and take the font to Mother Ysolt')).toBe(false);
    const c = await toQuarrel('quarrel-c');
    await c.play('>green', 'is right, and take the font to Mother Ysolt');
    expect(c.holds('sidedCleric', 'party')).toBe(true);
    expect(c.holds('convinced', 'ysolt')).toBe(true);
    expect(c.holds('promisedDoor', 'dunnet')).toBe(false);
    expect(c.offers('is right about the forty crowns')).toBe(false);
  }, 300000);
});

describe('The Long Man, the priest and the reeve', () => {
  it('has Mother Ysolt, told the notches, change her sermon, and the font show it', async () => {
    const j = await Journey.start(home, 'sermon');
    await j.play('>taproom', 'Buy › A torch', '>crest', '>gauge_head', '>gallery', 'a torch: Light', '>shaft_foot', 'Read the notches', '>nave');
    expect(j.offers('what she will preach on Sunday')).toBe(false);
    await j.play('Tell Mother Ysolt what the notches on the font are');
    expect(j.holds('convinced', 'ysolt')).toBe(true);
    await j.play('what she will preach on Sunday');
    expect(told(j)).toMatch(/A wall can only be mended/);
    expect(j.holds('sermonChanged', 'ysolt')).toBe(true);
    await j.play('=+1');
    expect(j.page).toMatch(/capitals, HERE/);
  }, 300000);
  it('has Gammer Coller give up the reeve\'s rod, once she has seen it fit the wheel and does not need to pretend', async () => {
    const j = await Journey.start(home, 'rod');
    expect(j.offers('Tell Gammer Coller the rod fits a wheel')).toBe(false);
    await j.play('>crest', '=until knows(party, mower_keeps)', '>reeve_room', 'about the rod', 'for the loan', '^Take',
      '>lakeshore', 'push the punt', '>water_house');
    expect(j.holds('knows', 'party', 'longman__rod_fits')).toBe(true);
    await j.play('>reeve_room', 'Tell Gammer Coller the rod fits a wheel');
    expect(told(j)).toMatch(/I knew they measured it and I did not want to be the one who knew/);
    expect(j.holds('rodGiven', 'nell')).toBe(true);
    expect(j.holds('holding', 'party', 'sluice_rod')).toBe(true);
    expect(j.offers('Tell Gammer Coller the rod fits a wheel')).toBe(false);
  }, 240000);
});

describe('The Long Man, off the road', () => {
  it('has a hum at the springs and a quarrel over the time at the Ox', async () => {
    const j = await Journey.start(home, 'hum');
    await j.play('>taproom', 'Ask Martin Pask about the two clocks');
    expect(told(j)).toMatch(/owed money by a dead man/);
    expect(j.offers('Ask Martin Pask about the two clocks')).toBe(false);
    await j.play('>springs', '=+1');
    expect(j.page).toMatch(/feel the Long Man in your back teeth/);
  }, 240000);
});
describe('The Long Man, its keeper and the sluice', () => {
  // The sluice left open, the Mower met on the crest by night: it turns to the company first, and lets be who goes.
  const open = async (seed: string) => {
    const j = await Journey.start(home, seed);
    await j.play('=day 1 23:00');
    j.put('party', 'crest'); j.assert('state', 'bottom_sluice', 'open');
    await j.play('=+1');
    expect(j.holds('warned', 'mower', 'party')).toBe(true);
    expect(j.holds('assails', 'mower', 'party')).toBe(false);
    return j;
  };
  it('turns to whoever opened it, and does not follow one who goes', async () => {
    const j = await open('sluice-left');
    j.put('party', 'yard');
    await j.play('=+2');
    expect(j.holds('warned', 'mower', 'party')).toBe(false);
    expect(j.holds('assails', 'mower', 'party')).toBe(false);
  }, 60000);
  it('comes at one who stays by it', async () => {
    const j = await open('sluice-stayed');
    await j.play('=+2');
    expect(told(j)).toMatch(/long arm comes round/);
  }, 60000);
});

describe('remote play transport', () => {
  it('shares one campaign with an invited advisor across transports and a restart', async () => {
    const repo = new MemorySessionRepository(), token = crypto.randomUUID(), host = crypto.randomUUID();
    const server = new PlayHttpServer(new PlayService(repo), { port: 0, hostname: '127.0.0.1',
      data: '.cache/play-service-test', dmToken: host, maxSessions: 2, timeoutMs: 120000, maxRssMb: 2048,
      allowedHosts: [], shareBaseUrl: 'https://table.example',
      seats: [{ token, principal: 'guest', role: 'advisor', ...Table.room }] });
    const base = 'http://127.0.0.1:' + (await server.start()).port, guest = await Table.join(base, token);
    try {
      const input = { id: 'item:pole' }, local = await new Serve().handle({ operation: 'info', input });
      const book = await Table.call(guest, 'info', input);
      expect(JSON.parse(JSON.stringify(local))).toEqual({ result: book });
      expect(await (await Table.request(base, token, 'info', input)).json()).toEqual({ ok: true, result: book });
      const start = { ...Table.room, campaign: home,
        character: { name: 'Fen', calling: 'ranger' } };
      const begun = await Table.request(base, host, 'start_session', start);
      const startResult = await begun.json() as { result: { manifest: { company: { id: string }[] } } };
      expect(startResult).toMatchObject({ ok: true, result: { manifest: {
        company: [{ name: 'Fen' }, { name: 'Bran' }, { name: 'Dori' }] } } });
      const memberId = startResult.result.manifest.company[0]!.id;
      const sheet = await Table.call(guest, 'character_sheet', { ...Table.room, memberId });
      expect(sheet).toMatchObject({ character: { id: memberId, name: 'Fen' }, ruleset: 'Kyrie' });
      expect(await (await Table.request(base, token, 'character_sheet', { ...Table.room, memberId })).json())
        .toEqual({ ok: true, result: sheet });
      expect((await guest.callTool({ name: 'share_sheet', arguments: { ...Table.room, memberId } })).isError).toBe(true);
      const shared = await (await Table.request(base, host, 'share_sheet', { ...Table.room, memberId })).json() as
        { result: { url: string } };
      const path = new URL(shared.result.url).pathname, page = await fetch(base + path);
      expect(page.status).toBe(200);
      expect(page.headers.get('cache-control')).toBe('no-store');
      expect(await page.text()).toContain('<h1>Fen</h1>');
      const observed = await Table.call(guest, 'observe', { ...Table.room, includeActions: true });
      const offered = await Table.call(guest, 'available_actions', Table.room);
      expect(observed).toMatchObject({ revision: offered.revision, actions: offered.actions });
      expect(await Table.call(guest, 'observe', Table.room)).not.toHaveProperty('actions');
      expect(await (await Table.request(base, token, 'observe', { ...Table.room, includeActions: true })).json())
        .toEqual({ ok: true, result: observed });
      const target = await Table.call(guest, 'focus', { ...Table.room, id: 'longman__ridge' });
      expect(target?.actions).toContainEqual(expect.objectContaining({ id: Table.inspect.actionId }));
      const suggestion = { ...Table.inspect, requestId: 's1', intent: 'Read the ridge' };
      expect(await Table.call(guest, 'suggest', suggestion)).toMatchObject({ category: 'intention', by: 'guest' });
      const command = { ...Table.inspect, requestId: 't1', suggestionId: 's1' };
      expect((await Table.request(base, token, 'command', command)).status).toBe(403);
      expect((await Table.request(base, token, 'observe', { sessionId: 'other' })).status).toBe(403);
      expect((await guest.callTool({ name: 'inspect', arguments: { ...input, ...Table.room } })).isError).toBe(true);
      const [a, b] = await Promise.all([Table.request(base, host, 'command', command),
        Table.request(base, host, 'command', command)]);
      const result = await a.json() as { result: { receipt: object } };
      expect(await b.json()).toEqual(result);
      const receipt = result.result.receipt;
      expect(receipt).toMatchObject({ suggestionId: 's1', revisionAfter: 1,
        consequences: [expect.objectContaining({ kind: 'learned', what: 'longman__rush_line' })] });
      expect(receipt).not.toHaveProperty('changes');
      expect((await Table.call(guest, 'history', Table.room))?.receipts).toEqual([receipt]);
      const after = new PlayService(repo);
      const replay = await after.call({ operation: 'command', input: command }, { role: 'dm' });
      expect(JSON.parse(JSON.stringify(replay))).toEqual(result.result);
      await expect(after.call({ operation: 'command', input: { ...command, actionId: 'wait_hour' } },
        { role: 'dm' })).rejects.toThrow('reuse');
      expect((await Table.request(base, host, 'close_session', { ...Table.room, confirm: true })).status).toBe(200);
      expect((await fetch(base + path)).status).toBe(404);
    } finally { await guest.close(); server.stop(); }
  }, 180000);
});

describe('authenticated DM tools', () => {
  it('draws two different situations, binds terms before a roll, and leaves the original deals playable', async () => {
    const repo = new MemorySessionRepository(), host = crypto.randomUUID(), playerToken = crypto.randomUUID();
    const server = new PlayHttpServer(new PlayService(repo), { port: 0, hostname: '127.0.0.1',
      data: '.cache/play-service-test', dmToken: host, playerToken, maxSessions: 3,
      timeoutMs: 120000, maxRssMb: 2048, allowedHosts: [] });
    const base = 'http://127.0.0.1:' + (await server.start()).port, dm = await Table.join(base, host);
    try {
      const setup = { seed: 'rain', situation: { id: 'merrow_relief', pressure: 'lean' } };
      const preview = await Table.call(dm, 'draw_situation', setup);
      expect(preview).toMatchObject({ category: 'authorial', need: 'bread', deadline: 'ten' });
      expect((await Table.request(base, playerToken, 'draw_situation', setup)).status).toBe(403);
      for (const need of ['bread', 'wages']) {
        const sessionId = 'relief-' + need;
        const start = { sessionId, ...setup, campaign: preview.campaign,
          ...need === 'wages' ? { situation: { ...setup.situation, need, deadline: 'noon' } } : {} };
        if (need === 'bread') { await Table.call(dm, 'start_session', start); }
        else { expect((await Table.request(base, host, 'start_session', start)).status).toBe(200); }
        const act = (actionId: string, expectedRevision: number) => Table.call(dm, 'command',
          { sessionId, actionId, expectedRevision, requestId: 'turn-' + expectedRevision });
        const plan = { sessionId, form: 'stand_surety', actor: 'party', target: 'longman__folk',
          expectedRevision: 2, intent: 'Work on credit', reason: 'Keep cash for provisions' };
        await act('go(longman__south_road,longman__green)', 0);
        const terms = await act('longman__hear_terms', 1);
        expect(JSON.stringify(terms.receipt)).toContain(need === 'bread' ? 'food' : 'crown');
        const before = await Table.call(dm, 'available_actions', { sessionId });
        const ids = (before.actions as { id: string }[]).map(a => a.id);
        const job = ids.find(id => id.startsWith('longman__equip_crew'));
        if (!job) { throw new Error('No crew offer among ' + ids.join(', ')); }
        expect(JSON.stringify(before)).not.toContain('stand_surety');
        if (need === 'wages') {
          expect(await act(job, 2)).toMatchObject({ receipt: { consequences: expect.arrayContaining([
            expect.objectContaining({ kind: 'spent', of: 'gold', quantity: 1 }),
          ]) } });
          const status = await Table.call(dm, 'inspect', { sessionId, view: 'topology', id: 'longman__folk' });
          expect(status.rows).toContainEqual({ name: 'at', args: ['longman__folk', 'longman__springs'] });
          continue;
        }
        await expect(Table.call(dm, 'propose_adjudication', { ...plan, intent: job })).rejects.toThrow('ordinary');
        const { proposalId } = await Table.call(dm, 'propose_adjudication', plan);
        const resolve = { ...plan, proposalId, requestId: 'oath' };
        expect((await Table.request(base, playerToken, 'adjudicate', resolve)).status).toBe(403);
        expect((await Table.request(base, host, 'adjudicate', { ...resolve, roll: 20 })).status).toBe(400);
        expect(await Table.call(dm, 'available_actions', { sessionId })).toEqual(before);
        const rolled = await Table.call(dm, 'adjudicate', resolve);
        expect(rolled).toMatchObject({ revision: 3, receipt: { category: 'adjudicated', outcome: 'failure',
          adjudication: { effects: expect.arrayContaining([{ name: 'scorns', args: ['longman__folk', 'party'] }]) },
          checks: [expect.objectContaining({ skill: 'persuasion', success: false })] } });
        expect(await Table.call(dm, 'adjudicate', resolve)).toEqual(rolled);
        const saved = new PlayService(repo);
        expect(await saved.call({ operation: 'resume_session', input: { sessionId } }, { role: 'player' }))
          .toMatchObject({ session: { revision: 3 } });
        await expect(Table.call(dm, 'propose_adjudication', { ...plan, expectedRevision: 3 })).rejects.toThrow('unused');
        expect(await act(job, 3)).toMatchObject({ receipt: { consequences: expect.arrayContaining([
          expect.objectContaining({ kind: 'spent', of: 'rations', quantity: 1 }),
        ]) } });
      }
    } finally { await dm.close(); server.stop(); }
  }, 300000);

  it('names the actual deal even when the same talk row changes from a question to a purchase', async () => {
    const service = new PlayService(new MemorySessionRepository()), sessionId = 'market', role = 'dm';
    await service.call({ operation: 'start_session', input: { sessionId,
      campaign: home } }, { role });
    const act = (actionId: string, expectedRevision: number) => service.call({ operation: 'command',
      input: { sessionId, expectedRevision, requestId: 'turn' + expectedRevision, actionId } }, { role });
    await act('look_closely(longman__ridge)', 0);
    await act('go(longman__south_road,longman__green)', 1);
    const offered = async () => (await service.call({ operation: 'available_actions', input: { sessionId } },
      { role }) as { actions: { id: string; label: string }[] }).actions;
    expect((await offered()).find(r => r.id === 'longman__folk_rushes')?.label).toContain('water');
    await act('longman__folk_rushes', 2);
    expect((await offered()).find(r => r.id === 'longman__hire_spades')?.label).toContain('four crowns');
    await expect(act('longman__folk_rushes', 3)).rejects.toThrow('Action not offered');
    await expect(act('longman__folk#talk', 3)).rejects.toThrow('Action not offered');
    const paid = await act('longman__hire_spades', 3);
    expect(paid).toMatchObject({ revision: 4, receipt: { consequences: expect.arrayContaining([
      expect.objectContaining({ kind: 'spent', of: 'gold', quantity: 4 }),
    ]) } });
    const script = await service.call({ operation: 'teleplay', input: { sessionId, format: 'dialogue' } }, { role });
    expect(JSON.stringify(script)).toContain('Four crowns');
    const where = await service.call({ operation: 'inspect', input: { sessionId, id: 'longman__folk',
      view: 'topology' } }, { role });
    expect(where).toMatchObject({ rows: expect.arrayContaining([
      { name: 'at', args: ['longman__folk', 'longman__springs'] },
    ]) });
    const autoplay = { operation: 'autoplay', input: { sessionId, requestId: 'look-about', expectedRevision: 4,
      policy: 'investigate', steps: 2 } };
    await expect(service.call(autoplay, { role: 'player' })).rejects.toThrow('DM authority');
    expect(await service.call(autoplay, { role })).toMatchObject({ revision: 6, category: 'canonical' });
    await expect(service.call(autoplay, { role })).rejects.toThrow('Revision conflict');
  }, 240000);
  it('pursues a plan past mere moving to the first conversation; a lab walker stops at the same moments', async () => {
    const service = new PlayService(new MemorySessionRepository()), sessionId = 'pursued', role = 'dm' as const;
    await service.call({ operation: 'start_session', input: { sessionId, campaign: home, seed: 'merrow' } }, { role });
    const pursue = (requestId: string, expectedRevision: number, plan: string[]) => service.call({
      operation: 'pursue', input: { sessionId, requestId, expectedRevision, plan } }, { role }) as Promise<Pursued>;
    const green = 'go(longman__south_road,longman__green)';
    const walked = await pursue('walk', 0, [green, 'talk_to(longman__folk)', 'examine(longman__notice)']);
    expect(walked).toMatchObject({ revision: 2, receipts: { length: 2 },
      stopped: { reason: 'conversation', step: 2, actionId: 'talk_to(longman__folk)' } });
    expect(await pursue('nowhere', 2, [green])).toMatchObject({ revision: 2,
      stopped: { reason: 'not offered', step: 0, actionId: green } });
    const walker = await service.call({ operation: 'autoplay', input: { sessionId, requestId: 'lab',
      expectedRevision: 2, policy: 'follow', steps: 24, stopAt: 'moment' } }, { role }) as Pursued;
    expect(walker.stopped).not.toBe('limit');
    expect(walker.revision).toBeLessThan(2 + 24);
  }, 60000);
});

describe('an evening at the table', () => {
  it('keeps the same adjudication and combat for the DM and two invited players', async () => {
    const host = crypto.randomUUID(), path = await mkdtemp(join(tmpdir(), 'kyrie-table-'));
    const room = { sessionId: 'the-four-spades' }, seats = ['fen', 'bran'].map(principal =>
      ({ ...room, principal, token: crypto.randomUUID(), role: 'player' as const }));
    const server = new PlayHttpServer(PlayService.files(path), { port: 0, hostname: '127.0.0.1', data: path,
      dmToken: host, maxSessions: 1, timeoutMs: 120000, maxRssMb: 2048, allowedHosts: [], seats });
    const base = 'http://127.0.0.1:' + (await server.start()).port;
    const [dm, fen, bran] = await Promise.all([host, seats[0]!.token, seats[1]!.token].map(t => Table.join(base, t)));
    try {
      await Table.call(dm!, 'start_session', { ...room, seed: 'rain', campaign: home,
        situation: { id: 'merrow_relief', pressure: 'lean' } });
      for (const client of [fen!, bran!]) {
        expect(await Table.call(client, 'list_sessions', {})).toMatchObject({ sessions: [{ id: room.sessionId }] });
        expect(await Table.call(client, 'resume_session', room)).toMatchObject({ session: { revision: 0 } });
      }
      let revision = 0;
      const command = async (client: Client, actionId: string) => {
        const options = await Table.call(client, 'available_actions', room);
        const ids = (options.actions as { id: string }[]).map(a => a.id);
        expect(ids).toContain(actionId);
        const response = await Table.call(client, 'command', { ...room, actionId, expectedRevision: revision,
          requestId: 'turn-' + revision });
        expect(response.revision).toBe(++revision);
        return response;
      };
      await command(fen!, 'go(longman__south_road,longman__green)');
      await command(bran!, 'longman__hear_terms');
      const terms = { ...room, expectedRevision: revision, form: 'stand_surety', actor: 'party',
        target: 'longman__folk', intent: 'Promise them their wages', reason: 'Save the food for tonight' };
      const { proposalId } = await Table.call(dm!, 'propose_adjudication', terms);
      const pledge = { ...terms, proposalId, requestId: 'promise' };
      const outcome = await Table.call(dm!, 'adjudicate', pledge);
      expect(outcome.revision).toBe(++revision);
      await command(fen!, 'go(longman__hall_lane,longman__yard)');
      await command(bran!, 'go(longman__crest_steps,longman__crest)');
      const interrupted = await command(fen!, 'wait_for_dark');
      expect(JSON.stringify(interrupted.receipt)).toContain('handcart');
      const villagers = await Table.call(dm!, 'inspect', { ...room, view: 'topology', id: 'longman__folk' });
      expect(villagers.rows).toContainEqual({ name: 'at', args: ['longman__folk', 'longman__green'] });
      await command(fen!, 'wait_for_dark');
      let response = await command(bran!, 'attack(longman__mower)');
      expect(response.pending).toBe(true);
      const before = revision - 1;
      expect((await Table.call(fen!, 'history', room)).receipts).toHaveLength(before);
      response = await command(fen!, 'fight:auto');
      for (let i = 0; i < 20 && response.pending; i++) { response = await command(bran!, 'fight:through'); }
      expect(response.pending).toBe(false);
      const history = await Table.call(fen!, 'history', { ...room, limit: 100 });
      expect(history.receipts).toHaveLength(revision);
      expect((history.receipts as unknown[]).slice(0, 3)).toEqual([expect.objectContaining({ by: 'fen' }),
        expect.objectContaining({ by: 'bran' }), expect.objectContaining({ by: 'dm', category: 'adjudicated' })]);
      expect(await Table.call(bran!, 'history', { ...room, limit: 100 })).toEqual(history);
      await Table.call(dm!, 'checkpoint', room);
      const saved = PlayService.files(path);
      expect(await saved.call({ operation: 'resume_session', input: room }, { role: 'player' }))
        .toMatchObject({ session: { revision }, pending: false });
      expect(await saved.call({ operation: 'history', input: { ...room, limit: 100 } }, { role: 'player' }))
        .toEqual(history);
    } finally {
      await Promise.all([dm!, fen!, bran!].map(client => client.close()));
      server.stop();
      await rm(path, { recursive: true, force: true });
    }
  }, 240000);
});

describe('a ruling at the table', () => {
  it('rolls, writes its change to the world, keeps it through a reload, and is not ruled twice', async () => {
    const repo = new MemorySessionRepository(), role = 'dm' as const, sessionId = 'ruled';
    const call = <T,>(service: PlayService, operation: string, input: object) =>
      service.call({ operation, input: { sessionId, ...input } }, { role }) as Promise<T>;
    const service = new PlayService(repo);
    await call(service, 'start_session', { campaign: home, seed: 'merrow' });
    const ask = { sessionId, expectedRevision: 0, actor: 'party', reason: 'a busker', minutes: 30,
      difficulty: 'dc_fair', label: 'Ask for a few coppers', intent: 'I ask around for a few coppers', skill: 'persuasion', success: ['+2 gold'], result: 'Two coppers.', otherwise: 'Nobody spares a thing.' };
    const proposed = await call<{ proposalId: string; terms: { effects: object } }>(service, 'propose_ruling', ask);
    expect(proposed.terms.effects).toEqual({ success: ['increase quantity(party, gold) by 2'], failure: [] });
    const done = await call<{ revision: number; receipt: object }>(service, 'rule',
      { ...ask, proposalId: proposed.proposalId, requestId: 'r1' });
    expect(done.receipt).toMatchObject({ category: 'adjudicated', checks: [{ skill: 'persuasion' }] });
    const again = { ...ask, expectedRevision: done.revision };
    await expect(call(new PlayService(repo), 'propose_ruling', again)).rejects.toThrow('Already ruled');
  });
  // What comes due of a ruling is written to the world as it is ruled, and happens once, hours on, wherever the
  // company is: here the carter back for his coin an hour after the asking, however it went.
  it('comes due later, once, as the world keeps it', async () => {
    const service = new PlayService(new MemorySessionRepository()), sessionId = 'due';
    const call = <T,>(operation: string, input: object) =>
      service.call({ operation, input: { sessionId, ...input } }, { role: 'dm' }) as Promise<T>;
    await call('start_session', { campaign: home, seed: 'merrow' });
    const ask = { expectedRevision: 0, actor: 'party', reason: 'a busker', minutes: 30, difficulty: 'dc_fair',
      label: 'Ask for a few coppers', intent: 'I ask around for a few coppers', skill: 'persuasion',
      success: ['+2 gold'], result: 'Two coppers.', otherwise: 'Nobody spares a thing.',
      later: { hours: 1, on: 'either', says: 'A carter comes back for the coin he says you cadged.', effects: ['-1 gold'] } };
    await expect(call('propose_ruling', { ...ask, later: { ...ask.later, effects: ['+1 gold'] } }))
      .rejects.toThrow('A failure cannot reward');
    const proposed = await call<{ proposalId: string; terms: { effects: object } }>('propose_ruling', ask);
    expect(proposed.terms.effects).toMatchObject({ later: ['decrease quantity(party, gold) by 1'] });
    await call('rule', { ...ask, proposalId: proposed.proposalId, requestId: 'r' });
    type Waited = { receipt: { narration: string[]; consequences: object[] } };
    const wait = (n: number) => call<Waited>('command', { actionId: 'wait_hour', expectedRevision: n, requestId: `w${n}` });
    expect((await wait(1)).receipt).toMatchObject({ narration: [ask.later.says], consequences: [{ of: 'gold', quantity: 1 }] });
    expect((await wait(2)).receipt.narration).not.toContain(ask.later.says);
  }, 60000);
  // Who tries, who helps, how far it went (DR-479): Bran asks, Elen helps (two dice, the higher kept), and a roll
  // beaten by five or more adds the strong success's coin and is told in its words; and someone resists it as ten and
  // their best at what they resist with.
  it('is made by one of the company, helped, by degrees, or against someone', async () => {
    const service = new PlayService(new MemorySessionRepository()), sessionId = 'by';
    const call = <T,>(operation: string, input: object) =>
      service.call({ operation, input: { sessionId, ...input } }, { role: 'dm' }) as Promise<T>;
    await call('start_session', { campaign: home, seed: 'merrow' });
    const ask = { expectedRevision: 0, actor: 'party', reason: 'a busker', minutes: 30, difficulty: 'dc_fair',
      label: 'Ask for a few coppers', intent: 'I ask around for a few coppers', skill: 'persuasion',
      success: ['+2 gold'], result: 'Two coppers.', otherwise: 'Nobody spares a thing.', by: 'Bran', help: 'Elen',
      strong: { says: 'A whole crown.', effects: ['+1 gold'] }, badly: { says: 'Someone calls the reeve.' } };
    await expect(call('propose_ruling', { ...ask, help: 'Bran' })).rejects.toThrow('cannot help themselves');
    await expect(call('propose_ruling', { ...ask, against: 'Hob' })).rejects.toThrow('one of the two');
    type Proposed = { proposalId: string; terms: { check: object; effects: object } };
    const contest = await call<Proposed>('propose_ruling', { ...ask, difficulty: undefined, against: 'Hob',
      resists: 'insight', by: undefined, help: undefined }).catch((e: Error) => e.message);
    expect(contest).toContain('does not hold here');
    const proposed = await call<Proposed>('propose_ruling', ask);
    expect(proposed.terms.check).toMatchObject({ toBeat: 13, edge: 1, by: { name: 'Bran' }, help: { name: 'Elen' } });
    expect(proposed.terms.effects).toMatchObject({ strong: ['increase quantity(party, gold) by 1'] });
    type Done = { receipt: { checks: object[]; narration: string[]; consequences: object[] } };
    const done = await call<Done>('rule', { ...ask, proposalId: proposed.proposalId, requestId: 'r' });
    expect(done.receipt.checks).toMatchObject([{ actor: 'longman__party_2', edge: 1, dice: [19, 17], success: true }]);
    expect(done.receipt.narration).toEqual(['A whole crown.']);
    expect(done.receipt.consequences).toMatchObject([{ of: 'gold', quantity: 3 }]);
  }, 60000);
  // It is an act written into the place's own module on a copy of the game, and the room's own from then on: on the
  // disk it is kept as anything installed in a room is (RoomInstalls, OR-12121).
  it('is written once in its room, and by no command after, beside a country left as it was', async () => {
    const rooms = new ShelvedRooms(), { shelf } = rooms, label = 'Ask for a few coppers';
    await rooms.call('start_session', { sessionId: 'a', campaign: home, seed: 'merrow' });
    const [country] = shelf.countries as [string], was = shelf.written(country);
    const ruling = { sessionId: 'a', expectedRevision: 0, actor: 'party', label, intent: 'I ask for coppers',
      reason: 'they are paid today', minutes: 10, standing: true, skill: 'persuasion', difficulty: 'dc_fair',
      success: ['+2 gold'], result: 'Two coppers.', otherwise: 'Nobody spares a thing.' };
    const { proposalId } = await rooms.call('propose_ruling', ruling) as { proposalId: string };
    await rooms.call('rule', { ...ruling, proposalId, requestId: 'coppers' });
    const [ruled] = shelf.installed as [string], once = shelf.written(ruled);
    expect([ruled, 'a.json'].map(f => shelf.text(f).includes(`"name":"${label}"`))).toEqual([true, false]);
    await rooms.hour('a', 1);
    const before = [await rooms.offers('a'), rooms.live('a')];
    rooms.again();
    expect([await rooms.offers('a'), rooms.live('a')]).toEqual(before);
    await rooms.hour('a', 2);
    expect([shelf.installed, shelf.written(ruled), shelf.written(country), shelf.own('a.json')])
      .toEqual([[ruled], once, was, []]);
    shelf.clear();
  }, 60000);
});

describe('a save another build made', () => {
  it('holds no room\'s place, says it is not resumable, and resumes only at a DM\'s word', async () => {
    const repo = new MemorySessionRepository(), dm = { role: 'dm' as const };
    const call = <T = object,>(service: PlayService, operation: string, input: Record<string, unknown>) =>
      service.call({ operation, input }, dm) as Promise<T>;
    const longMan = { campaign: home, seed: 'merrow' };
    await call(new PlayService(repo, 1), 'start_session', { sessionId: 'old', ...longMan });
    const saved = (await repo.read('old'))!;
    await repo.write({ ...saved, manifest: { ...saved.manifest, build: 'an-earlier-build' } });
    const after = new PlayService(repo, 1);
    expect(await call(after, 'list_sessions', {})).toMatchObject({ sessions: [{ id: 'old', resumable: false }] });
    await expect(call(after, 'resume_session', { sessionId: 'old' })).rejects.toThrow('Incompatible build');
    await expect(after.call({ operation: 'resume_session', input: { sessionId: 'old', acrossBuilds: true } },
      { role: 'player' })).rejects.toThrow();
    expect(await call(after, 'start_session', { sessionId: 'new', ...longMan })).toMatchObject({ session: { id: 'new' } });
    const across = new PlayService(repo, 4);
    expect(await call(across, 'resume_session', { sessionId: 'old', acrossBuilds: true }))
      .toMatchObject({ session: { id: 'old' } });
    expect((await call<{ sessions: { resumable: boolean }[] }>(across, 'list_sessions', {})).sessions
      .every(s => s.resumable)).toBe(true);
  }, 60000);
});
