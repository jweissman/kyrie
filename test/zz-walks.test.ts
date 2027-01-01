import { it } from 'bun:test';
import { Onward } from '../src/presentation/onward';
import { AimLeading } from '../src/presentation/aim-lead';
import { ActionFeedbackView } from '../src/presentation/action-feedback';
import { Narrator } from '../src/presentation/narrator';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenModel } from '../src/ui/screen-model';
import { FirstHour } from './support/first-hour';
import { HonestPlayer } from './support/honest-player';
import { LedWatch } from './support/led-watch';
const lives = ['s0 warrior', 's4 mage', 'talirawe thief', 'kite cleric', 's0 cleric', 's4 warrior', 's7 thief', 'kite warrior'];
for (const life of lives) {
  it(life, async () => {
    const [seed, calling] = life.split(' ') as [string, string];
    const { s } = await FirstHour.made(calling, undefined, seed), h = new HonestPlayer(s), c = s.campaign;
    h.reads = true;
    for (let n = 0; n < 100 && c.running; n++) {
      const before = PlayerView.observe(c), from = h.log.length, was = c.world.one('at', 'party') ?? '', t = c.elapsed;
      if (await LedWatch.step(h)) { break; }
      const at = c.world.one('at', 'party') ?? '', event = c.history.at(-1)!, screen = h.arrived?.screen ?? ScreenModel.build(c);
      const leaf = h.arrived?.leaf ?? Narrator.leaf(c, screen, { event, said: event.choice,
        feedback: ActionFeedbackView.read(c, event, before), moved: was !== at } as never);
      const acts = h.glanced.glance.acts, p = (k: string, v: unknown) => { console.log(`ZP ${life} ${n} ${k}: ${JSON.stringify(v)}`); };
      p('press', [was === at ? 'stay' : 'MOVE', h.log.slice(from).join(' / '), at, c.elapsed - t]);
      p('told', (leaf.exchange?.lines ?? []).map(l => l.text));
      p('way', leaf.journey ?? []);
      p('place', leaf.glanced ?? { situation: leaf.situation, presence: leaf.presence });
      p('says', [h.glanced.glance.continuance?.said ?? '', h.glanced.glance.came ?? '', h.glanced.screen.aims?.find(a => a.followed)?.text ?? '']);
      p('offers', acts.map(a => `${a.why}: ${a.label}`));
      const sc = h.glanced.screen;
      p('along', [(Onward as any).along(c, at), Onward.walks(c, at).map(w => w.id), AimLeading.at(c, { place: { id: at } }), (sc.destinations ?? []).map(d => d.id),
        (sc.around ?? []).map(d => [d.id, d.aim ? 1 : 0, d.stops?.length]), h.glanced.glance.continuance, s.journeyed?.legs.length, s.journeyed?.stopped]);
      p('ways', h.glanced.screen.exits.map(e => e.name));
      p('people', h.glanced.screen.people.filter(x => !x.companion).map(x => x.name));
    }
  }, 900000);
}
