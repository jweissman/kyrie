import { describe, expect, it, spyOn } from 'bun:test';
import { road, prepare, owner } from './support/field-magic';
import { AuthoredRoom } from './support/authored-room';
import { PlayService } from '../src/cli/service/play-service';
import { MemorySessionRepository } from '../src/cli/service/memory-session-repository';
import { PlaySession } from '../src/session/play-session';
import { PlayTool } from '../src/cli/play-tool';
import { Creation } from '../web/engine/creation';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { PlayShares } from '../src/cli/service/play-shares';
import { PlaySheets } from '../src/cli/service/play-sheets';
import { PlayCreation } from '../src/cli/service/play-creation';
import { EngineCreation } from '../web/engine/engine-creation';

describe('the common play service', () => {
  it('prints a live sheet with one rule per action, extra field spells and the actual resources', async () => {
    const t = await road(false, 1);
    await prepare(t, 'polymorph', 'greater_teleport');
    const store = t.campaign.creatureStore, lease = store.acquire([owner]);
    try {
      const { state } = lease.creatures[0]!;
      state.conditions.push({ id: 'spider_form', remaining: 2, clock: 'world-time' });
      state.experience = 1234;
      state.advances = { qualities: 1, spells: 0 };
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    const raw = PlaySheets.read(t.campaign), html = PlaySheets.html(raw, 37);
    expect(raw.character).toMatchObject({ experience: 1234, level: 13 });
    expect(raw.sheet.does[0]).toMatchObject({ kind: 'blow', dice: '1d6 piercing' });
    expect(html).toContain('stowed during transformation');
    expect(raw.conditions).toContainEqual(expect.objectContaining({ name: 'Spider Form', left: '2 watches left' }));
    for (const bit of ['Revision 37', '1234 XP', 'Developments · 1', '2 watches left', 'Spider (2 HD, climbing)',
      'Greater Teleport', 'Free slots', 'Initiative', 'Base', 'Check', 'Fight', 'break-inside:avoid', '@page']) {
      expect(html).toContain(bit);
    }
    expect(html.match(/<strong>Polymorph<\/strong>/g)).toHaveLength(1);
    // Their portrait in it, and nothing to be fetched: a page handed over stands alone.
    const face = { src: 'data:image/webp;base64,UklGR', part: { x: .2, y: .1, side: .5 } };
    expect(PlaySheets.html(raw, 37, face)).toContain('<img alt="');
    expect(PlaySheets.html(raw, 37, face)).not.toMatch(/(?:src|href)="?http|url\((?!data:)/);
    expect(html).not.toContain('undefined');
    expect(html).not.toContain('Infinity');
    const hostile = PlaySheets.html({ ...raw, inventory: [{ name: '<img onerror="bad">', equipped: true,
      charges: 0, slot: 'wand' }],
      traits: [{ name: 'A&B', category: 'feat', description: '<script>bad</script>' }] }, 1);
    expect(hostile).toContain('0 charges');
    expect(hostile).toContain('A&amp;B');
    expect(hostile).not.toMatch(/<img|<script/);
  });
  it('begins one life in a drawn country, asks who is played, and knows no campaign, company or old tool', async () => {
    const service = new PlayService(new MemorySessionRepository()), character = { name: 'Fen', calling: 'warrior' };
    const call = (operation: string, input: object) => service.call({ operation, input: { ...input } }, { role: 'dm' });
    const standings = await call('catalog', { category: 'standings' }) as { category: string; entries: { id: string }[] };
    expect(standings.category).toBe('standings');
    expect(standings.entries.map(s => s.id)).toContain('hero');
    const { operations, schemas } = await call('capabilities', { schemas: true }) as { operations: string[]; schemas: object };
    expect(operations.filter(o => /situation|adjudicat/.test(o))).toEqual([]);
    expect(JSON.stringify(schemas)).not.toMatch(/campaign":|"party":\{"(min|desc|type":"array)|merrow/i);
    await expect(call('catalog', { category: 'campaigns' })).rejects.toThrow('Invalid option');
    const begin = (input: object) => call('start_session', { sessionId: 'draft', world: 'merrow', ...input });
    await expect(begin({})).rejects.toThrow('Say who is played');
    await expect(begin({ character, creation: { choices: [] } })).rejects.toThrow('one of the two');
    await expect(begin({ character: { name: 'Fen' } })).rejects.toThrow('has a calling');
    await expect(begin({ character, world: { seed: 'merrow' } })).rejects.toThrow('Invalid input');
    await expect(begin({ character, chain: 'The Long Man' })).rejects.toThrow('expected salvage, carry or recover');
    for (const old of [{ campaign: 'data/campaigns/the-long-man.campaign.json' }, { party: [character] },
      { situation: { id: 'merrow_relief' } }, { seed: 'rain' }]) {
      await expect(begin({ character, ...old })).rejects.toThrow('Unrecognized key');
    }
  });
  it('resolves specialization names and rejects invalid or forbidden choices in a draft', async () => {
    const service = new PlayService(new MemorySessionRepository());
    const draft = (character: object) => service.call({ operation: 'create_character',
      input: { seed: 'rain', character } }, { role: 'dm' });
    for (const character of [{ calling: 'cleric', specialization: 'Darkness' },
      { calling: 'cleric/darkness' }, { calling: 'shadowmance' }, { specialization: 'shadowmancer' }]) {
      expect(await draft(character)).toMatchObject({ character: { calling: 'cleric', specialization: 'shadowmancer' } });
    }
    expect(await draft({})).toMatchObject({ character: { calling: 'warrior' } });
    await expect(draft({ calling: 'warrior', specialization: 'darkness' })).rejects.toThrow('Unknown specialization');
    await expect(draft({ calling: 'mage', specialization: 'missing' })).rejects.toThrow('Unknown specialization');
    await expect(draft({ calling: 'mage', specialization: 'illu' })).rejects.toThrow('Ambiguous specialization');
    await expect(draft({ ancestry: 'elf', calling: 'mage', specialization: 'necromancer' })).rejects.toThrow('may not take');
    await expect(draft({ ancestry: 'elf', calling: 'cleric/darkness' })).rejects.toThrow('cannot be cleric');
    await expect(draft({ calling: 'cleric/darkness', specialization: 'life' })).rejects.toThrow('Choose one');
    const entries = await service.call({ operation: 'catalog', input: { category: 'specializations', calling: 'cleric' } },
      { role: 'dm' }) as { entries: { id: string; calling: string }[] };
    expect(entries.entries).toContainEqual(expect.objectContaining({ id: 'shadowmancer', calling: 'cleric' }));
    expect(entries.entries.every(e => e.calling === 'cleric')).toBe(true);
    expect(JSON.stringify(entries).length).toBeLessThan(60000);
    await expect(service.call({ operation: 'catalog', input: { category: 'callings', calling: 'cleric' } },
      { role: 'dm' })).rejects.toThrow('filter requires');
    const ordinary = PlayTool.parse(['--world', 'rain', '--as', 'human/cleric/Wren']);
    const special = PlayTool.parse(['--world', 'rain', '--as', 'human/cleric/Wren', '--specialization', 'shadowmancer']);
    expect(special.specialization).toBe('shadowmancer');
    expect(PlayTool.ask(special)).not.toEqual(PlayTool.ask(ordinary));
    await expect(PlayTool.start(PlayTool.parse(['--world', 'rain', '--as', 'human/warrior/Wren',
      '--specialization', 'darkness']))).rejects.toThrow('Unknown specialization');
    await expect(PlayTool.start(PlayTool.parse(['--world', 'rain', '--as', 'elf/mage/Wren',
      '--specialization', 'necromancer']))).rejects.toThrow('may not take');
  }, 10000);
});

describe('a company made over the play service', () => {
  it('resolves a specialization into the scripted character', async () => {
    const options = PlayTool.parse(['data/campaigns/the-long-man.campaign.json', '--as', 'human/cleric/Fen',
      '--specialization', 'darkness']);
    const { journey } = await PlayTool.start(options), campaign = journey.session.campaign;
    expect(campaign.creatureStore.get(campaign.partyIds[0]!).traits).toContain('shadowmancer');
    expect(campaign.partyIds).toHaveLength(3);
  }, 10000);
  it('gives an authored company its chosen specializations and keeps their mechanics on reload', async () => {
    const repo = new MemorySessionRepository(), service = new PlayService(repo);
    const started = await AuthoredRoom.open(service, 'company', { campaign: 'data/campaigns/the-long-man.campaign.json',
      seed: 'rain', party: [{ name: 'Fen', raceId: 'human', classId: 'cleric', traits: ['shadowmancer'] },
        { name: 'Bran', raceId: 'human', classId: 'mage', traits: ['evoker'] },
        { name: 'Dori', raceId: 'human', classId: 'ranger' }] });
    expect(started).toMatchObject({ manifest: { company: [
      { name: 'Fen', calling: 'cleric', specialization: 'shadowmancer' },
      { name: 'Bran', calling: 'mage', specialization: 'evoker' }, { name: 'Dori' }] } });
    const session = PlaySession.resume((await repo.read('company'))!.checkpoint);
    const [fen, bran] = session.campaign.partyIds.map(id => session.campaign.creatureStore.get(id));
    expect(fen!.traits).toContain('shadowmancer');
    expect(bran!.traits).toContain('evoker');
    const darkness = Creation.catalog().callings.find(c => c.id === 'cleric')!.specializations
      .find(s => s.id === 'shadowmancer')!;
    const cantrips = darkness.spells!.filter(s => s.level === 0 && !s.own).map(s => s.id);
    expect(cantrips.length).toBeGreaterThan(0);
    expect(fen!.base.abilities).toEqual(expect.arrayContaining(cantrips));
    const sheet = await service.call({ operation: 'character_sheet', input: { sessionId: 'company', memberId: fen!.id } },
      { role: 'player' });
    expect(sheet).toMatchObject({ character: { name: 'Fen' },
      sheet: CharacterSheets.of(session.campaign, fen!, {}).sheet });
    const raw = PlaySheets.read(session.campaign, fen!.id);
    const html = PlaySheets.html({ ...raw, character: { ...raw.character, name: '<script>bad</script>' } }, 0);
    expect(html).toContain('&lt;script&gt;bad&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    await expect(service.call({ operation: 'character_sheet', input: { sessionId: 'company', memberId: 'not-party' } },
      { role: 'player' })).rejects.toThrow('No such company member');
    await expect(service.call({ operation: 'share_sheet', input: { sessionId: 'company', memberId: fen!.id } },
      { role: 'dm' })).rejects.toThrow('not configured');
    service.extras.shares = new PlayShares('https://table.example');
    const pictures = await service.call({ operation: 'visible_images', input: { sessionId: 'company' } },
      { role: 'player' });
    expect(pictures).toMatchObject({ images: [{ kind: 'scene' }] });
    const scene = await service.call({ operation: 'share_image', input: { sessionId: 'company', kind: 'scene' } },
      { role: 'dm' }) as { url: string };
    const scenePage = service.extras.shares.read(new URL(scene.url).pathname.split('/').at(-1)!);
    expect(scenePage).toContain('data:image/webp;base64,UklGR');
    await expect(service.call({ operation: 'share_image',
      input: { sessionId: 'company', kind: 'person', subjectId: 'longman__nell' } },
    { role: 'dm' })).rejects.toThrow('No image in the current player scene');
    await expect(service.call({ operation: 'share_image', input: { sessionId: 'company', kind: 'scene' } },
      { role: 'player' })).rejects.toThrow('DM authority required');
    for (const [revision, actionId] of [[0, 'go(longman__south_road,longman__green)'],
      [1, 'go(longman__reeve_door,longman__reeve_room)']] as const) {
      await service.call({ operation: 'command', input: { sessionId: 'company', expectedRevision: revision,
        requestId: `move-${revision}`, actionId } }, { role: 'dm' });
    }
    expect(await service.call({ operation: 'visible_images', input: { sessionId: 'company' } },
      { role: 'player' })).toMatchObject({ images: [{ kind: 'person', subjectId: 'longman__nell' }] });
    const person = await service.call({ operation: 'share_image',
      input: { sessionId: 'company', kind: 'person', subjectId: 'longman__nell' } }, { role: 'dm' }) as { url: string };
    const personPage = service.extras.shares.read(new URL(person.url).pathname.split('/').at(-1)!);
    expect(personPage).toContain('Gammer Coller');
    expect(personPage).toContain('data:image/webp;base64,UklGR');
    expect(await new PlayService(repo).call({ operation: 'resume_session', input: { sessionId: 'company' } },
      { role: 'dm' })).toMatchObject({ manifest: { company: [{ specialization: 'shadowmancer' },
        { specialization: 'evoker' }, {}] } });
  }, 30000);
});

describe('what the play service gives out and asks', () => {
  it('limits share snapshots, expires them and revokes a room\'s links', () => {
    let now = 1000;
    const shares = new PlayShares('https://table.example', () => now);
    const first = shares.create('one', 'first'), second = shares.create('two', 'second');
    const id = (url: string) => new URL(url).pathname.split('/').at(-1)!;
    expect(shares.read(id(first.url))).toBe('first');
    shares.revoke('one');
    expect(shares.read(id(first.url))).toBeUndefined();
    expect(shares.read(id(second.url))).toBe('second');
    now += 60 * 60 * 1000;
    expect(shares.read(id(second.url))).toBeUndefined();
    const large = 'x'.repeat(8_000_001);
    shares.create('one', large);
    expect(() => shares.create('two', large)).toThrow('Share limit');
    shares.revoke('one');
    expect(shares.create('two', large).url).toStartWith('https://table.example/share/');
    expect(() => new PlayShares('http://other.example')).toThrow('HTTPS origin');
  });
  it('replays offered creation choices on the same engine and refuses closed choices', async () => {
    const setting = await new Creation().setting('data/campaigns/the-long-man.campaign.json');
    const direct = new EngineCreation(), remote = new EngineCreation();
    const at = { campaign: 'data/campaigns/the-long-man.campaign.json', seed: 'rain' };
    direct.begun(setting, at);
    remote.begun(setting, at);
    const choices = [{ step: 'to', value: 'you' }, { step: 'you', value: 'human' },
      { step: 'to', value: 'calling' }, { step: 'calling', value: 'cleric' },
      { step: 'specialty', value: 'shadowmancer' }, { step: 'to', value: 'name' },
      { step: 'name', value: 'Fen' }] as const;
    for (const c of choices) { direct.choose(c.step, c.value); }
    PlayCreation.replay(remote, [...choices]);
    expect(remote.starting()).toEqual(direct.starting());
    expect(remote.starting().party[0]).toMatchObject({ name: 'Fen', classId: 'cleric', traits: ['shadowmancer'] });
    expect(() => PlayCreation.replay(remote, [{ step: 'calling', value: 'mage' }])).toThrow('not calling');
    expect(() => PlayCreation.replay(remote, [{ step: 'to', value: 'missing' }])).toThrow('not offered');
    const named = { ...setting, names: { elf: { they: ['Linn'] } } };
    const another = new EngineCreation(), reference = new EngineCreation();
    another.begun(named, at);
    reference.begun(named, at);
    PlayCreation.replay(another, [{ step: 'to', value: 'name' }]);
    reference.choose('to', 'name');
    const drawn = reference.state().steps.find(s => s.id === 'name')!.cards[0]!.id;
    PlayCreation.replay(another, [{ step: 'drawn', value: drawn }]);
    reference.choose('drawn', drawn);
    expect(another.state().at).toBe(reference.state().at);
    expect(another.starting()).toEqual(reference.starting());
    PlayCreation.replay(remote, [{ step: 'to', value: 'learn' }]);
    const spell = remote.state().steps.find(s => s.id === 'learn')!.cards.find(c => c.id !== 'kept' && !c.shut)!;
    PlayCreation.replay(remote, [{ step: 'learn', value: spell.id }]);
    expect(() => PlayCreation.replay(remote, [{ step: 'to', value: 'instead' }])).toThrow('not offered');
  });
});
it('replays a chosen weapon and swapped qualities, refusing unavailable details', async () => {
  const setting = await new Creation().setting('data/campaigns/the-long-man.campaign.json');
  setting.party[0]!.rolled = { strength: 15, dexterity: 11, constitution: 12,
    intelligence: 10, wisdom: 9, charisma: 8 };
  const at = { campaign: 'data/campaigns/the-long-man.campaign.json', seed: 'rain' };
  const direct = new EngineCreation(), remote = new EngineCreation();
  direct.begun(setting, at);
  remote.begun(setting, at);
  const weapon = remote.details().weapons.find(w => w.id !== remote.details().weapon)!;
  const choices = [{ step: 'weapon', value: weapon.id }, { step: 'place', value: 'strength:wisdom' }] as const;
  for (const choice of choices) { direct.choose(choice.step, choice.value); }
  PlayCreation.replay(remote, [...choices]);
  expect(remote.starting()).toEqual(direct.starting());
  expect(remote.starting().party[0]).toMatchObject({ weapon: weapon.id, rolled: { strength: 9, wisdom: 15 } });
  expect(() => PlayCreation.replay(remote, [{ step: 'weapon', value: 'not-a-weapon' }])).toThrow('not offered');
  for (const value of ['strength:missing', 'strength:strength', 'strength:wisdom:charisma']) {
    expect(() => PlayCreation.replay(remote, [{ step: 'place', value }])).toThrow('two different rolled qualities');
  }
  const withoutRolls = new EngineCreation(), noRolls = structuredClone(setting);
  delete noRolls.party[0]!.rolled;
  withoutRolls.begun(noRolls, at);
  expect(() => PlayCreation.replay(withoutRolls, [{ step: 'place', value: 'strength:wisdom' }]))
    .toThrow('two different rolled qualities');
  const make = spyOn(PlayCreation, 'make').mockImplementation(async (_seed, _country, given) => {
    const engine = new EngineCreation();
    engine.begun(setting, at);
    PlayCreation.replay(engine, given);
    return engine;
  });
  try {
    const preview = await PlayCreation.preview({ seed: 'rain', choices: [...choices] });
    expect(preview.details).toMatchObject({ weapon: weapon.id, qualities: { strength: 9, wisdom: 15 } });
    expect(preview.start).toEqual({ world: 'rain', creation: { choices: [...choices] } });
  } finally { make.mockRestore(); }
});
