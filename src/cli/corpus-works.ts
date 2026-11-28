// The corpus's works for `kyrie stats`: each adventure's folder (data/adventures/<id>, or data/goings-on/<id>) with the
// campaign that plays it, its own Kyr, and its counts from the compiled module (CorpusCounts), kept in a cache by the
// text of its files (node_modules/.cache/kyrie-stats), so that only a work that changed is compiled again. Compiled,
// never played: no world is started. The inert acts and topics are the census's last record
// (test/small/inert-acts.baseline.json, which that spec holds equal to the census), read, not run again.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { Campaign } from '../campaign/campaign';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { CorpusCounts, type Counts } from './corpus-counts';

export interface Work {
  id: string; title: string; folder: string; campaign: string; modules: string[];
  kyr: { files: number; lines: number }; counts: Counts | null; inert: { acts: number; topics: number } | null;
}
interface CampaignFile { name?: string; modules?: { id: string; bundle?: string }[] }
export class CorpusWorks {
  static readonly root = join(import.meta.dir, '../..');
  static readonly cache = join(this.root, 'node_modules/.cache/kyrie-stats/works');
  static readonly inert = 'test/small/inert-acts.baseline.json';
  static readonly version = 1;
  // Each folder a campaign plays, with the campaign that plays it (the one named for it where two play one folder).
  static folders(): Map<string, { campaign: string; file: CampaignFile }> {
    const out = new Map<string, { campaign: string; file: CampaignFile }>(), dir = join(this.root, 'data/campaigns');
    for (const name of readdirSync(dir).filter(n => n.endsWith('.campaign.json')).sort()) {
      const file = JSON.parse(readFileSync(join(dir, name), 'utf8')) as CampaignFile;
      const bundle = file.modules?.find(m => m.bundle)?.bundle;
      if (!bundle) { continue; }
      const folder = relative(this.root, join(dir, bundle)).split('/').slice(0, 3).join('/');
      const campaign = name.replace('.campaign.json', ''), was = out.get(folder);
      if (!was || campaign.endsWith(folder.split('/')[2]!)) { out.set(folder, { campaign, file }); }
    }
    return out;
  }
  static async all(say: (line: string) => void): Promise<Work[]> {
    const works: Work[] = [];
    for (const [folder, { campaign, file }] of this.folders()) {
      works.push(await this.work(folder, campaign, file, say));
    }
    return works;
  }
  static async work(folder: string, campaign: string, file: CampaignFile, say: (line: string) => void): Promise<Work> {
    const modules = (file.modules ?? []).map(m => m.id), texts = this.files(join(this.root, folder));
    const kyr = texts.filter(f => f.endsWith('.kyr'));
    return { id: folder.split('/')[2]!, title: file.name ?? campaign, folder, campaign, modules,
      kyr: { files: kyr.length, lines: kyr.reduce((n, f) => n + readFileSync(f, 'utf8').split('\n').length, 0) },
      counts: await this.counted(campaign, modules, texts, say), inert: this.inertOf(campaign) };
  }
  // The counts, from the cache while the work's files are as they were, else compiled and kept.
  static async counted(campaign: string, modules: string[], texts: string[], say: (line: string) => void):
    Promise<Counts | null> {
    const path = join(this.root, 'data/campaigns', `${campaign}.campaign.json`);
    const key = Bun.hash([this.version, readFileSync(path, 'utf8'), ...texts.map(f => `${f}\n${readFileSync(f, 'utf8')}`)]
      .join('\n')).toString(36), kept = join(this.cache, `${campaign}.json`);
    try {
      const was = JSON.parse(readFileSync(kept, 'utf8')) as { key: string; counts: Counts };
      if (was.key === key) { return was.counts; }
    } catch { /* Not kept yet. */ }
    say(`compiling ${campaign}…`);
    try {
      const c = await Campaign.load(path, 'campaign', NodeBundleSource.shared), counts = CorpusCounts.of(c.module, modules);
      mkdirSync(dirname(kept), { recursive: true });
      writeFileSync(kept, JSON.stringify({ key, counts }));
      return counts;
    } catch (e) {
      say(`${campaign} did not compile: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`);
      return null;
    }
  }
  static inertOf(campaign: string): { acts: number; topics: number } | null {
    try {
      const works = (JSON.parse(readFileSync(join(this.root, this.inert), 'utf8')) as { works: Record<string,
        string[]> }).works;
      const of = works[campaign] ?? [];
      return { acts: of.filter(x => x.startsWith('act ')).length, topics: of.filter(x => x.startsWith('topic ')).length };
    } catch { return null; }
  }
  // The work's own files whose text it is: its Kyr and its JSON, under its folder.
  static files(dir: string): string[] {
    if (!existsSync(dir)) { return []; }
    return readdirSync(dir).sort().flatMap(n => {
      const at = join(dir, n);
      return statSync(at).isDirectory() ? this.files(at) : /\.(kyr|json)$/.test(n) ? [at] : [];
    });
  }
}
