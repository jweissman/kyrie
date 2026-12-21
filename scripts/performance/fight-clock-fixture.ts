import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MonoBrowser } from '../../test/support/mono-browser';
import { FightSave } from '../../test/support/fight-save';
import { SheetFight } from '../contact-sheet-fight';
import { SiteBuild } from '../../src/cli/site-build';
import { FightPress } from './fight-press';

const site = await mkdtemp(join(tmpdir(), 'clock-')), browser = await MonoBrowser.launch();
await SiteBuild.site(site, {});
try {
  for (const width of [1280]) {
    for (const foes of [1]) {
      const cdp = await browser.newBrowserCDPSession(), events=[];
      cdp.on('Tracing.dataCollected', d=>events.push(...d.value));
      await cdp.send('Tracing.start',{categories:'toplevel,devtools.timeline,blink.user_timing,v8,disabled-by-default-v8.compile',transferMode:'ReportEvents'});
      const save = await FightSave.text(2, foes);
      const { page, driver, errors } = await MonoBrowser.page(browser, {width, height: width === 390 ? 844 : 800},
        { site, query: '', pointer: width === 390 });
      page.on('console', msg => { if (msg.text().startsWith('TIMER TABLE')) { console.log(msg.text()); } });
      await page.addInitScript(() => {
        const trace = window.__fightTrace = [];
        let fightId;
        const sent = new WeakSet(), old = Worker.prototype.postMessage;
        Worker.prototype.postMessage = function(message, ...args) {
          if (!sent.has(this)) {
            sent.add(this);
            this.addEventListener('message', e => {
              const m = e.data;
              if (m.kind==="reply" && m.id===fightId) performance.mark("r5-first-fight-answered");
              trace.push([Math.round(performance.now()), m.kind, m.id, m.frame?.combat?.turn,
                Array.isArray(m.at) ? m.at.map(t => Math.round(t-performance.timeOrigin)) : m.b]);
            });
          }
          if (message.request?.kind==="fight" && !fightId) { fightId=message.id; performance.mark("r5-first-fight-sent"); }
          trace.push([Math.round(performance.now()), 'send', message.request?.kind, message.id]);
          return old.call(this,message,...args);
        };
        document.addEventListener('click', e => {
          const action = e.target.closest?.('[data-action]')?.dataset.action;
          if (['attack','whom'].includes(action)) { trace.push([Math.round(performance.now()),'click',action]); }
        },true);
        new PerformanceObserver(l => trace.push(...l.getEntries().map(e => [Math.round(e.startTime),'long',Math.round(e.duration)]))).observe({ type: 'longtask' });
      });
      await page.reload();
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate('window.kyrieMono.resume(' + JSON.stringify(save) + ')');
      await page.waitForSelector('[data-mode="explore"]', {timeout: 120000});
      await driver.settle();
      if ((await driver.offered()).some(SheetFight.candle)) { await driver.pick(SheetFight.candle,'candle'); }
      if (!await page.waitForSelector('.fight', {timeout: 3000}).catch(() => undefined)) {
        await driver.pick(c => /:Attack$/.test(c.id) && !c.id.startsWith('exit:'), 'attack');
      }
      await page.waitForSelector('.fight [data-action="attack"]');
      const first = await FightPress.press(page);
      const end = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
      await cdp.send('Tracing.end'); await end;
      const sent = events.find(e=>e.name==='r5-first-fight-sent');
      const answered = events.find(e=>e.name==='r5-first-fight-answered');
      if (!sent || !answered) throw new Error('No fight request trace');
      const threads = new Map(events.filter(e=>e.name==='thread_name').map(e=>[e.pid+'-'+e.tid,e.args.name]));
      const rows=events.filter(e=>e.dur>10000 && e.ts<=answered.ts && e.ts+e.dur>=sent.ts);
      for(const thread of new Set(rows.map(e=>e.pid+'-'+e.tid))) {
        const slice=rows.filter(e=>e.pid+'-'+e.tid===thread).sort((a,b)=>b.dur-a.dur).slice(0,12)
          .map(e=>[e.name,Math.round((e.ts-sent.ts)/1000), Math.round(e.dur/1000), JSON.stringify(e.args).slice(0,250)]);
        console.log('THREAD',threads.get(thread),JSON.stringify(slice));
      }
      console.log('TRACED FIGHT', (answered.ts-sent.ts)/1000, first);
      const presses = first ? [first] : [];
      console.log('FIGHT SHAPE', width, foes, JSON.stringify(presses), errors);
      if (!presses.length || errors.length) { throw new Error('No usable reading'); }
      const trace = await page.evaluate(() => {
        const events = window.__fightTrace, clicks = events.filter(x => x[1] === 'click');
        const start = clicks[0][0], until = clicks.find(x => x[0] > start+4500)?.[0] ?? start+4500;
        return events.filter(x => x[0] >= start-160 && x[0] <= until).slice(0,150);
      });
      console.log('FIRST BLOW', width, foes, JSON.stringify(trace));
      console.log('PAGE ORIGIN', await page.evaluate(() => performance.timeOrigin));
      await page.close();
    }
  }
} finally { await browser.close(); }
