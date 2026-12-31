import { describe, expect, it } from 'bun:test';
import { FileStore, type StoredFile } from '../../src/cli/service/file-store';
import { PlayFiles } from '../../src/cli/service/play-files';

// A store of files held in memory, as PlayFiles sees one.
const shelf = () => {
  const files = new Map<string, number>();
  return { files, put: async (name: string, body: string | Uint8Array) => { files.set(name, body.length); },
    link: async (name: string) => `https://files.example/${name}`,
    list: async (prefix = '') => [...files].filter(([n]) => n.startsWith(prefix)).map(([name, bytes]) => ({ name, id: name, bytes })),
    remove: async (f: StoredFile) => { files.delete(f.name); } };
};
const hour = 60 * 60 * 1000;

describe('files handed over by a link (OR-14003)', () => {
  it('gives the same page the same link, and takes a room\'s back with the room', async () => {
    const at = shelf(), files = new PlayFiles(at, () => 1e12);
    const one = await files.create('one', 'a sheet');
    expect((await files.create('one', 'a sheet')).url).toBe(one.url);
    const two = await files.create('two', 'a sheet');
    expect(two.url).not.toBe(one.url);
    expect(one.url).not.toContain('one');
    // A server begun again holds nothing in memory, and takes back what the last one gave.
    await new PlayFiles(at, () => 1e12).revoke('one');
    expect([...at.files.keys()].map(n => `https://files.example/${n}`)).toEqual([two.url]);
  });
  it('removes what is past its week, then the oldest while the store is too full, and only its own', async () => {
    let now = 1e12;
    const at = shelf(), files = new PlayFiles(at, () => now, undefined, { most: 100, least: 60 });
    at.files.set('somebody/elses.txt', 30);
    await files.create('one', 'x'.repeat(20));
    now += (PlayFiles.week + 1) * 1000;
    expect(await files.sweep()).toEqual({ files: 1, bytes: 30, links: 0, removed: 1 });
    const urls: string[] = [];
    for (const c of 'abcd') { now += hour / 2; urls.push((await files.create('one', c.repeat(20))).url); }
    expect(await files.sweep()).toEqual({ files: 2, bytes: 50, links: 1, removed: 3 });
    expect([...at.files.keys()].map(n => `https://files.example/${n}`)).toEqual(['https://files.example/somebody/elses.txt', urls[3]!]);
  });
  it('refuses a room more than an hour\'s worth of links', async () => {
    const files = new PlayFiles(shelf(), () => 1e12);
    for (let i = 0; i < PlayFiles.hourly; i++) { await files.create('one', String(i)); }
    await expect(files.create('one', 'more')).rejects.toThrow('Share limit');
    expect((await files.create('two', 'more')).url).toBeString();
  });
  it('says neither the key nor its id, in a refusal or a link', async () => {
    const answers: Record<string, unknown> = { b2_authorize_account: { accountId: 'a', authorizationToken: 'session',
      apiInfo: { storageApi: { apiUrl: 'https://api.example', downloadUrl: 'https://down.example' } } },
    b2_list_buckets: { buckets: [{ bucketId: 'b', bucketType: 'allPrivate' }] },
    b2_get_download_authorization: { authorizationToken: 'pass' } };
    const keys = { id: 'the-key-id', key: 'the-secret', bucket: 'table' };
    const store = new FileStore(keys, async url => {
      const said = answers[url.split('/').at(-1)!];
      return said ? Response.json(said) : Response.json({ code: 'bad_auth', message: 'the-secret' }, { status: 403 });
    });
    expect(await store.link('shares/a b.html', 60)).toBe('https://down.example/file/table/shares/a%20b.html?Authorization=pass');
    const refused = await store.list().catch((e: unknown) => String(e));
    expect(refused).toBe('Error: The file store refused b2_list_file_versions: 403 bad_auth');
  });
});
