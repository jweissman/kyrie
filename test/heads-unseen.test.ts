import { describe, expect, it } from 'bun:test';
import { Earned } from 'kyr-lang';
import type { Campaign } from '../src/campaign/campaign';
import { HeadDrafts } from '../src/campaign/head-drafts';
import { HeadsText } from '../src/campaign/heads-text';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { AssetCatalog } from '../src/cli/asset-catalog';
import { PlayTool } from '../src/cli/play-tool';
import { Itineraries } from '../src/presentation/itinerary';
import { Narrator } from '../src/presentation/narrator';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenViews } from '../src/presentation/screen-views';
import { RegionIds } from '../src/region-ids';
import { AdventureHeads } from '../src/world/adventure-heads';
import { Countries } from '../src/world/countries';
import type { Region } from '../src/world/region-writer';
import { ScreenModel } from '../src/ui/screen-model';

// Every adventure's head is in the reference world from its start (AdventureHeads, OR-9541; that each is there:
// test/aims-across-the-hex), and declares; nothing of one is told, offered, listed or led to because it stands there.
// Read of the page and of everything a client may ask of it (the map's journeys, what is known, the acts), as the life
// begins and with the company stood at each of the ways in, before its adventure is come to: it is the page of the
// same world without heads, and holds no head's name. The world is begun once, without them, and they are joined to a
// copy of it as a start joins them.
const begun = async () => {
  AdventureHeads.drawing = false;
  const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
  AdventureHeads.drawing = true;
  const without = journey.session.campaign.copy(), given = without.copy(), base = NodeBundleSource.shared;
  const provinces = Countries.provinces.map(c => ({ country: c.id })), files: Record<string, string> = {};
  const heads = await AdventureHeads.drawn(base, { provinces } as unknown as Region, files);
  await given.install(HeadDrafts.request(heads), new OverlayBundleSource(base, files), false);
  return [without, given].map(mapped) as [Campaign, Campaign];
};
const page = (c: Campaign): string => {
  const screen = ScreenModel.build(c);
  return JSON.stringify({ screen, known: PlayerView.observe(c), leaf: Narrator.leaf(c, screen),
    map: Itineraries.charted(c, screen), drawn: ScreenViews.drawn(c, screen) });
};
// With the map carried, which leads farther than a page without one.
const mapped = (c: Campaign): Campaign => { Earned.grant(c); c.refreshProjection(); return c; };
const stood = (c: Campaign, place: string): Campaign => {
  const at = c.world.one('at', c.playerActor!)!, call = (to: string) => ({ kind: 'call' as const, name: 'at',
    args: [c.playerActor!, to] });
  c.commitWorld(c.world.apply([{ kind: 'retract', call: call(at) }, { kind: 'assert', call: call(place) }]));
  c.refreshProjection();
  return c;
};
describe('the heads of the reference world\'s adventures', () => {
  it('are nowhere on the page, nor at any way in', async () => {
    const [without, given] = await begun();
    expect(given.installations.filter(m => m.head).length).toBe(Countries.provinces.length);
    expect(page(given)).toBe(page(without));
    const names = new RegExp(`\\bp(${Countries.provinces.map(c => c.id).join('|')})__\\w+`);
    const seen = Countries.provinces.flatMap(c => {
      const m = names.exec(JSON.stringify(ScreenModel.build(stood(given, `region__${RegionIds.room(c.id)}`))));
      return m ? [`${c.id}: ${m[0]}`] : [];
    });
    expect(seen).toEqual([]);
  }, 60000);
  // A head made ahead is left out of a world that has one of its kinds of thing as something else (HeadDrafts.of), so
  // no kind of theirs may have the name of one the country, its stories or another adventure declares. (An origin's,
  // which joins the world after them, is its installation's own where they have it: ModuleNamespace.renamed.)
  it('declare no kind of thing by a name of the country\'s or of another\'s', async () => {
    const heads = HeadsText.read(HeadDrafts.built!.read()!), of = new Map(Object.entries(heads).flatMap(([id, p]) =>
      Object.keys(p.catalog?.items ?? {}).map(k => [k, id] as const)));
    expect(of.size).toBeGreaterThan(0);
    const dirs = new Map(Countries.provinces.map(c => [`data/adventures/${c.bundle!.split('/')[0]}`, c.id]));
    const word = new RegExp(`\\b(${[...of.keys()].join('|')})\\b`, 'g');
    const elsewhere = Object.entries(await AssetCatalog.files(NodeBundleSource.root)).flatMap(([file, text]) => {
      const mine = RegionIds.install(dirs.get(file.split('/').slice(0, 3).join('/')) ?? '');
      return file.startsWith('data/origins/') ? [] : [...new Set(text.match(word))].filter(k => of.get(k) !== mine).map(k => `${k}: ${file}`);
    });
    expect(elsewhere).toEqual([]);
  });
});
