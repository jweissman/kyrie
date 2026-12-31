import { createHash } from 'node:crypto';

export interface StoredFile { name: string; id: string; bytes: number }
export interface FileKeys { id: string; key: string; bucket: string }
interface Session { apiUrl: string; downloadUrl: string; token: string; account: string; bucketId: string; till: number;
  open: boolean }
type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

// A bucket of Backblaze's, by its own protocol and not by S3's: there a file deleted is only hidden, and goes
// on taking room; here every version is counted, and deleted for good. Its keys are in no message and no address: a
// link into a private bucket holds a pass to one file alone, for as long as it was made for (OR-14003).
export class FileStore {
  private static readonly gate = 'https://api.backblazeb2.com/b2api/v3/b2_authorize_account';
  private held?: Promise<Session>;
  constructor(private readonly keys: FileKeys, private readonly fetch: Fetch = globalThis.fetch.bind(globalThis)) {}

  async put(name: string, body: string | Uint8Array<ArrayBuffer>, type: string): Promise<void> {
    const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body;
    // An address to send to is one server's of theirs, which may be busy: another is asked for, twice at the most.
    for (let left = 2; ; left--) {
      const { bucketId } = await this.session();
      const to = await this.ask<{ uploadUrl: string; authorizationToken: string }>('b2_get_upload_url', { bucketId });
      const sent = await this.fetch(to.uploadUrl, { method: 'POST', body: bytes, signal: AbortSignal.timeout(30_000),
        headers: { Authorization: to.authorizationToken, 'X-Bz-File-Name': encodeURIComponent(name).replaceAll('%2F', '/'),
          'Content-Type': type, 'X-Bz-Content-Sha1': createHash('sha1').update(bytes).digest('hex') } });
      if (sent.ok) { await sent.body?.cancel(); return; }
      if (!left || (sent.status < 500 && ![401, 408, 429].includes(sent.status))) { throw await FileStore.failed('upload', sent); }
    }
  }
  // An address that opens one file, and stops at its time: a week at the longest, which is the store's own limit. In a
  // public bucket a file opens to whoever has its name, until it is removed: its name must be one nobody can guess.
  async link(name: string, seconds: number): Promise<string> {
    const { bucketId, downloadUrl, open } = await this.session();
    const plain = `${downloadUrl}/file/${this.keys.bucket}/${name.split('/').map(encodeURIComponent).join('/')}`;
    if (open) { return plain; }
    const { authorizationToken } = await this.ask<{ authorizationToken: string }>('b2_get_download_authorization',
      { bucketId, fileNamePrefix: name, validDurationInSeconds: Math.min(604_800, Math.max(1, Math.floor(seconds))) });
    return `${plain}?Authorization=${encodeURIComponent(authorizationToken)}`;
  }
  async list(prefix = ''): Promise<StoredFile[]> {
    const { bucketId } = await this.session();
    let out: StoredFile[] = [];
    for (let from: { startFileName?: string; startFileId?: string } | undefined = {}; from;) {
      const page: { files: { fileName: string; fileId: string; contentLength: number }[]; nextFileName?: string | null;
        nextFileId?: string | null } = await this.ask('b2_list_file_versions',
        { bucketId, prefix, maxFileCount: 1000, ...from });
      out = out.concat(page.files.map(f => ({ name: f.fileName, id: f.fileId, bytes: f.contentLength })));
      from = page.nextFileName ? { startFileName: page.nextFileName, startFileId: page.nextFileId ?? undefined }
        : undefined;
    }
    return out;
  }
  async remove(file: StoredFile): Promise<void> {
    await this.ask('b2_delete_file_version', { fileName: file.name, fileId: file.id });
  }

  private async ask<T>(what: string, body: object, again = true): Promise<T> {
    const at = await this.session();
    const said = await this.fetch(`${at.apiUrl}/b2api/v3/${what}`, { method: 'POST', body: JSON.stringify(body),
      headers: { Authorization: at.token }, signal: AbortSignal.timeout(20_000) });
    if (said.ok) { return await said.json() as T; }
    if (said.status === 401 && again) { this.held = undefined; return this.ask(what, body, false); }
    throw await FileStore.failed(what, said);
  }
  private async session(): Promise<Session> {
    if (this.held && (await this.held).till <= Date.now()) { this.held = undefined; }
    const held = this.held ??= this.opened();
    return held.catch((e: unknown) => { this.held = undefined; throw e; });
  }
  private async opened(): Promise<Session> {
    const { id, key, bucket } = this.keys;
    const said = await this.fetch(FileStore.gate, { signal: AbortSignal.timeout(20_000),
      headers: { Authorization: `Basic ${Buffer.from(`${id}:${key}`).toString('base64')}` } });
    if (!said.ok) { throw await FileStore.failed('its keys', said); }
    const { accountId: account, authorizationToken: token, apiInfo } = await said.json() as { accountId: string;
      authorizationToken: string; apiInfo: { storageApi: { apiUrl: string; downloadUrl: string } } };
    const { apiUrl, downloadUrl } = apiInfo.storageApi;
    const found = await this.fetch(`${apiUrl}/b2api/v3/b2_list_buckets`, { method: 'POST', headers: { Authorization: token },
      body: JSON.stringify({ accountId: account, bucketName: bucket }), signal: AbortSignal.timeout(20_000) });
    if (!found.ok) { throw await FileStore.failed('its bucket', found); }
    const [one] = (await found.json() as { buckets: { bucketId: string; bucketType: string }[] }).buckets;
    if (!one) { throw new Error(`The file store has no bucket ${bucket}`); }
    return { open: one.bucketType === 'allPublic', apiUrl, downloadUrl, token, account, bucketId: one.bucketId, till: Date.now() + 20 * 60 * 60 * 1000 };
  }
  // Their reason, which names no key.
  private static async failed(what: string, said: Response): Promise<Error> {
    const { code } = await said.json().catch(() => ({})) as { code?: string };
    return new Error(`The file store refused ${what}: ${[said.status, code].filter(Boolean).join(' ')}`);
  }
}
