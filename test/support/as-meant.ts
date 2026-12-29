import type { Runner, Said } from '../../src/cli/runner';
import { RunnerFight } from '../../src/cli/runner-fight';
import { RunnerFind } from './runner-find';
import { KnownWays } from '../../src/presentation/known-ways';
import { LeavesWalked } from './leaves-walked';

// A kept play's line asked as it was meant, by what it does and to whom, not by where its row stood (MT-15: the
// owner, 19 November). A line is its act's id, as the play sent it; where the world has more in it than when it was
// played, the same act can stand one step further off:
// - a question to someone (a Topic) no longer led on its own row is asked by turning to them first ("Ask the agent
//   about the king-barrow", once the hand on the green was led before it), and talking to someone whose talk is now
//   led for an act is turning to them;
// - a way taken that something dangerous now lies on (the culvert's foul air, the cutting's cracked roof) is taken
//   at its risk, the one who sent the play going first, as the play took that way.
// - a fight the play's own blows ended that its lines no longer end (the corn-store's buck, the SRD's dire rat since
//   srd-proving-cases.md case 64, still up after the elf mage's two blows) is fought on to its end by the game's
//   tactics ("Press on to the end"), as a player who pressed on would, before the line after it.
// - a wait until dark, where the walk comes to it by night already (the hour that somebody who goes along takes of it:
//   OR-11135), is a wait of an hour: a watch goes by, as it did.
// - a leave taken of somebody whose talk was over with the last thing said in it, or with what was done since
//   (OR-13285), is passed over: the page is as it stands.
// - a fight pressed through that was told in a line as it was begun, reckoned easily won and not the life's first
//   (DR-539), has nothing left to press: the page is as it stands.
// Nothing else is changed: a line refused for any other reason is refused, as the play's own log kept it.
export class AsMeant {
  static async ask(r: Runner, line: string): Promise<Said | { error: string }> {
    const said = await r.ask(line);
    if (!('error' in said)) { return RunnerFind.heard(r, said); }
    if (!said.error.startsWith('not offered')) { return said; }
    const act = (JSON.parse(line) as { act?: unknown }).act;
    if (typeof act === 'string' && !act.startsWith('fight:') && said.error.startsWith('not offered in the fight')) {
      for (let i = 0; i < 40 && 'error' in (await r.ask(JSON.stringify({ act: RunnerFight.through }))) === false; i++) {
        const again = await r.ask(line);
        if (!('error' in again) || !again.error.startsWith('not offered in the fight')) { return again; }
      }
    }
    if (typeof act !== 'string') { return said; }
    if (act === RunnerFight.through) { return r.said('look'); }
    const left = /^take_leave\(([^,)]+)/.exec(act)?.[1];
    const passed = left && await LeavesWalked.passed(r, who => who === left);
    if (passed) { return passed; }
    for (const way of AsMeant.ways(r, act)) {
      const step = way.length > 1 ? await r.ask(JSON.stringify({ act: way[0] })) : undefined;
      if (step && 'error' in step) { continue; }
      const done = await r.ask(JSON.stringify({ act: way.at(-1) }));
      // Heard out, as a player who asks the speaker to go on (SpeechOwed, OR-2103).
      if (!('error' in done)) { return RunnerFind.heard(r, done); }
    }
    return said;
  }
  // Every line, as meant.
  static async play(r: Runner, lines: readonly string[]): Promise<(Said | { error: string })[]> {
    const out: (Said | { error: string })[] = [];
    for (const line of lines) { out.push(await AsMeant.ask(r, line)); }
    return out;
  }
  // The ways to the same act, each the acts it takes.
  private static ways(r: Runner, act: string): string[][] {
    const c = r.session.campaign, topic = c.module.actions.find(a => a.id === act && a.topic);
    if (topic?.speaker) { return [[`talk:${topic.speaker}`, act], [`talk_to(${topic.speaker})`, act]]; }
    if (act === 'company/0:Wait until dark') { return [['company/0:Wait an hour']]; }
    // Talk to someone whose talk the four now lead for an act of theirs (a telling that moves them: CL-31): turned
    // to, as the page turns to them, the talk:<person> the runner names for it.
    const who = /^talk_to\((.+)\)$/.exec(act)?.[1];
    if (who) { return [[`talk:${who}`]]; }
    const way = /^go\(([^,]+),([^)]+)\)$/.exec(act)?.[1];
    if (!way) { return AsMeant.at(r, act); }
    const traps = c.world.relatedTo('on', way).map(x => x.args[0]!);
    const members = c.world.relatedTo('memberOf', 'party').map(x => x.args[0]!);
    return [...traps.flatMap(t => members.map(m => [`risk(${t},${m})`])), ...AsMeant.quartered(r, act)];
  }
  // A way that opens off a quarter's heart now, where it had opened off the place the company stands in (ways follow
  // topology, OR-8098: the drove pens off the home fields, not the landing): as KnownWays.quarterFirst restates it.
  // An act done at a place a step from where the company now stands (`drove__before_reeve(party,region__s1_green)`, a
  // talk with whoever is there, `exit:<place>` off a quarter's heart), the walk having come out at a quarter's heart
  // where it had come out on the green (ways follow topology, OR-8098): that step first, as a player would walk it.
  private static at(r: Runner, act: string): string[][] {
    const w = r.session.campaign.world, here = w.one('at', 'party'), ways = w.related('connects');
    const who = /^(?:talk_to\()?([^#(),]+?)(?:#talk|\))$/.exec(act)?.[1] ?? /^talk:(.+)$/.exec(act)?.[1];
    const place = /\(party,([^,)]+)\)$/.exec(act)?.[1] ?? (who && w.one('at', who));
    const step = place && place !== here && ways.find(x => x.args[1] === here && x.args[2] === place);
    if (step) { return [[`go(${step.args[0]},${place})`, act]]; }
    const exit = /^exit:(.+)$/.exec(act)?.[1], hearts = new Set(w.related('heartOf').map(h => h.args[1]!));
    const via = exit && exit !== here && ways.find(x => x.args[1] === here && hearts.has(x.args[2]!)
      && ways.some(y => y.args[1] === x.args[2] && y.args[2] === exit));
    return via ? [[`exit:${via.args[2]}`, act]] : [];
  }
  private static quartered(r: Runner, act: string): string[][] {
    const ways = KnownWays.quarterFirst(r.session.campaign, act);
    return ways.length === 1 && ways[0] === act ? [] : [ways];
  }

}
