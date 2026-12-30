import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { EngineHost } from '../../web/engine/engine-host';
import { FightFlow } from '../../web/engine/fight-flow';
import { FightFrame } from '../../web/engine/fight-frame';
import type { Frame } from '../../src/creation/protocol';
import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';
import { RunnerFight } from '../../src/cli/runner-fight';
import { Peril } from '../../src/peril';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import type { CombatScreen } from '../../src/presentation/screen-types';
import type { PlaySession } from '../../src/session/play-session';
import { Pressing } from '../../src/pressing';

// Whom a blow is lit at, first of the foes it could fall on, where the page has warned of one of them (OR-13690;
// impatient-presser-v3-14, P110: "You could fall to Eel 2's next blow", and the row lit was Eel 1). The first answers
// what the page has just said, or says in its row why another is struck first; and a row strikes the foe it names, or
// nobody.
const hall = `
  Place hall "the gate-hall" is room underground.
  Person eels "the eels" at hall { Role "eels". Species eel. Numbers 2. Level 1. Lair hall. }
  Company party "You" of 1 at hall.`;
const eels = ['t__eels_person', 't__eels_person_2'] as const;
const start = (seed: string) => Tiny.start(hall, { seed, horizon: ['inhabitants'],
  party: [{ name: 'Agnes', raceId: 'human', classId: 'warrior' }] });
const blows = (c: CombatScreen): Choice[] =>
  ChoiceList.all(ChoiceList.combat(c)).find(x => x.id === 'ability:melee')?.children ?? [];
interface At { battle: Battle; readonly combat: CombatScreen; readonly rows: Choice[] }
type Turn = (at: At) => Command | undefined;
// A fight with two eels, each of the company's turns seen as the page has it, and waited out where nothing is
// chosen; left where it stands once enough of it is seen (over).
const fight = async (seed: string, turn: Turn, over: () => boolean) => {
  const t = await start(seed), frames = new FightFrame(new Pressing(), new FightFlow());
  let leave: () => void;
  const left = new Promise<void>(resolve => { leave = resolve; });
  const fought = Played.leg(t.session, 'attack(t__eels)', battle => {
    // The page of a turn is made as it is asked for, once: a turn waited out asks for none.
    let made: CombatScreen | undefined;
    const page = () => made ??= frames.waits(battle, { campaign: t.campaign, party: t.screen.party });
    const chosen = turn({ battle, get combat() { return page(); }, get rows() { return blows(page()); } });
    if (over()) { leave(); return new Promise<Command>(() => { /* left where it stands */ }); }
    return Promise.resolve(chosen ?? battle.legalCommands().find(c => c.ability === 'wait') ?? battle.chosen());
  });
  await Promise.race([left, fought]);
};
const up = (b: Battle, id: string) => (b.view.combatants.find(f => f.id === id)?.hp ?? 0) > 0;

describe('the foe a blow is lit at', () => {
  it('is the one the page has just warned of, and is the one struck', async () => {
    let seen = 0;
    await fight('eels2', at => {
      seen++;
      const { battle, combat, rows } = at;
      expect(combat.coming).toEqual(['The eel\'s jaws are wide open, about to close on you. That could bring you down. '
        + 'Hurt the eel for 2 or more, and it comes to nothing.', 'The eel bares its teeth at you.']);
      expect(rows.map(r => [r.label, r.stake])).toEqual([['Eel 2, a stout one', '4 in 5 breaks its crushing bite'],
        ['Eel 1, acting next', undefined]]);
      const struck = FightFlow.choice(battle, rows[0]!.command)!, copy = battle.events.length;
      battle.step(struck);
      const act = battle.events.slice(copy).find(e => e.type === 'action');
      expect(act?.type === 'action' && act.command.target).toBe(eels[1]);
      return undefined;
    }, () => seen > 0);
    expect(seen).toBeGreaterThan(0);
  });
  it('is another where striking it is the better defence, and its row says why', async () => {
    let first: (string | undefined)[][] | undefined;
    await fight('eels4', at => { first ??= at.rows.map(r => [r.label, r.stake]); return undefined; }, () => !!first);
    expect(first).toEqual([['Eel 1, acting next', '1 in 2 stops it before it strikes'],
      ['Eel 2, a stout one', '1 in 3 breaks its crushing bite']]);
  });
  it('is never one the page has not warned of, unsaid, in any turn; and the runner lists them the same', async () => {
    let warned = 0, seen = 0;
    for (const seed of ['eels12']) {
      seen = 0;
      await fight(seed, page => {
        const { battle } = page;
        const you = battle.view.combatants.find(f => f.id === battle.view.you)!, by = Peril.likeliest(battle, you);
        if (!by) { return undefined; }
        const { combat, rows } = page;
        if (rows.length < 2 || !combat.coming?.some(l => l.includes('could bring you down'))) { return undefined; }
        warned++; seen++;
        const [lit] = rows;
        expect(lit!.targets![0] === by.id || /breaks its|stops it/.test(lit!.stake ?? '')).toBe(true);
        const runner = new RunnerFight();
        void runner.controller(battle);
        const at = runner.choices().filter(c => c.id.startsWith('fight:melee:'));
        expect(at.map(c => c.id.split(':')[2])).toEqual(rows.map(r => r.targets![0]));
        return undefined;
      }, () => seen > 1);
    }
    expect(warned).toBeGreaterThan(1);
  });
});
describe('a blow offered at a foe', () => {
  it('strikes that foe when it has turned from the one it threatened', async () => {
    let offered: Choice | undefined, turned = 0;
    await fight('eels0', at => {
      const { battle, rows } = at;
      // Lit for its gathered bite; a round on, the other gathers and is lit, and the row offered then strikes the same.
      offered ??= rows[0];
      if (rows.length && rows[0]!.command !== offered!.command) {
        turned++;
        expect(FightFlow.choice(battle, offered!.command)?.target).toBe(offered!.targets![0]!);
      }
      return undefined;
    }, () => turned > 0);
    expect(turned).toBeGreaterThan(0);
  });
  it('strikes nobody when it has fled, though another stands there', async () => {
    let fled = 0;
    await fight('eels4', ({ battle }) => {
      const at = `melee>${eels[1]}`, gone = () => !battle.view.combatants.some(f => f.id === eels[1]);
      expect(FightFlow.choice(battle, at)?.target).toBe(eels[1]);
      for (let i = 0; i < 40 && !battle.view.outcome && !(gone() && battle.playerControls(battle.acting)); i++) {
        const ways = battle.legalCommands(), flees = battle.acting === eels[1] && ways.find(c => c.ability === 'flee');
        battle.step(flees || ways.find(c => c.ability === 'wait') || battle.chosen());
      }
      if (gone() && up(battle, eels[0]) && !battle.view.outcome) {
        fled++;
        expect(FightFlow.choice(battle, at)).toBeUndefined();
      }
      return undefined;
    }, () => fled > 0);
    expect(fled).toBeGreaterThan(0);
  });
  it('strikes nobody when it has fallen: the page is told its turn again, and the fight goes on', async () => {
    const t = await start('eels4'), posts: Frame[] = [];
    const host = new EngineHost(m => { if (m.kind === 'frame') { posts.push(m.frame); } });
    (host as unknown as { session: PlaySession }).session = t.session;
    const over = host.handle({ kind: 'perform', command: 'attack(t__eels)' });
    const waits = async (n: number) => {
      for (let i = 0; i < 400 && posts.length <= n; i++) { await new Promise(r => setTimeout(r, 0)); }
      return posts.at(-1)!;
    };
    const stood = (f: Frame) => f.combat!.foes.map(x => x.hp), at = `melee>${eels[1]}`;
    let frame = await waits(0);
    for (let i = 0; i < 12 && !frame.combat!.outcome && stood(frame)[1]; i++) {
      const n = posts.length;
      await host.handle({ kind: 'fight', choice: at }); frame = await waits(n);
    }
    expect([stood(frame)[0]! > 0, stood(frame)[1], frame.combat!.ours]).toEqual([true, 0, true]);
    const n = posts.length;
    expect(await host.handle({ kind: 'fight', choice: at })).toBeNull();
    const again = await waits(n);
    expect([stood(again), again.combat!.exchanges.length, again.combat!.ours])
      .toEqual([stood(frame), frame.combat!.exchanges.length, true]);
    void over;
  });
});
