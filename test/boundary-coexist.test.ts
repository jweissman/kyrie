import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Tiny } from './support/tiny';
import { PlayTool } from '../src/cli/play-tool';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import { Journey } from '../src/session/journey';
import type { PlaySession } from '../src/session/play-session';
import './support/hosts-let-go';
import { PlayerView } from '../src/presentation/player-view';
import { GoldFollower } from './support/gold-follower';
import { HeldWalk } from './support/held-walk';
import { HonestPlayer } from './support/honest-player';
import { Undertaken } from './support/undertaken';
import { Called } from './support/called';
import { Scenery } from '../src/ui/scenery';
import { PlaceQuestion } from '../src/frame/place-question';

// BRIEF §5D's last proof: a non-Westernesse scenario coexists with a Westernesse campaign in one process. The allotment
// society (test/fixtures/boundary/allotment.kyr, on the kernel alone) and a life in the reference country (s0), begun
// and played in turn in one process: neither's world, receipts or canon reaches the other, and each plays as it would
// alone (campaign isolation, AGENTS.md's standing rulings).
const kyr = readFileSync(join(import.meta.dir, 'fixtures/boundary/allotment.kyr'), 'utf8');
const canon = /^(imbar|dun_ri)$|^plane_(fire|water|air|earth)/;

const society = () => Tiny.start(kyr, { own: true, currency: 'pound', night: 'none', horizon: [],
  party: [{ name: 'Robin Ashe', raceId: 'human', classId: 'commoner', outfit: 'own' }] });
const westernesse = async () =>
  (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']))).journey;

describe('a scenario of its own beside a Westernesse life, in one process', () => {
  it('keeps each to itself: each, played among the other, is the game it is alone', async () => {
    const alone = await society();
    await alone.play('To the plots', 'Talk to Stan Mullery', 'Ask Stan Mullery about plot 14', 'Take your leave');
    const westAlone = await westernesse();
    // Re-homed 28 December (DR-510): a life begins in a village, whose heart is its green.
    await westAlone.play('To Streamhold green', Called.town(westAlone).say('To {innkeeper}\'s house'));

    const allotment = await society(), west = await westernesse();
    await allotment.play('To the plots');
    await west.play('To Streamhold green');
    await allotment.play('Talk to Stan Mullery', 'Ask Stan Mullery about plot 14');
    await west.play(Called.town(westAlone).say('To {innkeeper}\'s house'));
    await allotment.play('Take your leave');

    expect(allotment.journey.session.canonical()).toBe(alone.journey.session.canonical());
    expect(west.session.canonical()).toBe(westAlone.session.canonical());
    expect(allotment.journey.session.receipts.length).toBe(alone.journey.session.receipts.length);
    // The society holds nothing of the canon's, and the Westernesse life keeps its own.
    expect(allotment.campaign.module.entities.map(e => e.id).filter(id => canon.test(id))).toEqual([]);
    expect(allotment.campaign.installed).toEqual(['t']);
    expect(west.campaign.module.entities.some(e => canon.test(e.id))).toBe(true);
  }, 90000);
});

// BRIEF.md §11.6, the portable platform: the shipped non-Westernesse scenario (data/campaigns/tethys.campaign.json,
// the door's second world) through the one public lifecycle every client plays by (platform-separation.md: install →
// create or resume → frame → submit → receipt and frame → checkpoint), the engine host's own requests as the page
// sends them: its setting asked, a life begun with the company its author made, its frame's rows pressed by their
// words, its receipts kept, its checkpoint taken up again in another host as the same game, and played on. No canon
// is installed in it. test/small/boundary-tethys plays the fixture's expedition on the fragment harness; this is the
// campaign a player opens (here, beside the coexistence, not in test/small: the spec files that start a whole world
// are held to a count). The exit instrument (scripts/health/exit.ts) reads this spec for condition 6.
const campaign = 'data/campaigns/tethys.campaign.json';
const rows = (f: Frame) => f.question?.place?.rows ?? [];
const press = (host: EngineHost, f: Frame, label: string) => {
  // The way back is led for the aim as well, and says so, where it goes beside it (HeldWay).
  const row = rows(f).find(r => r.label === label || r.note === label.replace('Back to', 'To'));
  expect(row?.command, `${label} among ${rows(f).map(r => `${r.label} (${r.note})`).join(' | ')}`).toBeDefined();
  return host.handle({ kind: 'perform', command: row!.command! }) as Promise<Frame>;
};
const session = (host: EngineHost) => (host as unknown as { session: PlaySession }).session;
describe('Tethys through the public lifecycle', () => {
  it('has a first page that tells of the clamp once and offers four rows, the turn to the rest among them', async () => {
    const host = new EngineHost(() => undefined);
    const { party } = await host.handle({ kind: 'setting', campaign }) as { party: never[] };
    const { question } = await host.handle({ kind: 'begin', campaign, seed: 'halcyon', party }) as Frame;
    const told = (question?.told ?? []).flatMap(p => (p.kind === 'setting' ? [...p.lines, ...p.presence] : []));
    expect(told.filter(l => /clamp/.test(l)).length).toBe(1);
    const place = question!.place!, listed = PlaceQuestion.drawn(place).filter(r => r !== place.self);
    expect(listed.length).toBe(4);
    // The painted page draws it too: a control, and no lens of the Spectrum's alone (OR-13763).
    expect(place.controls.map(r => r.id)).toEqual([PlaceQuestion.more]);
    expect(listed.at(-1)!.id).toBe(PlaceQuestion.more);
  }, 90000);
  it('is begun, played, kept and taken up again as the same game, with no canon installed', async () => {
    const host = new EngineHost(() => undefined);
    const setting = await host.handle({ kind: 'setting', campaign }) as { title: string; party: never[] };
    expect(setting.title).toBe('Tethys: The Ship That Answered');
    let frame = await host.handle({ kind: 'begin', campaign, seed: 'halcyon', party: setting.party }) as Frame;
    expect(frame.screen.place.name).toBe('Halcyon\'s docking ring');
    const c = session(host).campaign;
    expect(c.installed).toEqual(['halcyon']);
    expect(c.module.entities.map(e => e.id).filter(id => canon.test(id))).toEqual([]);
    // Nor Imbar's sun nor its gold (boundary-leaks' L3 and L4, repaired on the platform and taken up by the scenario
    // it ships: OR-9220): a sealed station keeps no night to wait for, and the purse holds credits.
    expect(Journey.of(session(host), false).choices().map(x => x.label).filter(l => /until dark|first light/i.test(l)))
      .toEqual([]);
    expect(c.module.entities.find(e => e.id === 'gold')?.name).toBe('credit');
    // Submitted by the words the frame offers; a receipt kept for it, and the next frame its consequence.
    frame = await press(host, frame, 'To the station concourse');
    expect(frame.screen.place.name).toBe('the station concourse');
    const receipts = await host.handle({ kind: 'receipts' }) as unknown[];
    expect(receipts.length).toBeGreaterThan(0);
    // Kept as the page keeps it, and taken up again in another host: the same game, and it goes on.
    const saved = await host.handle({ kind: 'checkpoint' }) as string;
    const again = new EngineHost(() => undefined);
    const resumed = await again.handle({ kind: 'resume', saved }) as Frame;
    expect(resumed.screen.place.name).toBe('the station concourse');
    expect(rows(resumed).map(r => r.label)).toEqual(rows(frame).map(r => r.label));
    expect(session(again).canonical()).toBe(session(host).canonical());
    const back = await press(again, resumed, 'Back to Halcyon\'s docking ring');
    expect(back.screen.place.name).toBe('Halcyon\'s docking ring');
    expect(session(again).campaign.module.entities.map(e => e.id).filter(id => canon.test(id))).toEqual([]);
  }, 60000);
});

// Tethys led from its first frame to its cliffhanger (OR-8620; the owner, 15 December: "caught in circles, travelling
// between two places forever, not at all clear how to break out"): the clamp's lock had been an even chance with
// nothing gold before it, a purse of two against a fee of ten, and after one failure no row that bore on the aim. Here
// every roll fails, and each step taken is a row the engine draws gold (the aim taken up first, a talk ended where
// nothing more is asked of it), till the dead liner calls. On the way each place's question is turned through whole
// (OR-8652): four rows at most on every page, Yourself's among them, the rail drawn, and none of the episode's own acts
// (the lock, the core) among Yourself's.
class Led {
  static golden(f: Frame): string | undefined {
    const q = f.question?.place ?? f.question?.talk;
    const gold = q?.rows.find(r => (q.marks[r.id] ?? []).some(l => l.witnesses
      .some(w => w.aspects.includes('undertaking'))));
    return (GoldFollower.taking(f) ?? gold
      ?? q?.rows.find(r => r.command?.startsWith('take_leave')))?.command;
  }
  // The pages of a place's question: the rows of each, and those of Yourself's by their words.
  static async pages(host: EngineHost, f: Frame): Promise<{ most: number; self: string[] }> {
    const place = f.question!.place!, own = place.page.own ?? place.page.of, self: string[] = [];
    let most = place.rows.length;
    for (let n = 1; n < place.page.of; n++) {
      const shown = rows(await host.handle({ kind: 'perform', command: `focus:page:${n}` }) as Frame);
      most = Math.max(most, shown.length);
      if (n >= own) { self.push(...shown.map(r => r.label)); }
    }
    await host.handle({ kind: 'perform', command: 'focus:page:0' });
    return { most, self };
  }
}
describe('Tethys, led by its gold', () => {
  it('goes from the clamped hatch to its cliffhanger with every roll failed, four rows a page', async () => {
    const host = new EngineHost(() => undefined);
    const setting = await host.handle({ kind: 'setting', campaign }) as { party: never[] };
    let frame = await host.handle({ kind: 'begin', campaign, seed: 'halcyon', party: setting.party }) as Frame;
    const j = Journey.of(session(host), false), way: string[] = [], turned = new Map<string, number>();
    const self = new Set<string>();
    while (!j.holds('halcyon__reported', 'party')) {
      const at = frame.screen.place.id;
      if (frame.question?.place && !turned.has(at)) {
        const read = await Led.pages(host, frame);
        turned.set(at, read.most);
        for (const label of read.self) { self.add(label); }
        expect(frame.leaf.glance?.rail?.drawn).toBe(true);
      }
      const command = Led.golden(frame);
      way.push(command ?? `nothing gold at ${at}`);
      if (!command || way.length > 40) { break; }
      j.roll('fail');
      frame = await host.handle({ kind: 'perform', command }) as Frame;
    }
    expect(j.holds('halcyon__reported', 'party'), way.join('\n')).toBe(true);
    expect(j.holds('state', 'halcyon__shuttle', 'halcyon__hailed'), way.join('\n')).toBe(true);
    // Tried and failed at the lock and at the core on the way, and gone on past both.
    expect(way.some(c => /cut_clamp/.test(c)) && way.some(c => /restart_core/.test(c))).toBe(true);
    expect([...turned].filter(([, most]) => most > 4)).toEqual([]);
    expect(turned.size).toBeGreaterThanOrEqual(5);
    expect([...self].filter(l => /clamp|core|shuttle|Okafor|Malvane/.test(l))).toEqual([]);
    expect([...self].filter(l => /^(Search|Wait)/.test(l))).toEqual([]);
    expect([...self]).toContain('Your character');
  }, 60000);
});

// Tethys painted from its own setting, never against it (the owner, 21 December, OR-9209: "you move from the moon to
// a placid lake with a dock or something. And the portraits for people are all the old masters"): a census over its
// episode, every place stood in (the station's by its ways, Tethys IV's surface put to, the clamp on the shuttle being
// the episode's own business). Each place's painting is of the moon set its author bound it to (the landing pad had
// been the reed landing by day, the moon's black sky refused as a night; the laboratory nothing), and no one is met in
// one of the canon's likenesses, an old master or a calling's portrait: where none fits, none, until the owner's own
// are commissioned (OR-9380).
describe('Tethys\'s paintings and portraits', () => {
  it('are each of its own setting, or none: never the canon\'s country or its people', async () => {
    const host = new EngineHost(() => undefined);
    const setting = await host.handle({ kind: 'setting', campaign }) as { party: never[] };
    await host.handle({ kind: 'begin', campaign, seed: 'halcyon', party: setting.party });
    const j = Journey.of(session(host), false), seen: string[] = [], faces: string[] = [];
    for (const place of ['dock', 'concourse', 'comet', 'ops', 'pad', 'airlock', 'lab']) {
      j.put('party', `halcyon__${place}`);
      const screen = j.screen();
      seen.push(`${place}: ${Scenery.seen(screen)}`);
      faces.push(...screen.people.flatMap(p => p.portrait ? [`${p.name}: ${p.portrait.src}`] : []),
        ...screen.party.flatMap(m => [m.portrait?.src, m.face?.src, m.likeness?.src].filter(Boolean)
          .map(src => `${m.name}: ${src}`)));
    }
    expect(seen.filter(s => !/: scene-moon-/.test(s))).toEqual([]);
    expect(seen).toContain('pad: scene-moon-basin');
    expect(faces).toEqual([]);
    // Met there all the same, by name: the captain on the ring, the chief in operations.
    j.put('party', 'halcyon__dock');
    expect(j.screen().people.some(p => /Rook Malvane/.test(p.name))).toBe(true);
  }, 60000);
});

// Sully's favour for Dova Osei (OR-11669; data/adventures/tethys-halcyon), taken up from his question on the Tethys
// campaign and held to from the page alone (HeldWalk), as an undertaking of the first country is: the way it can go is
// the adventure's own specs' (specs/favour.kyr), and what the page gives toward it at each press is held here (in this
// file, which plays the campaign already, and not one more in test/small: the count above).
const favour = async (roll: 'pass' | 'fail', ...first: string[]) => {
  const j = await Journey.start(campaign, 'halcyon-held');
  j.roll(roll);
  await j.play('To the station concourse', ...first, 'To the Gilded Comet', 'Ask Sully about the woman on the concourse');
  const player = new HonestPlayer(j.session);
  const yes = PlayerView.choices(j.campaign).find(r => r.choice.name === 'Say you will help her')!;
  return { j, player, work: (await Undertaken.by(player.glanced, yes.choice.id))! };
};
const told = (player: HonestPlayer) => (player.glanced.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
describe('the favour asked aboard Halcyon Station, held to from the page', () => {
  it('is led every press to its real end, by the broker or by the desk Okafor gives, whether Dova was met before or after', async () => {
    const met = 'Ask Dova about her last ship';
    for (const [roll, place, ...first] of [['pass', 'comet'], ['fail', 'ops'], ['fail', 'ops', met]] as const) {
      const { j, player, work } = await favour(roll, ...first);
      expect([work.kind, work.of, work.over]).toEqual(['job', 'halcyon__barkeep', false]);
      expect(work.promised).toContain('6:00 p.m.');
      const walk = await HeldWalk.of(player, work, 12);
      expect([walk.stopped, walk.lost, walk.untrue]).toEqual([undefined, undefined, undefined]);
      expect([work.over, j.at('dova')]).toEqual([true, `halcyon__${place}`]);
      expect(told(player)).toContain('Your aim is met');
    }
  }, 20_000);
  it('is past doing, and never met, once the hour it is wanted by has come', async () => {
    const { j, player, work } = await favour('fail');
    await player.step();
    await j.play('=59');
    await player.glanced.perform('wait(party)');
    expect([work.over, j.holds('kept', 'dova')]).toEqual([true, false]);
    expect(told(player)).toContain('Your aim is past doing');
    expect(told(player)).not.toContain('met');
  }, 20_000);
});
