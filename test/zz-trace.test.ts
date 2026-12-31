import { it } from 'bun:test';
import { TwoExpeditions } from './support/two-expeditions';
it('trace', async () => {
  const w = await TwoExpeditions.start({ follow: true, census: true });
  const seen = new Set<string>();
  const look = (at: string) => { for (const r of w.world.related('knows', 'party').map(x => x.args[1]!)) {
    if (/__way_\w+_known$|hearsay__/.test(r) && !seen.has(r)) { seen.add(r); console.log('KNOWN', at, r); } } };
  await w.first(); look('first'); await w.back('main'); look('back');
  await w.to('green'); look('green'); await w.to('shrine'); look('shrine');
  await w.maybe('^Take a pallet|^Rest six hours|^Work for .* keep'); look('rest'); await w.maybe('^Wait until first light'); look('wait');
  for (let i = 0; i < 4 && await w.maybe('^(Take|Have \\w+ take) (?!a pallet|your leave|up )'); i++) { look('take'); }
  await w.to('green'); look('green2'); await w.to('wood_edge'); look('edge'); await w.to('wood_ride'); look('ride');
  for (const e of w.campaign.history) { if (/tolleth/i.test(JSON.stringify(e))) { console.log('EVENT', e.action, JSON.stringify(e).match(/.{0,160}tolleth.{0,200}/i)?.[0]); } }
}, 600000);
