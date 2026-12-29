import type { CampaignView } from '../campaign-view';
import { type Change, type Objective, type Predicate, EntityIndex, ModuleWriter, ObservationText, type World } from 'kyr-lang';
import { ActIndex } from './act-index';
import { AskedAbout } from './asked-about';
import { Outcome } from './outcome';
import { AimAdvances } from './aim-advances';
import { PlayerFrame, type FrameRows } from './player-frame';
import { Undertakings } from './undertakings';
import { Knowing } from './knowing';
import type { Promoted } from './glance-types';

// The world, and the aims not held in it.
type Idle = { w: World; aims: Objective[] };

// What the company has come to say or to settle with someone, by what saying it does, never by its words: what bears
// on an aim it holds (the rats' report to Bask, the debt paid to Tuck), asking someone to come along (willing), and
// being told where something is to be found (a fact that leads somewhere, not yet known). The talk had found these by
// their labels ("Tell …", "Pay …", "… would come along?", "… what is out in the country round"): M21's playability
// list, PL-15.
export class TalkWeight {
  static of(campaign: CampaignView, rows: FrameRows = PlayerFrame.of(campaign).spoken,
    sought = this.sought(campaign, rows)): Set<string> {
    if (!rows.length) { return new Set(); }
    const w = campaign.world, actor = campaign.playerActor ?? 'party';
    const bearing = Undertakings.held(campaign).flatMap(o => [...AimAdvances.of(campaign, rows, o)]);
    const leads = new Set(w.relates('leadsTo') ? w.related('leadsTo').map(l => l.args[0]!)
      .filter(f => !w.test(ModuleWriter.call('knows', actor, f))) : []);
    const joining = rows.filter(r => (r.action.success ?? []).some(c => c.kind === 'assert'
      && c.call.name === 'willing' && c.call.args[0] === r.action.speaker));
    const telling = rows.filter(r => (r.action.success ?? []).some(c => c.kind === 'assert' && c.call.name === 'knows'
      && leads.has(c.call.args[1] ?? '')));
    // And a thing the company can say only because it learned it, that would move whoever hears it (CL-31: Telling).
    const knowing = Knowing.of(campaign), swaying = rows.filter(r => knowing.sways(r.action));
    // And news it brings them (DR-416: a trader's word against a witness's had stood under "Something else…").
    const news = rows.filter(r => knowing.brings(r.action));
    return new Set([...bearing, ...[...joining, ...telling, ...swaying, ...news].map(r => r.choice.id), ...sought]);
  }
  // The questions of who would come along, asked while the company is short of hands, by what asking does (seeksHands).
  private static hands(rows: FrameRows): string[] {
    return rows.filter(r => (r.action.success ?? []).some(c => c.kind === 'assert' && c.call.name === 'seeksHands'))
      .map(r => r.choice.id);
  }
  // The questions somebody kept to themselves till the company had been below (holdsTongue), now they may be asked, by
  // what asking one requires: let go of at the return with nothing said, on the page after they had not been seen.
  private static waited(rows: FrameRows): string[] {
    return rows.filter(r => this.keptBack(r.action.requires)).map(r => r.choice.id);
  }
  private static keptBack(p: Predicate | undefined): boolean {
    if (p?.kind === 'and' || p?.kind === 'or') { return this.keptBack(p.left) || this.keptBack(p.right); }
    return p?.kind === 'not' && this.tongue(p.value);
  }
  private static tongue(p: Predicate): boolean {
    return p.kind === 'and' ? this.tongue(p.left) || this.tongue(p.right) : p.kind === 'call' && p.name === 'holdsTongue';
  }
  // The questions that make an aim of a lead (see asked), by id: the talk leads with them (TalkFocus).
  static sought(campaign: CampaignView, rows: FrameRows = PlayerFrame.of(campaign).spoken): string[] {
    return rows.length ? this.asked(campaign, rows, campaign.playerActor ?? 'party').map(r => r.choice.id) : [];
  }
  // A question that makes an aim of a lead: put to someone a thing the company knows names ("Ask Holgar at the
  // salt-house for the key", on the notice), and by its doing giving an aim the company does not hold. The notice's
  // jobs are leads, not aims (HP-01), and asking their giver is what the company came for (CL-25).
  private static asked(campaign: CampaignView, rows: FrameRows, actor: string) {
    const w = campaign.world, named = new Set<string>(), byId = EntityIndex.of(campaign.module.entities).byId;
    for (const r of w.related('knows', actor)) {
      const text = byId.get(r.args[1]!)?.name ?? '';
      ObservationText.map(text, () => '', id => { named.add(id); return ''; });
    }
    return this.aiming(campaign, rows.filter(r => named.has(r.action.speaker!)));
  }
  // Those of the questions open to the company whose asking would give it an aim it does not hold.
  private static aiming(campaign: CampaignView, rows: FrameRows) {
    if (!rows.length) { return rows; }
    const idle = this.idle(campaign);
    return rows.filter(r => this.begun(idle, r.action.success ?? []));
  }
  // The questions raised by what the company learned as it came where it stands (CompanyRecall.met), each by its row
  // and by whom it is put to: open to it now, resting on what it was told there, and by its asking giving it an aim.
  // "Colin Brook's party is not up", said Alarion, and of eight led lives none was shown a row to ask after him
  // (OR-12177). What each open here rests on, never what every question of the world does (some 2,500 of them, 5 to 10
  // ms at every coming that taught something: OR-13111).
  static raised(campaign: CampaignView, learned: readonly string[]): string[] {
    if (!learned.length) { return []; }
    const acts = ActIndex.of(campaign.module.actions);
    return this.aiming(campaign, PlayerFrame.of(campaign).spoken.filter(r => {
      const asked = acts.get(r.action.schema);
      return !!asked?.speaker && AskedAbout.facts(asked).some(f => learned.includes(f));
    })).flatMap(r => [r.choice.id, r.action.speaker!]);
  }
  private static idle(campaign: CampaignView): Idle {
    const w = campaign.world;
    return { w, aims: (campaign.module.objectives ?? []).filter(o => !w.test(o.when)) };
  }
  // The aim asking it would make. By what it does, not what it tells: taking on work (the merchant's job given), never
  // hearing of a place, which a rumour's aim arises from (the old kingdom's hook, asked of the same merchant).
  private static begun({ w, aims }: Idle, success: Change[]): Objective | undefined {
    const changes = success.filter(c => (c.kind === 'assert' || c.kind === 'retract')
      && !Outcome.learnt.has(c.call.name));
    if (!changes.length) { return undefined; }
    const after = w.apply(changes);
    return aims.find(o => after.test(o.when));
  }
  // A talk led for the question a lead sent the company to ask (Affordances, OR-199) is held for the aim that asking
  // would make, and says so, as one held for an aim already taken up does (Undertakings.heldFor).
  static heldFor(campaign: CampaignView, acts: Promoted[]): Promoted[] {
    if (!acts.some(a => a.why === 'held' && !a.aim && a.for)) { return acts; }
    const rows = PlayerFrame.of(campaign).spoken, idle = this.idle(campaign);
    return acts.map(a => {
      const row = a.why === 'held' && !a.aim ? rows.find(r => r.choice.id === a.for) : undefined;
      const aim = row && this.begun(idle, row.action.success ?? [])?.id;
      return aim ? { ...a, aim } : a;
    });
  }
  static shown(campaign: CampaignView, frame = PlayerFrame.of(campaign)):
    { weighty?: string[]; sought?: string[]; leading?: string[] } {
    const rows = frame.spoken, sought = this.sought(campaign, rows), waited = this.waited(rows);
    const weighty = [...new Set([...this.of(campaign, rows, sought), ...waited])];
    const leading = [...waited, ...this.hands(rows)];
    return { ...weighty.length ? { weighty } : {}, ...sought.length ? { sought } : {},
      ...leading.length ? { leading } : {} };
  }
}
