import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MonoBrowser } from '../../test/support/mono-browser';
import { FightSave } from '../../test/support/fight-save';
import { SheetFight } from '../contact-sheet-fight';
import { SiteBuild } from '../../src/cli/site-build';
import { JourneyBrowser } from '../journey-browser';
import { FightPress } from './fight-press';

const site = await mkdtemp(join(tmpdir(), 'clock-')), browser = await MonoBrowser.launch();
await SiteBuild.site(site, {});
try {
  for (const width of [1280]) {
    for (const foes of [1]) {
      const save = await FightSave.text(2, foes);
      const { page, driver, errors } = await MonoBrowser.page(browser, {width, height: width === 390 ? 844 : 800},
        { site, query: '', pointer: width === 390 });
      page.on('console', msg => { if (msg.text().startsWith('WORKER-COST')) { console.log(msg.text()); } });
      await page.addInitScript(() => {
        const trace = window.__fightTrace = [];
        const sent = new WeakSet(), old = Worker.prototype.postMessage;
        Worker.prototype.postMessage = function(message, ...args) {
          if (!sent.has(this)) {
            sent.add(this);
            this.addEventListener('message', e => {
              const m = e.data;
              trace.push([Math.round(performance.now()), m.kind, m.id, m.frame?.combat?.turn,
                Array.isArray(m.at) ? m.at.map(t => Math.round(t-performance.timeOrigin)) : m.b]);
            });
          }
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
      const cdp = await page.context().newCDPSession(page);
      await JourneyBrowser.workerProfiler(cdp);
      await page.waitForTimeout(200);
      const align = await JourneyBrowser.toWorker('Runtime.evaluate', {expression:'performance.now()+performance.timeOrigin',returnByValue:true});
      await JourneyBrowser.toWorker('Profiler.start',{});
      if ((await driver.offered()).some(SheetFight.candle)) { await driver.pick(SheetFight.candle,'candle'); }
      if (!await page.waitForSelector('.fight', {timeout: 3000}).catch(() => undefined)) {
        await driver.pick(c => /:Attack$/.test(c.id) && !c.id.startsWith('exit:'), 'attack');
      }
      await page.waitForSelector('.fight [data-action="attack"]');
      const first = await FightPress.press(page);
      const {profile} = await JourneyBrowser.toWorker('Profiler.stop',{});
      const stamps = await page.evaluate(() => {
        const sent = window.__fightTrace.find(r=>r[1]==='send' && r[2]==='fight');
        const reply = window.__fightTrace.find(r=>r[1]==='reply' && r[2]===sent[3]);
        return [sent[0]+performance.timeOrigin,reply[4][0]+performance.timeOrigin];
      });
      let at=align.result.value, sums=new Map();
      const nodes=new Map(profile.nodes.map(n=>[n.id,n])), parents=new Map();
      for(const n of profile.nodes) { for(const k of n.children??[]) parents.set(k,n.id); }
      for(let i=0;i<profile.samples.length;i++) {
        const dt=profile.timeDeltas[i]/1000; at+=dt;
        if(at<stamps[0] || at>stamps[1]) continue;
        let n=profile.samples[i], stack=[];
        while(n) { const f=nodes.get(n).callFrame;stack.push(f.functionName+':'+f.lineNumber+':'+f.columnNumber); n=parents.get(n);}
        let key=stack.slice(0,10).join(' / ');sums.set(key,(sums.get(key)??0)+dt);
      }
      console.log('WORKER PROFILE', stamps[1]-stamps[0], [...sums].sort((a,b)=>b[1]-a[1]).slice(0,12));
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
