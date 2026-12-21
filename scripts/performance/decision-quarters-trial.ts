import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Teleplay } from '../teleplay';

async function replay(count: number) {
const seed = 'nuvabefu';
const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/ranger/Wenna']));
const runner = new Runner(journey.session);
let said = await runner.ask('{"look":true}');
const rows = [];
while (rows.length < count && journey.session.campaign.running) {
  if ('error' in said) throw new Error(JSON.stringify(said));
  const offered = [...said.offer.primary, ...said.offer.rest], act = said.led?.[0] ?? offered[0]?.id;
  if (!act) break;
  const place = journey.session.campaign.world.one('at', 'party'), label = Teleplay.label(offered, act);
  if (rows.length >= 82 && rows.length <= 90) console.log('CLUE', rows.length + 1, JSON.stringify({
    led: said.led, primary: said.offer.primary, rest: said.offer.rest.map(r => [r.id, r.label])
  }));
  const before = journey.session.campaign.history.length;
  const start = performance.now();
  said = await runner.ask(JSON.stringify({ act }));
  const ms = Math.round(performance.now() - start);
  if ('error' in said) throw new Error(JSON.stringify({ act, label, said }));
  rows.push({ n: rows.length + 1, act, label, place, before, ms, moment: said.moment });
  while (!('error' in said) && said.moment === 'fight') said = await runner.ask('{"act":"fight:through"}');
}
return { rows, checkpoint: journey.session.checkpoint() };
}
export const shrine = () => replay(86);
if (import.meta.main) console.log('RANGER DECISIONS', JSON.stringify((await replay(129)).rows));
