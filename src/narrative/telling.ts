import type { CampaignView } from '../campaign-view';
import { type CampaignEvent, SpellActs } from '../record';
import { Happenings, type Happening } from './happening';
import { Voice, type VoiceLine } from './voice';
import { VoiceContext } from './voice-context';
import { Editor } from './editor';
import { Journeys } from './journeys';
import { Days } from './days'; import { Answers } from './answers';
import { NightSkies } from './night-skies';
import { RuleWords } from './rule-words';
import { Acting } from './acting';
import { SecondPerson, ModuleWriter, ObservationText, EntityIndex, Delta, type Call } from 'kyr-lang';

export type Voiced = NonNullable<CampaignEvent['voiced']>[number];
// What the company is told of what a command made happen, in the voice tables' words: chosen for the moment, never
// the same line twice while there are others that fit, and never more than a few at once. A person's own words for
// the moment (Joins, Leaves, Greets, in Kyr) are said instead, the first time.
export class Telling {
  static readonly priority: Record<string, number> = { turn: 0, feat: 1, join: 1, part: 1, object: 2, pet: 2, greet: 3,
    address: 3, farewell: 4 };
  static readonly most = 3;
  private static readonly asks: ReadonlySet<string> = new Set(['address', 'farewell']);
  static readonly turns = '{Actor} turns to you.';
  // Of one with none of the tables' words (noWords), who may be dying: a boy under a stone of a broken wall had turned.
  static readonly looks = '{Actor} looks at you.';
  static readonly authored: Record<string, string> = { join: 'joining', part: 'parting', greet: 'greeting',
    address: 'greeting', farewell: 'farewelling' };
  // unsaid: the world's words held back as heard lately (RuleWords.tell), which nobody has just said.
  static tell(campaign: CampaignView, event: CampaignEvent, unsaid: string[] = []): Voiced[] {
    const company = campaign.playerActor ?? 'party', past = campaign.history.filter(e => e !== event)
      .flatMap(e => e.voiced ?? []);
    const used = Editor.recency(past.map(v => v.id));
    const pairs = new Set(past.flatMap(v => [`${v.kind}:${v.actor ?? ''}`, `${v.id}:${v.actor ?? ''}`]));
    const petted = new Set(past.filter(v => v.kind === 'pet' || v.kind === 'greet').map(v => v.actor ?? ''));
    // What the world has already said in its own words (a rule's parting, a creature's warning) is not said again; and
    // someone brought home is not told to have left.
    const said = (event.perceptions ?? []).filter(p => p.kind === 'event').map(p => p.text).join(' ');
    const delta = campaign.changed(event);
    const home = new Set<string | undefined>(Delta.facts(delta, 'cameHome').map(a => a.join(', '))
      .filter(Boolean));
    // In a conversation only the one spoken with greets: a dog coming to see who you are is told after it, with what is
    // done next (OR-149: Patch had barked inside Owain's greeting).
    const action = campaign.operator(event.action), talking = !!action?.topic || action?.schema === 'talk_to';
    const happenings = [...this.feat(campaign, event),
      ...Happenings.read({ action: event.action, delta }, company, petted, action),
      ...talking ? [] : Telling.deferred(campaign, event, company, petted)]
      .filter(h => !talking || h.kind !== 'greet' || h.actor === Telling.spokenTo(campaign, event))
      .filter(h => this.priority[h.kind] !== undefined)
      // Nor does whoever has just answered greet the company after it (OR-14094: Samwise had told it of the short
      // bushel, and then met it as a stranger), nor one who spoke within the hour take being asked something as being
      // spoken to again: they answer it (a talk is over with its last answer: OR-13285. "'Again,' says Finnan, as a
      // thing noted" had followed one).
      .filter(h => !['address', 'greet'].includes(h.kind) || !action?.topic || !event.response
        || h.actor !== Telling.spokenTo(campaign, event))
      .filter(h => h.kind !== 'address' || !action?.topic
        || !(Telling.lately(campaign, event, h.actor) || this.wordless(campaign, h.actor ?? '')))
      .filter(h => !(h.kind === 'part' && home.has(h.actor)))
      // Their question left unanswered is remarked on (take_leave). A talk over any other way is told by what they say
      // of their own as it is, and by nothing where they come along, or in a fight (OR-13285).
      .filter(h => h.kind !== 'farewell' || action?.schema === 'take_leave' || (!event.combat.length
        && this.words(campaign, 'farewelling', h.actor ?? '').length > 0 && !VoiceContext.along(campaign, h.actor ?? '', company)))
      // The dead and the senseless say nothing at all.
      .filter(h => !h.actor || !this.silent(campaign, h.actor))
      .filter(h => !(['turn', 'object', 'part'].includes(h.kind) && this.named(campaign, said, h.actor ?? '')))
      // What was held from a conversation is told after what this command brought.
      .sort((a, b) => Number(a.command !== event.action) - Number(b.command !== event.action)
        || this.priority[a.kind]! - this.priority[b.kind]!)
      // Three dogs and a cat coming to see who you are is one of them doing it: the rest have greeted too, unsaid.
      .filter((h, i, all) => h.kind !== 'greet' || all.findIndex(x => x.kind === 'greet') === i).slice(0, this.most);
    const greeting = happenings.filter(h => h.kind === 'greet' || h.kind === 'address').map(h => h.actor ?? '');
    for (const pair of greeting.length ? this.met(campaign, event, company, greeting) : []) { pairs.add(pair); }
    // A way across country is told as it goes, before anything that happened at its end.
    // And a wait come to first light or dark, by the sky and where it is waited out (see Days).
    // And the night sky, watched for its own sake (see NightSkies).
    // And an answer, as given again where it is (see Answers).
    const asking = new Set(RuleWords.askers(campaign.module, event.perceptions).values());
    const spoke = RuleWords.speakers({ ...event, unsaid });
    const told: Voiced[] = [...Journeys.tell(campaign, event, used), ...Days.tell(campaign, event, used),
      ...NightSkies.tell(campaign, event, used), ...Answers.tell(campaign, event, used)];
    // Said of whoever did the act for the company, where the one who plays lies senseless (OR-12803).
    const by = Acting.did(campaign, event);
    for (const h of happenings) {
      const said = this.say(campaign, h, { used, pairs, asking, spoke,
        key: `${campaign.readout.seed}:${event.elapsed}:${h.kind}:${h.actor ?? ''}` });
      if (!said) { continue; }
      told.push(by ? { ...said, text: SecondPerson.other(said.text, by) } : said);
      Editor.said(used, said.id);
    }
    return told;
  }
  private static talking(campaign: CampaignView, action: string): boolean {
    const op = campaign.operator(action);
    return !!op?.topic || op?.schema === 'talk_to';
  }
  private static lately(campaign: CampaignView, event: CampaignEvent, actor?: string): boolean {
    return campaign.history.some(e => e !== event && !!actor && e.speaker === actor && event.elapsed - e.elapsed < 6);
  }
  private static spokenTo(campaign: CampaignView, event: CampaignEvent): string | undefined {
    const op = campaign.operator(event.action);
    return op?.topic ? event.speaker : op?.bindings?.person;
  }
  // What greeted the company while it was talking and was held for after: from the conversation's acts just before.
  private static deferred(campaign: CampaignView, event: CampaignEvent, company: string, petted: Set<string>):
    Happening[] {
    // The history as it was before this command (it may hold a copy of it already).
    const past = campaign.history.filter(e => e !== event
      && !(e.action === event.action && e.elapsed === event.elapsed));
    const held: Happening[] = [];
    for (let i = past.length - 1; i >= 0 && Telling.talking(campaign, past[i]!.action); i--) {
      const to = Telling.spokenTo(campaign, past[i]!);
      const done = { action: past[i]!.action, delta: campaign.changed(past[i]!) };
      held.push(...Happenings.read(done, company, petted).filter(h => h.kind === 'greet' && h.actor !== to
        && campaign.world.one('at', h.actor ?? '') === campaign.world.one('at', company)));
    }
    return held;
  }
  // A thing changed by a skill (Change … needing lockwork): the act told as it is, before what it came to (the blind
  // playtest, 13 November: BP-06). Which skill, of those it needs, is the first that is one.
  private static feat(campaign: CampaignView, event: CampaignEvent): Happening[] {
    const how = event.lineage?.bound?.how;
    const w = campaign.world;
    if (!how || event.result !== 'success' || !w.declares('needs')) { return []; }
    const byId = EntityIndex.of(w.module.entities).byId, needs = w.related('needs').filter(r => r.args[0] === how);
    // A tool the company carries, of those it could be done with, is what did it, and is told: a wheel freed "by
    // shoulder" while Tam carried the iron bar a notebook said would free it (OR-10195; impatient-presser-v3-1, P145).
    const tool = w.declares('carriesKind') ? needs.find(r => Telling.tools.has(r.args[1]!)
      && w.test(ModuleWriter.call('carriesKind', campaign.playerActor ?? 'party', r.args[1]!))) : undefined;
    if (tool) { return [{ kind: 'feat', object: tool.args[1]!, command: event.action }]; }
    const skill = needs.find(r => byId.get(r.args[1]!)?.type === 'capability');
    if (!skill) { return []; }
    // With a spell (SpellActs), whoever cast it did it; one the spell itself did is told as the cast, no hand's work.
    const cast = SpellActs.read(event.action)?.cast;
    if (cast?.tried) { return []; }
    const by = cast ? this.other(campaign, cast.caster) : this.featBy(campaign, skill.args[1]!);
    return [{ kind: 'feat', object: skill.args[1]!, command: event.action, ...by ? { actor: by } : {} }];
  }
  // The tools a feat is told by, where the company carries one (data/voice/feat.json's lines for them).
  static readonly tools: ReadonlySet<string> = new Set(['crowbar']);
  // Who of the company did it: the one who plays where they bring the skill (or nobody does: a thing carried, a skill
  // granted); else the companion who brings it, told as theirs. The tinker's daughter picked the corn-store's lock and
  // it was told "You take your time over it, by feel" (cold play 9, GR-19).
  // Only the company's own: anyone in the world may bring a skill (a hand waiting on a ledge to be hired), and the
  // first who did had been told as the one who heaved ("Samwise sets their shoulder to it": cold plays 1 and 3, 25
  // November).
  private static featBy(campaign: CampaignView, skill: string): string | undefined {
    if (!campaign.world.relates('brings')) { return undefined; }
    const company = campaign.playerActor ?? 'party', world = campaign.world;
    const bringing = world.related('brings').filter(r => r.args[1] === skill).map(r => r.args[0]!)
      .filter(m => world.test(ModuleWriter.call('memberOf', m, company)));
    return bringing.some(m => !this.other(campaign, m)) ? undefined : bringing[0];
  }
  // One of the company, where it is not the one who plays.
  private static other(campaign: CampaignView, member: string): string | undefined {
    const lead = campaign.readout.partyIds[0];
    return campaign.module.entities.find(e => e.creatureId === lead)?.id === member ? undefined : member;
  }
  // Whoever the company has had to do with before, as the moment of a greeting reads it: met, where it has been
  // followed by them, travelled with them or spoken to them; heard, where they have only greeted it, or come to be
  // known as they put in a word of their own (Thea from the fire, who had then said "A new face": OR-10824; and then
  // "Back again!", at the first word said to them: OR-11562). Someone met again is greeted as one met again (Hern, who
  // had walked a day with the company, greeted it as a stranger: A Winter in Carth's friction 7), and so is one who has
  // said they will have nothing to do with it (the castellan, her door-ward cut down, had bid it be at home: OR-12681).
  private static met(campaign: CampaignView, event: CampaignEvent, company: string, actors: string[]): string[] {
    const ties: Record<string, 'met' | 'heard'> = { following: 'met', travelsWith: 'met', addressed: 'met',
      refusesService: 'met', greeted: 'heard', acquainted: 'heard' }, whom = new Set(actors);
    const before = campaign.history.filter(e => e !== event);
    const known = new Set(before.flatMap(e => campaign.changed(e).changes.flatMap(c => c.sign === '+'
      && ties[c.name] && c.value === undefined && c.args.length === 2 && c.args[1] === company
      && whom.has(c.args[0]!) ? [`${ties[c.name]!}:${c.args[0]!}`] : [])));
    // Heard too is whoever has told it something, unasked, since it came where it stands: the shrine's keeper, who had
    // thanked a ranger for the quiet under her floor, had then told her "You'll have your own church, out there", as to
    // a stranger (returner-v3-3, P50 and P51; OR-12253).
    const came = before.findLastIndex(e => campaign.changed(e).changes.some(c => c.sign === '+' && c.name === 'at'
      && c.args[0] === company));
    const told = before.slice(Math.max(0, came)).flatMap(e => campaign.changed(e).changes.flatMap(c => c.sign === '+'
      && c.name === 'toldBy' && c.args[0] === company && whom.has(c.args[1]!) ? [`heard:${c.args[1]!}`] : []));
    // Or has already answered something put to them: Gek, who gave her job and her key to a question asked before any
    // greeting, had then said "I don't know you" (cold play 5, CL-36).
    const answered = new Set(before.map(e => e.speaker).filter((x): x is string => !!x));
    return [...known, ...told, ...actors.filter(a => answered.has(a)).map(a => `met:${a}`)];
  }
  // Whoever has nobody in them still standing (a sergeant cut down, a band all fallen). Not a group gone into the
  // company: a recruit's own band is done with when they join, and they say so.
  private static silent(campaign: CampaignView, actor: string): boolean {
    const ids = campaign.readout.inhabitants?.[actor] ?? [];
    return ids.length > 0 && ids.every(id => (campaign.readout.creatures.find(c => c.id === id)?.state.hp ?? 1) <= 0);
  }
  private static wordless(campaign: CampaignView, actor: string): boolean {
    return ['noWords', 'dying'].some(of => this.words(campaign, of, actor).length > 0);
  }
  // Someone's own words with whoever they name in them as the company would call them ("'Evening,' says {tibb}." had
  // been said with the id in it: the Book of Faces' BOF-35); the voice's own words ({Name}, {they}) are left to it.
  private static filled(campaign: CampaignView, words: string): string {
    const ids = EntityIndex.of(campaign.world.module.entities).byId;
    return words.replace(/\{([a-z][a-z0-9_]*)\}/g, (all, id: string) => ids.has(id)
      ? ObservationText.label(campaign.world, id) : all);
  }
  private static say(campaign: CampaignView, h: Happening,
    memory: { used: Set<string>; pairs: Set<string>; key: string; asking?: ReadonlySet<string>;
      spoke?: ReadonlySet<string> }): Voiced | undefined {
    // Someone with a question of theirs unanswered asks it again as the company turns to them again, before any other
    // greeting, or remarks on it as it takes its leave (OR-10821). Not the one they have just put.
    const actor = h.actor ?? '', question = Telling.asks.has(h.kind) && !memory.asking?.has(actor)
      ? RuleWords.asked(campaign, actor, h.kind === 'farewell') : undefined;
    const context: Record<string, string> = { ...VoiceContext.of(campaign, h, memory.pairs), ...question ? { asking: 'yes' } : {} };
    const speaking = { actor: VoiceContext.introduced(campaign, actor, this.called(campaign, actor), context.moment), pronoun: context.pronoun, values: { question: question ?? '' },
      many: (campaign.readout.inhabitants?.[actor]?.length ?? 1) > 1 };
    // Words said only while something holds (Leaves "…" when …) are not said, nor any others, when they do not; of
    // several, the first that holds (Greets "…" when it is day, Greets "…" when it is night: the Book of Faces'
    // BOF-03).
    const mine = this.authored[h.kind] && !(question && h.kind !== 'farewell') ? this.words(campaign, this.authored[h.kind]!, actor) : [];
    const own = this.holding(campaign, mine);
    // But whoever is spoken to, none of whose words holds, turns to the company, as one with no more to say does: a
    // press of "Talk to Ann" had told nothing at all (Tethys's papercut 6, OR-12297).
    // And one of whom the world says that they have none of the tables' words (noWords, dying):
    // Hal, under a stone in the vault, had said "Now then! A new face!" to whoever found him. Nor do they greet.
    const quiet = this.wordless(campaign, actor), wordless = !own && !question && quiet;
    const turns = quiet ? this.looks : this.turns;
    if (wordless && h.kind === 'greet') { return undefined; }
    const turned = h.kind === 'address' && (mine.length > 0 || wordless);
    if (mine.length && !own && !turned) { return undefined; }
    // One who greets the company with a question of their own (RuleWords.askers) is not given the tables' greeting
    // before it: "'Now then! A new face. What can I do for you?'" had followed "'What brings you up to the woods?'".
    // Nor one who has just spoken (a line of the world's `said by` them): "'Yes?' says Eamon" had followed "'Work?'".
    if (!own && !question && (h.kind === 'greet' || h.kind === 'address')
      && [memory.asking, memory.spoke].some(s => s?.has(actor))) { return undefined; }
    // A farewell of their own is theirs every time; a joining or a parting the first time, and after it, nothing from
    // the tables in another voice (the Grand Tour's 12: a second joining in the tables' words).
    if (own && (context.moment !== 'again' || h.kind === 'farewell')) {
      return this.own(campaign, h, own, speaking);
    }
    if (own && (h.kind === 'join' || h.kind === 'part')) { return undefined; }
    // Someone with their own words of greeting is not given the tables' afterwards: Tessary's corporal and its Factor
    // both said "Back for more of my wisdom", seven manners shared by thirty people (W18). Their own for a return
    // (Greets again) are said instead, if they have them: of several, the first whose when holds (R57).
    if (!question && (h.kind === 'greet' || h.kind === 'address')) {
      const again = context.moment === 'again'
        ? this.returning(campaign, actor, w => memory.pairs.has(`own:${w}:${actor}`)) : undefined;
      if (again) { return this.own(campaign, h, again, speaking); }
      // With no words of their own for a return, they turn to the company, and that is said: "Talk to your cousin" had
      // printed nothing at all (cold play 6, CL-54).
      if (own || turned) { return { id: 'own-again', kind: h.kind, actor, text: Voice.render(turns, speaking) }; }
    }
    // Of many, only what can be said of many, and of one nothing said of one of them (see Voice.fits); of a beast,
    // nothing it would have to say (Fair Weather's 4: a dog that followed a second time said "'For a while, then.'").
    const beast = !!VoiceContext.species(campaign, actor ?? '');
    const lines = (h.kind === 'address' ? Voice.tiers(h.kind, context).flat() : Voice.fitting(h.kind, context))
      .filter(l => Voice.fits(l, speaking.many, beast));
    const line = h.kind === 'address' ? this.address(lines, actor, memory) : this.choose(lines, memory.key, memory.used);
    if (!line && h.kind === 'address') {
      return { id: 'own-again', kind: h.kind, actor, text: Voice.render(turns, speaking) };
    }
    return line && { id: line.id, kind: h.kind, actor, ...line.speech ? { delivery: 'speech' } : {},
      text: Voice.render(line.text, speaking) };
  }
  // Someone's own words, as written (an entity's name), told as theirs.
  private static own(campaign: CampaignView, h: Happening, words: string,
    speaking: Parameters<typeof Voice.render>[1]): Voiced {
    const text = EntityIndex.of(campaign.module.entities).byId.get(words)?.name ?? '';
    return { id: `own:${words}`, kind: h.kind, actor: h.actor ?? '', delivery: 'prose',
      text: Voice.render(this.filled(campaign, text), speaking) };
  }
  // How someone takes being spoken to, never twice in the same words from one speaker (OR-11380): the closest line the
  // company has not heard from anybody; then, all heard, the one heard longest ago that this one has not said; then
  // none, and they only turn to the company. What the closest line is said for (a captive's bonds, a mother, a grief)
  // the rest are said for too, so that running out of a captive's words never has them work on. A voice in the dark,
  // who cannot be seen to turn, and a question still unanswered are said again.
  private static address(lines: VoiceLine[], actor: string,
    memory: { used: Set<string>; pairs: Set<string>; key: string }): VoiceLine | undefined {
    const first = lines[0]?.when ?? {}, why = Object.keys(Voice.weights).filter(k => k in first);
    const fit = lines.filter(l => why.every(k => l.when?.[k]));
    const open = fit.find(l => !memory.used.has(l.id));
    if (open) {
      const close = Voice.closeness(open);
      return this.choose(fit.filter(l => Voice.closeness(l) === close), memory.key, memory.used);
    }
    const unsaid = fit.filter(l => !memory.pairs.has(`${l.id}:${actor}`));
    return this.choose(unsaid.length || !(first.sight || first.asking) ? unsaid : fit, memory.key, memory.used);
  }
  // Someone's own words of a kind (greeting, regreeting, parting …), in the order written, and of them the first that
  // holds: those written for a moment (when …) before the one for every other, wherever that stands. Fourteen greetings
  // of the first town, for what the company had changed there, had stood after it and were never said (OR-12343).
  private static words(campaign: CampaignView, relation: string, actor: string): string[] {
    return campaign.world.module.relations.some(r => r.name === relation)
      ? campaign.world.related(relation).filter(r => r.args[0] === actor).map(r => r.args[1]!) : [];
  }
  private static holding(campaign: CampaignView, words: string[]): string | undefined {
    return words.find(w => this.timely(campaign, w) && campaign.world.test(ModuleWriter.call(`${w}_when`)))
      ?? words.find(w => !this.timely(campaign, w));
  }
  // What someone met before says of their own as the company turns to them again: their words for a return, where some
  // hold; else what they would say now that something has changed, where they have not said it yet (said): a boy whose
  // hero had killed the wolf since "turned to you" (returner-v3-1, P150; OR-12343).
  private static returning(campaign: CampaignView, actor: string, said: (words: string) => boolean):
    string | undefined {
    const again = this.holding(campaign, this.words(campaign, 'regreeting', actor));
    const own = again ? undefined : this.holding(campaign, this.words(campaign, 'greeting', actor));
    return again ?? (own && this.timely(campaign, own) && !said(own) ? own : undefined);
  }
  // What those words wait on, where they were written for a change and are not said yet (Anew, OR-12411): none while a
  // question of theirs waits to be answered, which they put again instead.
  static changed(campaign: CampaignView, actor: string, said: (words: string) => boolean): Call | undefined {
    const words = this.returning(campaign, actor, said);
    return words && this.timely(campaign, words) && !said(words) && !RuleWords.asked(campaign, actor)
      ? ModuleWriter.call(`${words}_when`) : undefined;
  }
  private static timely(campaign: CampaignView, words: string): boolean {
    return campaign.world.module.queries.some(q => q.name === `${words}_when`);
  }
  static choose(lines: VoiceLine[], key: string, used: Set<string>): VoiceLine | undefined {
    return Editor.choose(lines, key, used);
  }
  // One's own mother or father is "your mother" in what is said of them, not her name: "'What is it?' says Jassin
  // Galanodel" was said of the mother of one come home (play 10). Choices keep the name ("Talk to Maudie").
  // Whether the world's own words name them, by their name or its first word (a scene says "Aled", not "Aled Hale"):
  // its parting is theirs, and the voice's is not said beside it (the oubliette's yard had Aled's "You know where to
  // find me" told before the fight that freed his mill, the scene's "Aled cuts the noose down … and stays by his mill"
  // after it: the owner, 13 December).
  private static named(campaign: CampaignView, said: string, id: string): boolean {
    const name = this.called(campaign, id), first = name.split(' ')[0] ?? '';
    return !!name && (said.includes(name) || (/^[A-Z]\w{2,}$/.test(first) && new RegExp(`\\b${first}\\b`).test(said)));
  }
  static called(campaign: CampaignView, id: string): string {
    const w = campaign.world, kin = w.relates('kinship') ? w.one('kinship', id) : undefined;
    const word = kin && campaign.module.entities.find(e => e.id === kin)?.name;
    // As far as the comma where a name runs on past one: "Bran ap Ifor, the Brynach lead-drover, let out of the
    // customs-house turns to you" (OR-8011).
    return word && /\b(mother|father|grandmother|grandfather)$/.test(word) ? word : Editor.called(campaign, id).split(',')[0]!;
  }

}
