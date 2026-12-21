import { readFileSync } from 'node:fs';
import { RunnerOffer } from '../src/cli/runner-offer';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { ScreenModel } from '../src/ui/screen-model';

const lines = readFileSync(new URL('./fixtures/cold/rl1-lines.txt', import.meta.url), 'utf8').split('\n').filter(Boolean);
const rlRows = (s: Said) => [...s.offer.primary, ...s.offer.rest];
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Hawise']));
    const r = new Runner(journey.session);
    const at = new Map<number, Said>();
    for (const [n, line] of lines.entries()) {
      const s = await r.ask(line);
      if (!('error' in s)) {
        if (n<130 || [234,245,250].includes(n)) console.log('PLAY', n+1, s.moment, s.scene.lines.join(' ').slice(0,115), s.offer.primary.map(o=>o.label).join('/').slice(0,100));
      } else if(n<130 || [234,245,250].includes(n)) console.log('ERR',n+1,s.error.slice(0,140));
    }
