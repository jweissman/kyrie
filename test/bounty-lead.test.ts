import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { Itineraries } from '../src/presentation/itinerary';
import { ScreenModel } from '../src/ui/screen-model';
import { Obituary } from '../src/narrative/obituary';
import type { Act } from '../src/presentation/screen-types';
import { GeneratedWorld } from './support/generated';

// A price on the raiders' chief says where the raiders are: the widow on her town's green looks toward their hold as
// she offers it, and her word puts it on the company's map, somewhere to set out toward (a fresh play of Mission 17
// took up her offer and found nothing to say where the raiders were, and nobody else would). A pedlar who knows the
// place says it by its name.
describe('a price on a power', () => {
  it('says where the power holds out, and that is somewhere to set out toward', async () => {
    const w = await WorldAssembler.assemble('ember', NodeBundleSource.shared, { origin: 'herbs',
      party: [{ name: 'Aud', raceId: 'elf', classId: 'ranger' }] });
    const s = await PlaySession.start(w.path, 'ember', w.source), c = s.campaign;
    await GeneratedWorld.travel(s, c.world.one('at', 'pricePatron__widow')!.replace(/^region__/, ''));
    const offer = PlayerView.choices(c).find(x => /what she is waiting for/.test(x.choice.name))!;
    expect((await s.leg(offer.choice.id)).response).toContain('looking toward a toll-house by the water');
    // Laid across the country to where she looks, not only as far as the wood it stands in (OR-35; it had been
    // "toward Thornholt", one leg).
    const hold = Itineraries.destinations(c).find(d => d.name === 'a toll-house by the water')!;
    expect([hold.toward, hold.legs.at(-1)?.to]).toEqual([undefined, hold.id]);
  }, 120000);
  // At the hold, the challenge to fight is weighed up before it is taken, as an attack is, and a fight it
  // brings on and loses is told as chosen, not as being set upon (a fresh play took it up unwarned and died).
  it('says what a challenge to its chief would come to, and tells a fight so begun as chosen', async () => {
    const w = await WorldAssembler.assemble('ember', NodeBundleSource.shared, { origin: 'herbs',
      party: [{ name: 'Aud', raceId: 'elf', classId: 'ranger' }] });
    const s = await PlaySession.start(w.path, 'ember', w.source), c = s.campaign;
    GeneratedWorld.put(s, 'w6');
    await s.leg('wait');
    const acts: Act[] = [], screen = ScreenModel.build(c);
    for (const a of [...screen.people, ...screen.things].flatMap(r => r.acts)) { acts.push(a, ...a.children ?? []); }
    expect(acts.find(a => /^Call Sir Hamo out/.test(a.label))?.reckoned)
      .toEqual({ danger: 'deadly', text: 'Sir Hamo Ashdown is more than you can take.', mortal: true });
    await s.leg(PlayerView.choices(c).find(x => /^Call Sir Hamo out/.test(x.choice.name))!.choice.id);
    for (let i = 0; i < 12 && c.running; i++) {
      const strike = PlayerView.choices(c).find(x => /Strike/.test(x.choice.name)) ?? PlayerView.choices(c)[0]!;
      await s.leg(strike.choice.id);
    }
    expect(Obituary.of(c).lines).toContain('It began when you chose to call Sir Hamo out to fight.');
  }, 120000);
  // The pedlar at Naedltun knows the place too, by its name: what she says is what the note of it says (the note had
  // named Princeport, which nobody had: NAR-12).
  it('is told of by a traveller by its name, as the note of it names it', async () => {
    const w = await WorldAssembler.assemble('ember', NodeBundleSource.shared, { origin: 'herbs',
      party: [{ name: 'Aud', raceId: 'elf', classId: 'ranger' }] });
    // Whichever traveller the country draws (their names change as the country's people do), one of them tells it:
    // each asked first, in a life of its own, since the time one answer takes can see another gone on down the road.
    const arrive = async () => {
      const s = await PlaySession.start(w.path, 'ember', w.source);
      await GeneratedWorld.travel(s, 's5_green');
      return s;
    };
    const first = await arrive(), told: string[] = [];
    const asks = PlayerView.choices(first.campaign)
      .filter(x => /^Ask \S+ about the country off the road/.test(x.choice.name));
    const notes: string[] = [];
    for (const [n, ask] of asks.entries()) {
      const s = n ? await arrive() : first;
      told.push((await s.leg(ask.choice.id)).response ?? '');
      notes.push(...ScreenModel.build(s.campaign).knowledge.map(k => k.text));
    }
    // Each place told of by its name, as the note of it (its Discovery) names it: never a name nobody has.
    const named = [...told.join(' ').matchAll(/(?:There's|now:) ([A-Z][\w' -]+), the /g)].map(m => m[1]!);
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter(n => !notes.some(k => k.includes(n)))).toEqual([]);
  }, 120000);
});
