import { PlayTool } from '../../src/cli/play-tool';
import { Runner, type Said } from '../../src/cli/runner';
import { RunnerFight } from '../../src/cli/runner-fight';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { RepetitionCensus } from '../repetition-census';
import { CarefulWeek } from './careful-week';
import { ColourHoldings } from './colour-holdings';
import { WeekLedger, type Lived } from './week-ledger';

// One life lived for a week, by its own temperament (scripts/five-loops.ts says which).
export class FiveLoopsWeek {
  static readonly lives = ['s0/warrior/gold', 's4/thief/gold', 's7/mage/gold',
    's0/warrior/careful', 's4/thief/careful', 's7/mage/careful'];
  // So many turns together in the town with nothing leading: the page has left the player to find the next thing. In
  // a deep it is otherwise: its rooms are there to be gone into, and nothing need lead.
  static readonly adrift = 10;
  static async life(name: string, days: number, most: number): Promise<Lived> {
    const [seed, calling, player] = name.split('/') as [string, string, string], t0 = performance.now();
    const who = `${calling === 'mage' ? 'elf' : 'human'}/${calling}/Wenna`;
    const lived = player === 'careful' ? await new CarefulWeek(days).live(seed, who)
      : await this.gold(seed, who, days, most);
    return { life: name, ...lived, ms: Math.round(performance.now() - t0) };
  }
  static async gold(seed: string, who: string, days: number, most: number): Promise<Omit<Lived, 'life' | 'ms'>> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', who, '--opening', 'none']));
    const r = new Runner(journey.session), l = new WeekLedger(journey.session, days);
    let said: Said = r.said('look'), tried = new Map<string, number>(), day = 0;
    let adrift: Lived['adrift'], run: number[] = [];
    const refused: string[] = [];
    while (!l.over && !said.end && l.turns < most) {
      const at = ColourHoldings.here(l.session), today = l.today();
      if (today.day > day) { day = today.day; tried = new Map(); }
      if (said.moment !== 'fight') { l.offered(said); }
      const pick = said.moment === 'fight' ? RunnerFight.through : RepetitionCensus.gold(said, tried, said.at ?? '');
      if (pick && typeof pick === 'object') {
        const on = await r.ask(JSON.stringify(pick));
        if ('error' in on) { break; }
        said = on; continue;
      }
      if (said.moment !== 'fight') {
        const lost = this.unled(said) && !ColourHoldings.out(l.session, at);
        today.idle += Number(this.unled(said)); today.lost += Number(lost);
        run = lost ? [...run, l.turns] : [];
        if (run.length === this.adrift) { adrift ??= { turn: run[0]!, day: today.day, at }; }
      }
      const act = pick ?? this.waits(said);
      if (!act) { refused.push(`${at}: nothing to do but ${said.offer.primary.map(o => o.label).join(' | ')}`); break; }
      if (pick && said.moment !== 'fight') { RepetitionCensus.taken(said, tried, said.at ?? '', act); }
      const since = l.session.campaign.history.length, on = await r.ask(JSON.stringify({ act }));
      // A row the page drew and would not do: kept, and passed over for the day.
      if ('error' in on) {
        refused.push(`${at}: ${act}`);
        tried.set(`${said.at ?? ''}|${act}`, 9);
        if (refused.length > this.adrift) { break; }
        continue;
      }
      said = on;
      l.read(l.session.campaign.history.slice(since).map(e => e.action).join(' + ') || act, at);
    }
    return { ...l.told(said.end ? 'fallen' : l.turns >= most ? 'turns' : l.ended),
      ...adrift ? { adrift } : {},
      ...refused.length ? { refused } : {} };
  }
  // Nothing of the aim's among the four, and no aim to follow: the page leaves the next thing to the player.
  private static unled(said: Said): boolean {
    return !said.led?.length && !said.offer.primary.some(o => o.aspects.includes('undertaking'));
  }
  // Nothing left to do here today: the talk left, a bed, a camp, or the hours let go by.
  private static waits(said: Said): string | undefined {
    const rows = RunnerOffer.flat([...said.offer.primary, ...said.offer.rest]);
    const leave = rows.find(o => /^Take your leave|^Leave it there|^Back$|^Lie as you are/.test(o.label));
    if (leave) { return leave.id; }
    const sleeps = [/^sleep_/, /^take_lodging/, /^camp\(/, /^rest\(/, /^wait_for_(dark|light)/, /^wait/];
    return sleeps.map(v => rows.find(o => v.test(o.does ?? o.id) || v.test(o.id))).find(Boolean)?.id;
  }
}
