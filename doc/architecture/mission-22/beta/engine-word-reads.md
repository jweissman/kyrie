# The engine's reads of words: a census (OR-9547)

The owner's architecture review of 24 December (asks/2026-12-24-arch-review.md, §4): "The page reads no semantic
meaning from words now. The engine still has roughly 25 suspected cases, and OR-9547 does not yet have its required
complete census. First build that census and classify each match." This is that census, taken on commanded-1224 (24
December), with one family moved as a sample. Nothing else is migrated yet.

## How it is taken

`bun scripts/engine-word-reads.ts` reads every line of src/presentation, src/narrative, src/frame and src/ui with the
page's census's own patterns (test/small/text-inference-ratchet: a regex or a startsWith, endsWith, includes, match,
search or indexOf over a label, a name, a text, a note and the like; and a startsWith or a pattern over an id, a
command or a choice), and names each match by its file and its own text (never its line number) in
scripts/engine-word-families.ts, with its family and why. test/small/engine-word-reads holds that every match is named,
that every name still matches a read, and that the semantic reads only fall (ratchets.json's
`engine-word-reads.semantic`, written by `bun scripts/ratchets.ts update`). `--list` prints every read with its class;
`--doc` prints the tables below.

The classes, as the review gives them, and two named outside them:

- **semantic**: something of play decided from words, a name or an id's spelling, where the layer that knows it could
  say it in a field. These are the reads to migrate, family by family.
- **formatting**: grammatical formatting only (an article, a case, a stop, agreement; the engine's own words cut or
  joined for saying). Nothing of play is decided by it.
- **diagnostics**: deliberately about words (the voice tables' review, the prose lint, whether words are readable).
- **catalog**: a domain's classification by its own catalog's or data's words, read where that catalog is the
  authority (an emblem by a thing's word, the scene kinds' words, a view's fit by its rule's pattern).
- **protocol** (outside the four): the engine's own grammar of requests and row ids (travel:, follow:, focus:, view:,
  a row under its way's id), read in the layer that writes it. They are representational coupling of the kind
  OR-9505 retires for the world's changes, not meaning read from words; ChoiceIds is their one reader on the page's
  side (OR-5200).
- **query** (outside the four): no read of words at all; the census's patterns catch them by shape (a world query by
  a relation's name, `world.test(ModuleWriter.call(...))`; a list of ids asked whether it holds one).

The lead's reading of 19 December (OR-5201's status) had found "about 25 decide something from words". The whole
census finds 82 semantic reads before the sample (77 after it): the lead's 25 were the reads of words proper; the
census also counts, as semantic, an act's kind read from its command's spelling (29) and a kind read from an id's
naming convention (32), which decide play from spelling exactly as a label read does.

## The sample: a value read back from words the engine made (own-words-back, 4 reads, emptied)

Each now reads the value itself, the deleted reading kept in test/small/engine-word-reads as the oracle the new one
is held equal to:

- a harm that grows with the caster's level, read from its words' "per" and "to" (BattleLines.harmOf): now
  `MechanicsText.scales(amount)`, from the amount's expression, equal over every damage amount of every ability
  (`Content.abilities`);
- a check whose failure is a fight, led only where its row said "· sure" or "· likely" (ChoiceFight.risky): now the
  odds themselves, `ChoiceWording.of(campaign, action)`, given to the grouping (`GroupingContext.odds`), equal over
  every odds, failed or not;
- a purchase's comparison read back from its label's "· better than your …" (TradeQuestion.ware): now `Act.versus` and
  `Choice.versus`, set where the label is worded (`PurchaseCompare.of`);
- a shelf's count read back from its note's "×n", and the twin found by its note's "for sale" (ScreenModel.stack):
  now counted as the rows are stacked (WaresStacked); the "for sale" read went with it (row-by-label, 5 -> 4).

## What the semantic families want

- **act-by-spelling** (29, 20 since delta-1224): the row's own `does` (the act's schema, already on Act) or a typed role, where a reader
  matches `/^sell_/`, `go(`, `talk_to(`, `bind_wounds(`, `field_spell(` and the like on a command. The largest and the
  most mechanical; the next to take.
- **kind-by-name** (32): a kind declared where it is made: the installation that owns an objective or an
  observation (`origin__`, `standing__`, `<module>__`), a news act (`_beyond_told_`, generated: data's), a place's
  role (inn, shrine: a role in Kyr, the language's), a spell of light (the catalog's), a level that rises.
- **speech-by-words** (6), **lines-by-words** (3): typed narration, OR-5203.
- **name-in-words** (3): a line's subjects carried with it.
- **row-by-label** (4): the row's own kind (SceneModel's said words, Buy from, Wait).

## The second: act-by-spelling where the act's kind is on the row (delta-1224, 9 reads, 29 -> 20)

An act's kind read from its command's spelling (`command.startsWith('talk_to(')`) now reads the row's own kind, its
action's schema (`Act.does`, `Choice.does`: ChoiceGrouping.withheld sets it from `row.action.schema`), with its
command still required where the spelling had required one (an act that cannot be done now has no command): a recruit
asked (CharacterSheet.asks), a light lit (ChoiceList: light_item, use_item, light_lamp), a band drawn out or a going
reckoned (Marks.dreaded and meets), a wound bound (Tending.binds), a way in (Affordances.inward) and a talk led within
(Doable). The two readings agree on every command the golden walk offers (413 commands, 120 of these kinds: go 73,
talk_to 42, recruit 2, light_item 3, among them), probed by wrapping ChoiceGrouping.withheld over the walk. Left
in the family: the reads on a Candidate (Promotion's, AimCare's, PileLead's, HeldLead's), which carries no kind yet;
the reads that take an act's argument from its command (put_in's box, bind_wounds' recipient, field_spell's
technique, a go's destination: wanting the typed role, Act.targets by name); the schema families read by a prefix
(sell_, look_closely, change_thing: wanting a kind the rules declare); and VoiceContext's bark cause by an action's
name.

## The third: what an act is done to, by its parameters' names (structure-1226, 13 reads, 20 -> 7)

A row now carries its action's bindings by parameter name (`Act.binds`, set by ChoiceGrouping.withheld from
`row.action.bindings`, carried onto Promotion's candidates and Offers' rows with `does`), so a reader asks for
`binds.fallen_one`, `binds.box` or `binds.technique` where it had cut them out of the command's spelling. Moved: a
wound bound's recipient (Tending), a field spell's caster, technique and recipient (Wards, Illumination), a box's acts
(Doable.boxed), a pile to take (PileLead), a rest with nothing to eat (AimCare), a dawn's wait (AimContinuity), a look
that is no meeting (Affordances.wonder), a talk's step (HeldLead), an authored change (Promotion), and a sale known by
its buyer, a typed role, not by `sell_` (Affordances' talk never led for a sale; AimLeads' coin by an action with a
buyer among its parameters), and a way sensed toward a companion by its exit's destination (Grounds). Semantic
68 -> 55, act-by-spelling 20 -> 7. Left: a sale read from an opener's leaf command (Promotion.inside), the map's go(
and travel: (MapRows: Doable's rows carry their command as does), and the bark's cause by its action's name
(VoiceContext, wanting the cause inferred from what the action does).

## The census

| class | reads |
|---|---|
| semantic | 159 |
| formatting | 131 |
| diagnostics | 39 |
| catalog | 34 |
| protocol | 199 |
| query | 34 |

### semantic: name-in-words (4)

whether words name someone, by a name found in them (Acquainted, GroundRules, Telling): wants the line's subjects carried with it

- src/presentation/acquainted.ts:25: `return words.includes(called) || called.split(' ').some(w => /^[A-Z][a-z]+$/.test(w)`
- src/presentation/acquainted.ts:26: `&& new RegExp('\\b${w}\\b').test(words));`
- src/presentation/ground-rules.ts:157: `const k = first.length > 2 ? this.view(at).knowledge.find(x => named.test(x.text)) : undefined;`
- src/narrative/telling.ts:215: `return !!name && (said.includes(name) || (/^[A-Z]\w{2,}$/.test(first) && new RegExp('\\b${first}\\b').test(sai`

### semantic: act-by-spelling (33)

which act a command is, or what kind (a purchase, a wait, a way), read from how its id begins (go(, buy_, /^camp/): wants the act's schema, or a kind its declaration gives

- src/presentation/action-presentation.ts:25: `encounter ? 'combat' : kind.startsWith('wait') ? 'wait' : kind === 'examine' ? 'investigate' : 'interact';`
- src/presentation/affordances.ts:221: `&& !/^(buy|sell)_/.test(r.schema.get(c.command!) ?? ''));`
- src/presentation/affordances.ts:611: `return (open.find(k => k.does === 'talk_to') ?? open.find(k => !/^(buy|sell)_/.test(k.does ?? '')))?.command;`
- src/presentation/aim-advances.ts:58: `return new Set(rows.filter(r => !r.action.movement && !/^(hold_here|call_on)$/.test(r.action.schema ?? '') && `
- src/presentation/aim-advances.ts:59: `&& wanted.has(r.action.bindings?.form ?? '')) || (!/^buy_/.test(r.action.schema ?? '')`
- src/presentation/aim-advances.ts:77: `if (!/^sell/.test(action.schema ?? '')) { return Acts.pays(action, actor); }`
- src/presentation/aim-continuity.ts:463: `&& !!c.command && !/^(go|risk)\(/.test(c.command) && !c.marks.some(m => this.grave.includes(m.kind))`
- src/presentation/arrival-attention.ts:114: `return frame.rows.filter(r => !/^(attack|go)\(/.test(r.choice.id) && (r.action.speaker === id`
- src/presentation/arrival-attention.ts:127: `const item = /^(take_item|take_out)\(/.test(r.choice.id) ? frame.bound.get(r.choice.id)?.[0] : undefined;`
- src/presentation/company-lodging.ts:17: `|| !w.relates('serviceOf') || [...schema.values()].some(k => k.startsWith('take_lodging'))) { return {}; }`
- src/presentation/company-recall.ts:116: `if (!/^wait\(/.test(event.action)) { r.stay++; }`
- src/presentation/deeds.ts:47: `if (/^camp\b/.test(e.action)) { t.camps++; }`
- src/presentation/engaged.ts:114: `private static going(a: Act): boolean { return /^(go|enter|leave|exit)\(/.test(a.command ?? ''); }`
- src/presentation/engaged.ts:118: `private static light(a: Act): boolean { return /^(light_item|equip_item)\(/.test(a.command ?? ''); }`
- src/presentation/ground-rules.ts:108: `const to = c.command && /^(?:go|travel)/.test(c.command) ? c.command : undefined;`
- src/presentation/leaving.ts:26: `if (does === 'take_leave' || does.startsWith('take_leave(') || /[#:](leave|back)$/.test(row.id)`
- src/presentation/led-unchosen.ts:36: `const k = c.for ?? c.command ?? c.choice, to = /^(?:go\([^,]+,([^)]+)\)|travel:(.+))$/.exec(k);`
- src/presentation/led-unchosen.ts:120: `static talked(event: CampaignEvent): boolean { return !!event.speaker || event.action.startsWith('take_leave('`
- src/presentation/map-earned.ts:20: `return !!command && this.acts.some(a => command.startsWith('${a}('));`
- src/presentation/narrator.ts:480: `const changing = /^change_thing/.test(action?.schema ?? ''), waiting = /^wait/.test(action?.schema ?? '');`
- src/presentation/offer.ts:249: `: /^(camp|rest)/.test(s) ? 'rest' : s === 'search' ? 'search' : s === 'eat' ? 'eat' : /light|kindle/.test(s) ?`
- src/presentation/offer.ts:250: `: /^(go|travel|walk|enter|leave|climb|descend)/.test(s) ? 'way' : 'act';`
- src/presentation/promotion.ts:305: `&& !/^(go|enter|travel)\(|^travel:/.test(c.command));`
- src/presentation/talk-focus.ts:79: `const sales = services.filter(c => !!c.does && /^(sell|appraise)(_|$)/.test(c.does));`
- src/presentation/tending.ts:51: `const [, kind, args = ''] = /^(field_spell|use_item)\((.*)\)$/.exec(act.command!) ?? [];`
- src/narrative/journeys.ts:20: `const m = /^go\(([^,]+),([^,]+),([^,]+),([^)]+)\)$/.exec(event.action), world = campaign.world;`
- src/narrative/journeys.ts:35: `&& /^go\(/.test(e.action) && e.action.split(',')[1] === way);`
- src/narrative/journeys.ts:127: `const last = before[i]!, [, , way, there, to] = /^go\(([^,]+),([^,]+),([^,]+),([^)]+)\)$/.exec(last.action) ??`
- src/frame/health-walk.ts:53: `&& !/^(view:|focus:|follow:|talk_to\()/.test(r.command)`
- src/frame/trade-use.ts:21: `const useful = sales.some(s => /^(sell_valuable|appraise)/.test(s.does ?? '')`
- src/ui/choice-grouping.ts:204: `if (/^sell/.test(action.schema ?? action.id) && b.ware && context.worn?.has(b.ware)) {`
- src/session/session-focus.ts:43: `return this.now.focus.kind === 'place' && seen && command.startsWith('talk_to(') ? FourAsks.after({ ...seen.gl`
- src/process/process-acts.ts:22: `...(near && added ? added : module.actions).filter(a => this.could(a, calls) || (coin && (/^sell/.test(a.id)`

### semantic: own-words-back (23)

a value the engine made read back from the words it was put in (an event's "level 3", the day in a date, a season, a member asleep, "your mother"): wants the value itself

- src/presentation/affordances.ts:226: `const word = s.note?.split(' · ')[0], ours = r.named.has(s.id) || (!!word?.startsWith('your ') && errand);`
- src/presentation/affordances.ts:306: `...answer ? { answer: answer.label } : {}, ...kin || named ? { kin: word?.startsWith('your ') ? word : 'your a`
- src/presentation/affordances.ts:307: `...held ? { held: word?.startsWith('your ') ? word : this.held(r) } : {}, companion: 'might come along',`
- src/presentation/attending.ts:61: `return s.stake && kin?.startsWith('your ') ? kin : s.name;`
- src/presentation/choice-list.ts:314: `const span = a.until ? /^7:00 a\.m\./.test(a.until) ? 'until morning' : 'until ${a.until}'`
- src/presentation/combat-presenter.ts:68: `return event.amount === undefined ? 'none' : what.startsWith('level ') ? 'level' : this.taken(event) ? 'taken'`
- src/presentation/combat-presenter.ts:69: `: event.amount === 1 && /^[A-Z][a-z]+( [a-z]+)*$/.test(what) ? 'one' : 'count';`
- src/presentation/combat-presenter.ts:80: `return event.amount === 1 && what !== 'experience' && /^(the|a|an) |\w['’]s /i.test(what);`
- src/presentation/combat-presenter.ts:87: `if (event.amount === undefined || !target || !/^experience(: [^.]+)?$/.test(what) || this.taken(event)) {`
- src/presentation/combat-presenter.ts:96: `if (event.amount !== 1 || what.startsWith('level ')) { return undefined; }`
- src/presentation/combat-presenter.ts:97: `if (what !== 'experience' && /^(the|a|an) |\w['’]s /i.test(what)) { return { who: target, what }; }`
- src/presentation/combat-presenter.ts:98: `if (/^[A-Z][a-z]+( [a-z]+)*$/.test(what)) { return { who: target, what: Words.article(what.toLowerCase()) }; }`
- src/presentation/combat-presenter.ts:103: `return (event.amount ?? 0) > 1 && /^[A-Z]/.test(what) ? Counted.plural('${what.charAt(0).toLowerCase()}${what.`
- src/presentation/line-moments.ts:121: `|| (e.type === 'gain' && (e.detail === 'experience' || /^(experience: |level )/.test(e.detail)))`
- src/presentation/line-moments.ts:157: `if (e.detail.startsWith('level ')) { return { levelled: { who, level: e.detail.slice(6), hp: String(e.amount) `
- src/presentation/moods.ts:28: `if (frame.screen.party.some(m => m.conditions.some(c => /asleep|resting/i.test(c)))) { return 'rest'; }`
- src/presentation/words.ts:36: `const day = Number(/^Day (\d+)/.exec(FictionalTime.at(elapsed))?.[1] ?? 1);`
- src/narrative/obituary.ts:147: `const n = Number(/^Day (\d+)/.exec(FictionalTime.at(elapsed))?.[1] ?? 1);`
- src/ui/scenery.ts:33: `const season = /; (\w+)$/.exec(screen.date?.long ?? '')?.[1];`
- src/ui/scenery.ts:64: `const season = /; (\w+)$/.exec(screen.date?.long ?? '')?.[1];`
- src/ui/scenery.ts:71: `const roofed = this.roofed(screen), season = /; (\w+)$/.exec(screen.date?.long ?? '')?.[1];`
- src/ui/scenery.ts:129: `const season = /; (\w+)$/.exec(screen.date?.long ?? '')?.[1];`
- src/campaign/body-consequences.ts:54: `+ (e.type === 'gain' && e.target === b.who && e.detail.startsWith('level ') ? e.amount ?? 0 : 0), 0);`

### semantic: kind-by-name (85)

a kind read from a name or an id's naming convention (an installed relation's <module>__, __shut, a tract's id, an epithet after a comma, inn and shrine, a level that rises): wants the kind declared where it is made

- src/presentation/aim-demand.ts:75: `return success.some(c => c.kind === 'assert' && c.call.name.replace(/^.*__/, '') === 'tolerates'`
- src/presentation/arrival-attention.ts:137: `&& c.call?.name.replace(/^.*__/, '') === 'willing'));`
- src/presentation/attention-reads.ts:71: `return (a.success ?? []).some(c => c.kind === 'assert' && c.call?.name.replace(/^.*__/, '') === 'willing');`
- src/presentation/carriers.ts:52: `const [x, y] = [a, b].map(k => k.split('__').pop()!);`
- src/presentation/carriers.ts:72: `const mass = kind ? world.number(ModuleWriter.call('mass', kind)) || Burden.mass(catalog, kind.split('__').pop`
- src/presentation/charge.ts:36: `const first = (screen.aims ?? []).filter(a => a.id.includes('__')).map(a => a.id.split('__')[0]!)`
- src/presentation/charge.ts:46: `|| !(screen.observed.some(o => o.id.startsWith('${Charge.origin}__')) || opening);`
- src/presentation/charge.ts:51: `return !!id && [...id.matchAll(/([A-Za-z0-9]+)__/g)].some(m => charge.has(m[1]!));`
- src/presentation/charge.ts:88: `return id === Charge.arrival ? 1 : id.startsWith('${Charge.origin}__') ? 0 : 2;`
- src/presentation/chart-model.ts:349: `return f ? { form: f.replace(/^.*__/, '').replace(/^land_/, '') } : {};`
- src/presentation/companions.ts:65: `&& c.call.name.replace(/^.*__/, '') === 'willing' && c.call.args[0] === o.speaker)) || this.enlists(o)));`
- src/presentation/company-senses.ts:76: `const theirs = world.related('dealerLeads').find(r => r.args[0] === id)?.args[1]?.replace(/^.*__/, '');`
- src/presentation/doable-journeys.ts:157: `const tract = land?.tracts && to.startsWith(land.tracts) ? Number(to.slice(land.tracts.length)) : undefined;`
- src/presentation/doable-journeys.ts:161: `return towns.find(t => id === t || id.startsWith('${t}_'));`
- src/presentation/forecast-cause.ts:97: `const lit = conditions.find(c => !then.has(c) && /lit$/.test(c));`
- src/presentation/glance-lines.ts:250: `const theirs = any ? def?.place === at.here : l.id.split('__')[0] === at.here.split('__')[0];`
- src/presentation/glance.ts:242: `&& c.call?.name.replace(/^.*__/, '') === 'willing' && c.call.args[0] === r.action.speaker)`
- src/presentation/item-known.ts:10: `const item = catalog.find(kind) ?? catalog.find(kind.split('__').pop()!);`
- src/presentation/item-known.ts:30: `if (use.effects.some(e => e.kind === 'apply' && /lit$/.test(e.status))) { return 'a light, burned in the using`
- src/presentation/knowing.ts:63: `.map(m => [/feature_(\w+)$/.exec(m.call.args[1] ?? '')?.[1] ?? '', m.value])) : {};`
- src/presentation/known-country.ts:129: `if (!names) { names = relations.filter(r => r.name.endsWith('__${end}')).map(r => r.name); had.by.set(end, nam`
- src/presentation/known-ways.ts:78: `const hearts = world.related('heartOf').filter(r => !r.args[0]!.endsWith('_q_green'))`
- src/presentation/known-ways.ts:80: `const towns = new Set(hearts.map(([t]) => t).filter(t => [...visited].some(v => v.startsWith('${t}_'))));`
- src/presentation/map-rows.ts:39: `return !!tracts && screen.place.id.startsWith(tracts) && /^\d+$/.test(screen.place.id.slice(tracts.length));`
- src/presentation/moods.ts:35: `if (/inn\b|tavern|taproom|alehouse/.test(words)) { return people.some(p => p.kind === 'person') ? 'inn' : 'hea`
- src/presentation/moods.ts:36: `if (/shrine|temple|chapel|church|sanctuary/.test(words)) { return 'shrine'; }`
- src/presentation/moods.ts:39: `if (below && /sing/.test(along)) { return 'hall'; }`
- src/presentation/moods.ts:43: `return /forest|wood/.test(terrain) ? 'woods' : /marsh|swamp|fen|bog/.test(terrain) ? 'marsh'`
- src/presentation/moods.ts:44: `: /mountain|hill|hold|peak/.test(terrain) ? 'hold' : 'wild';`
- src/presentation/narrator.ts:339: `&& s.args[0]!.endsWith('sky'));`
- src/presentation/overland.ts:77: `const cell = Number(/\d+$/.exec(id)?.[0] ?? NaN);`
- src/presentation/own-words.ts:30: `private static module(id: string): string | undefined { return /^([a-z0-9]+)__/.exec(id)?.[1]; }`
- src/presentation/prologue.ts:53: `return ContestedOpening.title(campaign) ?? campaign.module.entities.find(e => /(^|__)chapter$/.test(e.type))?.`
- src/presentation/prologue.ts:116: `if (a.command && !a.disabled && a.does?.startsWith(own) && !into.some(c => c.command === a.command)) {`
- src/presentation/quarters.ts:32: `return named ? [...at.own].find(q => q.endsWith('_q_${named}')) : undefined;`
- src/presentation/shut-ways.ts:11: `static once(id: string, o: Observation | undefined): boolean { return this.why(o) || /__shut$/.test(id); }`
- src/presentation/site-scale.ts:43: `if (e.space!.kind === 'level') { size.levels++; size.up ||= this.rising.test(e.name); }`
- src/presentation/spent.ts:39: `return this.tried.has(schema) || /^[a-z0-9]+__/.test(schema);`
- src/presentation/stories.ts:10: `const m = campaign.installations.find(i => !i.head && i.chapter && aim.startsWith('${i.id}__'));`
- src/presentation/talk-weight.ts:24: `&& c.call.name.replace(/^.*__/, '') === 'willing' && c.call.args[0] === r.action.speaker));`
- src/presentation/toasts.ts:64: `const coin = /(^|__)gold$/.test(id), many = Math.abs(x.n) || x.got;`
- src/presentation/told-consequences.ts:157: `return given ? [] : held.filter(c => c.kind === 'spent' && /(^|__)rations$/.test(c.of));`
- src/presentation/trade-model.ts:90: `const name = names.get(id) ?? id.replace(/^.*__/, '').replace(/_/g, ' ');`
- src/presentation/undertakings.ts:151: `for (const b of aims.filter(x => /_sought$/.test(x.id) && !x.followed)) {`
- src/presentation/undertakings.ts:157: `const host = work && aims.find(a => a !== b && !/_sought$/.test(a.id)`
- src/presentation/undertakings.ts:228: `const own = /^(\w+?)__/.exec(o.id)?.[1], opening = own && ContestedOpening.installed(campaign)?.id === own;`
- src/narrative/journeys.ts:65: `if (!/^link[^_]*__march$/.test(way)) { return undefined; }`
- src/narrative/journeys.ts:73: `const sky = campaign.world.related('state').find(r => /(^|__)sky$/.test(r.args[0]!))?.args[1]`
- src/narrative/journeys.ts:85: `return campaign.world.one('terrain', '${place.split('__')[0]}__region')?.replace(/^.*__/, '');`
- src/narrative/journeys.ts:148: `if (size && /_green$/.test(to)) { return [['journey-arrive', { size }]]; }`
- src/narrative/owed.ts:61: `const name = c.call.name.replace(/^.*__/, ''), [what, to] = c.call.args;`
- src/narrative/owed.ts:71: `return Valuable.is(world, thing) || (catalog.find((kind ?? thing).replace(/^.*__/, ''))?.value ?? 0) > 0;`
- src/narrative/rule-words.ts:78: `const id = p.id.split('@')[0]!, rule = id.endsWith('_put') ? module.rules?.find(r => r.id === id) : undefined;`
- src/narrative/telling.ts:220: `return word && /\b(mother|father|grandmother|grandfather)$/.test(word) ? word : Editor.called(campaign, id);`
- src/narrative/voice-context.ts:38: `...h.kind === 'feat' && h.object ? { capability: h.object.replace(/^.*__/, ''), by: h.actor ? 'companion' : 'y`
- src/narrative/voice-context.ts:101: `const mood = state && this.moods[state.replace(/^.*__/, '')];`
- src/narrative/voice-context.ts:109: `for (const c of actor.replace(/^.*__/, '')) { hash = (hash * 31 + c.charCodeAt(0)) >>> 0; }`
- src/ui/choice-grouping.ts:237: `if (!/^\w+__\w/.test(action.id)) { return {}; }`
- src/ui/entity-card.ts:108: `module: /^(.+?)__/.exec(entity.id)?.[1] ?? '(the base module)', ...at ? { at } : {}, facts, measures };`
- src/ui/scene-kinds.ts:58: `const mark = screen.region?.land?.marks.find(m => site.id.startsWith('${m.id}_'));`
- src/ui/scene-kinds.ts:96: `const own = parent && id.startsWith('${parent}_') ? id.slice(parent.length + 1) : id.split('__').pop()!;`
- src/ui/scenery.ts:32: `const terrain = screen.region?.terrain?.replace(/^.*__/, '') ?? '';`
- src/ui/scenery.ts:105: `const form = area?.form?.replace(/^land_/, ''), terrain = screen.region?.terrain?.replace(/^.*__/, '');`
- src/ui/screen-model.ts:47: `...sky ? { weather: Words.sky(daylight, sky.replace(/^.*__/, '').replace(/^weather_/, '')) } : {} };`
- src/ui/screen-model.ts:321: `&& !p.name.includes(', ') ? '${Content.race(catalog, member.raceId)?.name ?? member.raceId}' : undefined);`
- src/ui/skies.ts:12: `const skies = world.related('state').filter(r => /(^|__)sky$/.test(r.args[0]!));`
- src/ui/skies.ts:13: `const own = at?.split('__')[0];`
- src/ui/skies.ts:14: `return (skies.find(r => r.args[0] === '${own}__sky') ?? skies[0])?.args[1];`
- src/campaign/aftermath.ts:24: `const kept = world.module.relations.filter(r => (r.name === 'felled' || r.name.endsWith('__felled'))`
- src/campaign/creature-facts.ts:158: `if (plain.startsWith('temper_words_') && !words.has(plain)) { words.set(plain, e.id); }`
- src/campaign/engagement.ts:171: `return ['${foe}__arrives', '${foe}_wanders'].includes(perceived.split('@')[0]!);`
- src/campaign/environment.ts:41: `const fierce = /temper_(savage|obedient)$/.test(temper);`
- src/campaign/environment.ts:43: `const skittish = /temper_wary$/.test(temper);`
- src/campaign/fall-awaited.ts:82: `return this.read.includes(name) || name === 'felled' || name.endsWith('__felled');`
- src/campaign/persona-facts.ts:34: `return /station_(\w+)$/.exec(world.one('stationOf', company) ?? '')?.[1];`
- src/rules/advancement.ts:204: `const id = Traits.of(named) ? named : named.replace(/^\w*?__/, '');`
- src/rules/advancement.ts:247: `const n = ({ by_one: 1, by_two: 2, by_three: 3 } as Record<string, number>)[id.replace(/^.*__/, '')];`
- src/rules/checks.ts:46: `const found = Object.entries(this.difficulties).find(([k]) => id === k || id.endsWith('__${k}'));`
- src/rules/checks.ts:50: `static skill(id: string): string { return id.replace(/^.*__/, ''); }`
- src/rules/random-streams.ts:11: `const owner = installations.find(m => id.startsWith('${m.id}__'));`
- src/process/process-records.ts:15: `const own = id.includes('__') ? '${id.split('__')[0]}__' : '';`
- src/process/process-records.ts:17: `? own === '${r.names.installation}__'`
- src/process/process-records.ts:18: `: r.name.startsWith(own) || r.participants.some(p => p.id.startsWith(own)))));`
- src/process/process-standing.ts:20: `&& e.call.name.includes('__')) && this.stands(r, actor));`
- src/process/processes.ts:25: `return (campaign.module.objectives ?? []).filter(o => (!own || o.id.startsWith('${own}__'))`

### semantic: row-by-label (9)

SceneModel decides whether to keep the addressee in a short label by matching the words of the choice.

- src/presentation/doable.ts:405: `const words = /^Talk to (.+)$/.exec(talk)?.[1]?.split(' ') ?? [];`
- src/presentation/doable.ts:408: `.find(w => !/^(the|a|an)$/i.test(w) && question.startsWith('Ask ${w} '));`
- src/presentation/fight-begun.ts:25: `const fell = doing && /^(?:Attack|Fight) (.+)$/.exec(doing)?.[1];`
- src/presentation/fight-begun.ts:27: `return doing && !/^(Attack|Fight)\b/.test(doing) ? ['You ${doing.charAt(0).toLowerCase()}${doing.slice(1)}.'] `
- src/presentation/question-title.ts:20: `if (full.length <= this.room || !/^Ask /.test(question)) { return full; }`
- src/presentation/question-title.ts:21: `const who = talk && /^Talk to (.+)$/.exec(talk)?.[1];`
- src/presentation/question-title.ts:25: `const names = [who, Words.bare(who), 'the ${Words.bare(who)}', ...who.split(' ').filter(w => /^[A-Z]/.test(w))`
- src/presentation/question-title.ts:26: `const named = names.find(n => question.startsWith('Ask ${n} '));`
- src/presentation/scene.ts:117: `const asked = whom.test(c.label) ? c.label`

### semantic: said-by-words (4)

a line told or left out by the words of another, or by its own: wants what the line is of carried with it (OR-5203)

- src/presentation/narrator-words.ts:22: `return [...said].some(l => NarratorWords.flat(l).includes(fact)) || aims.some(a => a.startsWith(gist));`
- src/presentation/narrator.ts:457: `const { fromFacts: facts } = feedback, bare = voiced.length && (/^You do /.test(feedback.result ?? '')`
- src/presentation/narrator.ts:535: `? feedback.events.map(e => FictionalTime.prose(e.text)).find(e => result === e || result.endsWith(' ${e}')) : `
- src/campaign/engagement.ts:136: `const before = (first.perceptions ?? []).filter(p => p.kind === 'event' && !first.response?.includes(p.text)`

### semantic: speech-by-words (1)

quotation marks in mixed prose still decide the delivery of a response (OR-5203)

- src/presentation/spoken.ts:62: `if (!actor || !form || (form === 'prose' && !SpeechTurns.spans(Typography.curl(text)).some(s => s.quoted))) {`

### formatting: shaping (85)

the engine's own words shaped for saying: a stop added, a sentence's first, a label cut at its dash or colon, words joined, a phrase cut short, a price or a name not said twice, a template's blank filled; nothing of play is decided by it

### formatting: articles (17)

an article, a/an, a case or a possessive chosen for a name: grammar

### formatting: agreement (29)

a verb or a pronoun agreeing with its subject, a line chosen for its grammar: grammar

### diagnostics: word-review (21)

a review or a lint whose purpose is words (the voice tables' review, the prose lint, the asks' census, whether words are readable at all)

### diagnostics: script-steps (18)

a script's step matched with the row it names (Journey, which plays scripts and specs by the words on the page): finding words is its purpose, and no game reads it

### catalog: catalog-words (34)

a catalog's own words or a data rule's pattern, read where that catalog is the authority (an emblem by a thing's word, the scene kinds by their words, a view's fit by its rule's pattern, the voice tables' lines by their kind)

### protocol: row-ids (33)

a row's id under its way's or group's (<exit>/<key>), and the story's own mark: the engine's id hierarchy, read where it is made

### protocol: requests (70)

the engine's own request grammar (travel:, follow:, focus:page:, focus:ask:, view:, advance:, prepare:, exit:, ward:, light:, mend:, a fold's id), read in the layer that writes it

### protocol: command-grammar (7)

a command taken apart by its form, name(arguments), whatever its name

### protocol: kyr-syntax (46)

Kyr's own marks in what is being compiled: a variable's ?, a template's brace, a module's head in its source text; an author who changes one has written other Kyr, not other words

### protocol: typed-in (17)

something given from outside held to the form it must have, or refused: a save's name, a companion's, a file's extension, a number in a catalog, a condition a script gives

### protocol: namespace (26)

whose installation a thing is, by its namespace (<id>__), and a shared thing by having none: read in src/campaign alone, the layer that writes it (ModuleNamespace); anywhere else it is a kind by its name

### query: world-query (28)

a world query by a relation's name (world.test(ModuleWriter.call(…))), no read of words

### query: id-lists (6)

a list of ids asked whether it holds one (told.includes(id)) or where it stands in it, no read of words

## r5 speech ownership

Voice tables declare which lines contain speech. A beast cannot speak after a gesture.
A spoken cry can be kept without quotation marks. An unsigned event stays an event
and a deed such as answering the bell survives beside an answer. Combat uses the
declared warning, onslaught and plea relations. See the small specs one-or-many,
barks-hurt, said-by and act-speaker.

The original patterns count 47 semantic reads here, down from 53. The expanded
census counts 50. It includes three decisions in mixed prose that still depend on
quotation marks in Spoken, SaidBy and SceneTold. SpeechProse uses spans for lint.
OR-9547 remains open. The tables above include the later migrations. Run
`bun scripts/engine-word-reads.ts --doc` for the current inventory.

## Escaped command patterns (OR-10293)

Escaped heads such as `/^go\(/` now count in both tests and captures. The expanded
inventory starts at 61 semantic reads. The ledger keeps the original 50 under
`engine-word-reads.semantic` and the 11 newly visible reads under
`engine-word-reads.escaped`. Each falls independently. All eleven belong to
act-by-spelling. This closes the measurement gap. Their migration remains in OR-9547.

## Opponents on the road (OR-9547)

ArrivalAttention and AimDemand now share Knowing.threats. Both use the attack
schema and the opponent it binds. A renamed attack still stops travel and a row
that merely looks like one cannot do so. The toll road and arrival specs exercise
both consumers. The escaped count falls from 11 to 9, bringing the total to 59.

## Directions, trade and the cause of hostility (OR-9547)

The expanded count fell from 59 to 51 when steps, offers and trade began carrying
their own meaning. The runner follows a step by its destination. A sale hides
only the matching purchase at the same merchant. The small specs engine-word-reads,
compass-way-out and offer-four check these distinctions.

The count then fell to 47 (43 original and four escaped). The keeper remembers
the company that ran the toll. The narrator checks that fact, the owner who
objected or the target of combat or a spell. With no such evidence the narrator
leaves the reason unsaid. The toll-stops-once spec checks the unpaid crossing on
the page and the paid crossing in the world. The event-delta spec exercises
misleading command names and a second actor in the same event.

The counts describe the patterns the instrument recognizes. For example, it
did not count the old parsing of the command for a repeated pat or a feat.
Those now use the animal and method bound by the act. Three decisions still
depend on quotation marks in mixed prose.

## Witnesses, arrivals and waits (OR-9547)

The count fell from 47 to 44. Feedback carries the words the company witnessed
alongside the labelled line. A fight can keep the witness even if its label changes.
A plain arrival and an uneventful wait identify themselves at the point where
feedback supplies their text. An authored consequence beginning “You arrive at”
survives both narration and the Story. A speaker can say “Time passes.” without
erasing the question. The counterexamples are in test/small/told-contract.

## Going by a way (OR-9547)

The count fell from 44 to 41. A live leg follows the bound passage to its bound
destination. A quarter reached on the way is selected from the available steps.
An old itinerary can refer to a door that has since moved, so it uses the Mercy
reader for a single recorded invocation. LedAgain keeps the committed step with
the record of what the player followed. See test/small/journey-led-round.

## The glance on arrival (OR-9547)

The count fell from 41 to 40. The terminal, page and Spectrum keep the selected
observation whole even without quotation marks. When the same passage belongs
to the setting, its last sentence can still wait for a closer look. See
test/small/speech-verbatim and test/small/life-told-once.

## A reply that begins with the name of a fact (OR-9547)

A reply can start with the discovery and go on to warn of a ford. Spoken.kept used to discard
everything after the matching prefix. ActionFeedbackView now records the ids behind a result
assembled from discoveries, along with any warning. A conversation filters those facts and their
ids together. An authored reply keeps its own ending. The narrator also uses the ids to recognise
a full summary when the voice table has already told it. See test/small/told-contract.

These comparisons were outside the counted families. The census stays at 40. The two mixed
speech readings and the narrator's generic action prefix still need work.

## Questions grouped into news (OR-9547)

NewsFold keeps the commands behind a single question, including a group of distant news folded
into the local one. ChoiceList carries them to Doable. The runner only drops a question the
scene has grouped, even when commands are renamed. See test/talk-focus and test/small/town-knows-less.
The total falls from 40 to 39. Identifying distant news in NewsFold still relies on naming.

## A buyer's offer inside a conversation (OR-9547)

Affordances carries the command of the selected sale alongside the reasons
for opening the conversation. Promotion uses that identity to keep the
payoff inside the conversation. A chest whose command starts with `sell_`
still opens directly. See test/small/promotion-obligations. The expanded
count falls from 39 to 38.

## A rumour before its subject is known (OR-9547)

The discovery rules now distinguish a source of hearsay. Both the scenario
and kit generators assert it on the source. Knowing projects the actor's
facts and checks only the topics bound to the questions on offer. NewsFold
no longer inspects the command to decide if a lone question is a rumour.
The command spelling family falls to zero, and the expanded count to 37.

test/small/town-knows-less gives a personal topic the old generated spelling
and renames the real rumour. test/small/teaches-marked takes the generic news
question in a shop and checks that the company learned the fact about the key.
Distant news still depends on land names.

## Each voice in an event (OR-9547)

Scene beats keep their speaker and directions through Kyr, binding and the event heard.
The rule instance and part number distinguish two people saying the same words. In
test/small/told-typed Nell and Robin both say “Wait.” A sign quoted between them is
narration. Their lines survive serialization and the narrator's duplicate check.
The knowledge boundary loses one direct read of rules. The semantic count stays at 37.
Mixed combat prose still needs explicit speakers for each part, as do topic replies.

## Who began the fight (OR-9547)

The event that first asserts assails against the player records the attacking group.
The warning follows that group through the fight, including a second band arriving
in the same command. The king's own line now follows Wenna taking his crown.
The old lookup guessed from the group's name and the spelling of a temper rule.
The campaign sits outside this census, so this change earns no drop in the count.
See test/small/onset-once, test/small/fell-on-unheralded and test/iscoed-cold-four.

## Standing after a warning (OR-9547)

The death page names the opponent whose warning ended in an attack or capture.
The event keeps that group's identity when both changes occurred together.
test/small/stand-witness renames the rule instance in the record before the
death page is read. The semantic count falls from 37 to 36.

## Why ask about that country (OR-9547)

A single report of a march-stone or province gate carries the destination of the fact it teaches.
Knowing checks for other facts pointing to that same place. A notice can therefore give grounds
to name a country even when the two facts share no words. A topic that also opens a track or
begins an undertaking keeps its own place. NewsFold carries the grounds through nested questions
without reading their labels. test/small/town-knows-less follows a missing cart to news of a flooded
bridge and keeps a personal question whose command has the old distant spelling. 36 reads fall to 34.

## What Morrow says when he yields (OR-9547)

Warns, Comes and Pleads take the same parts as Event. A rule that voices a bound fact gets that
fact’s declared parts. The narrator never searches the cast for a matching quotation. A legacy
description with no speaker stays whole. Morrow’s plea at the mill has a direction and a line
of speech. test/small/opening-scene holds both, test/small/told-typed hears Nell even where
Robin has identical words and test/small/said-by keeps the voice through a Kyr round trip.
The count falls from 34 to 33. Mixed responses to a topic remain in Spoken.

The combat conversion includes 48 passages in 22 sources. Joining each passage with a space
reproduced its original words byte for byte. A PERSON page keeps the speaker of each scripted
line, who may differ from the person being described. A direction that quotes words without
naming a speaker stays narration. The remaining conversation delivery test in Spoken still
reads punctuation.

## Going off trail (OR-9547)

An uncharted room among mapped wilderness landmarks is where the company can
lose the way. A step into it or out of it, or a signal to the rule that may lead
out, is a way across country. The act carries that reading to both menus.
In test/small/cross-hex-act the fog can be entered by wading, left by following
water or escaped by feeling for the bank. An unrelated wait named z3_strike
stays with the company. The count falls from 33 to 31.

## The well-post and the way home (OR-9547)

The post carries a sign shown until a lead is known. The lead names whom to ask.
The company must have seen the post before the town counts as home by that sign.
In test/small/gold-out-townward the old marker's id fooled the earlier reading.
The slate at the jetty now counts once visited and is remembered on return.
The cold comparison runs at each step. Thirty semantic reads remain.

## A fellow at the inn (OR-9547)

A miller with a comma in his name and an id ending in `_traveller` used to speak
as a fellow. Wat, whose member actually has the world's `fellow` relation, spoke
as a stranger. The voice now follows the member through joining the company.
Kinship, gratitude, hire and escort still take precedence. The fragment in
test/small/engine-word-reads checks both people and asks Wat to join in play.

## Widened to the campaign and the rules (OR-9547; DR-359, 28 December)

The folders are now also src/campaign, src/rules, src/session and src/process. The semantic count
rose once, from 28 to 39, by the scope alone: no line of the four earlier folders changed class. In
the ratchet's terms, `engine-word-reads.semantic` 28 to 38 and `engine-word-reads.escaped` 0 to 1.
The new folders hold 60 reads. Eleven are semantic: five in src/campaign (a deed's relation, a
coming's rule, the company's latch, a heard sound, a line repeated in a response), four in
src/session (a thing set down, a group's act, Journey's hour, Travel's attack) and two in
src/process. Four families are new outside semantic, each with its why in
scripts/engine-word-families.ts:

- **namespace** (protocol): `<id>__` read in src/campaign, whose ModuleNamespace writes it. The
  same read in any other folder stays semantic.
- **kyr-syntax** (protocol): a variable's `?`, a template's brace, a module's head in its source.
- **typed-in** (protocol): a form checked on the way in: a save's name, a number in a catalog.
- **script-steps** (diagnostics): Journey matching a script's step with the row it names.

Then 39 to 21 the same day, each read replaced by what the thing is made of, its spec
test/small/reworded (words, names or ids changed, the game the same):

- **Whose a line or an aim is**: `installation`, written on each as it is installed
  (ModuleNamespace, read by src/installed-by.ts), as an act's identity is; seven reads of an id's
  front (`origin__`, `standing__`, the part before `__`).
- **What a rule or a line is of**: a way's opening by `unopened` taken away (WayBars.opened), a coming by
  asking that one stands nowhere, a band heard by a sound or a sign told while it is where it is
  (Conjuncts), the company's latch by a mark set where it is composed.
- **Carried from the maker**: a waited hour and an attack by the act; a band's one by the role it
  was numbered by (Cast.called); a spell and a windy sky by exact id.
- **Dead**: two filters of the Story's lines that nothing reached.

One was wrong as it stood: a way's second reason for being shut was told again on every coming. The
new rules were compared with the old over 62 campaigns and two generated worlds (17,956 aims and
lines, 1,527 pages, 956 members of bands). Two first drafts changed play there and no spec had said
so: a band known only by a sign was no longer heard, and a thing in a state named `shut` was told
again. The first was mended; the second read is kept, for ShutWays to drop once told by blocksWhen.

The 21 left are in the list above. Eight ask who installed a relation, a place or an act (ProcessStanding,
Charge, KnownCountry, MapRows, Prologue, the processes' two); the rest want a fact the authors do
not yet declare: what a place is (Moods, SiteScale), whom an aim, a fact or a line names
(Acquainted, GroundRules, Telling), a name's epithet, the ground a site stands on, a fight's
`felled`.

## Seen by form (OR-9547, 28 December)

The patterns above know a read by the name of what is read, so `/sing/.test(along)` was no read.
Five more know one by its form, whatever it is read of: a regex tested on anything, a string asked
how it begins or ends, `__` cut out of an id, a name made up to be looked for. The semantic count
rose from 21 to 159 by the patterns alone, kept apart as `engine-word-reads.wide` (138), so that the
21 are given no room. Two families are new in it: **act-by-spelling** (`/^buy_/`, `go(`: which act,
or what kind of act, from the front of its id) and **own-words-back** (`level 3`, `Day 4`, a season:
a value the engine made, read out of its own words). A regex kept in a constant and tested there
(`LandModel.tract.test(id)`, about 60) is still not seen, nor an `includes` on a variable of a name
the patterns do not know.
