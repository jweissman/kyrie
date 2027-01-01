// The engine's reads of words, classified (OR-9547; scripts/engine-word-reads.ts): each family by its class and why,
// and each read by its file and its own text. Moving a read into a field lowers its family; a family emptied is
// deleted here with it. Emptied so far: own-words-back, a value read back from words the engine made (the census's
// sample, 24 December: a dice amount's "per" and "to", MechanicsText.scales; a check's "sure" or "likely",
// ChoiceWording.of; a purchase's "better than your …", Act.versus; a shelf's "×n", WaresStacked).
import { EngineWordWide } from './engine-word-wide';

export type WordReadClass = 'semantic' | 'formatting' | 'diagnostics' | 'catalog' | 'protocol' | 'query';
export interface Family { class: WordReadClass; why: string }

export class EngineWordFamilies {
  static readonly families: Record<string, Family> = {
    'kind-by-name': { class: 'semantic', why: 'a kind read from a name or an id\'s naming convention (an installed '
      + 'relation\'s <module>__, __shut, a tract\'s id, '
      + 'an epithet after a comma, inn and shrine, a level that rises): wants the kind declared where it is made' },
    'speech-by-words': { class: 'semantic', why: 'quotation marks in mixed prose still decide '
      + 'the delivery of a response (OR-5203)' },
    'row-by-label': { class: 'semantic', why: 'SceneModel decides whether to keep the addressee in a short '
      + 'label by matching the words of the choice.' },
    'said-by-words': { class: 'semantic', why: 'a line told or left out by the words of another, or by its own: wants '
      + 'what the line is of carried with it (OR-5203)' },
    'name-in-words': { class: 'semantic', why: 'whether words name someone, by a name found in them (Acquainted, '
      + 'GroundRules, Telling): wants the line\'s subjects carried with it' },
    'act-by-spelling': { class: 'semantic', why: 'which act a command is, or what kind (a purchase, a wait, a way), read '
      + 'from how its id begins (go(, buy_, /^camp/): wants the act\'s schema, or a kind its declaration gives' },
    'own-words-back': { class: 'semantic', why: 'a value the engine made read back from the words it was put in (an '
      + 'event\'s "level 3", the day in a date, a season, a member asleep, "your mother"): wants the value itself' },
    'articles': { class: 'formatting', why: 'an article, a/an, a case or a possessive chosen for a name: grammar' },
    'shaping': { class: 'formatting', why: 'the engine\'s own words shaped for saying: a stop added, a sentence\'s first, '
      + 'a label cut at its dash or colon, words joined, a phrase cut short, a price or a name not said twice, a '
      + 'template\'s blank filled; nothing of play is decided by it' },
    'agreement': { class: 'formatting', why: 'a verb or a pronoun agreeing with its subject, a line chosen for its '
      + 'grammar: grammar' },
    'word-review': { class: 'diagnostics', why: 'a review or a lint whose purpose is words (the voice tables\' review, '
      + 'the prose lint, the asks\' census, whether words are readable at all)' },
    'catalog-words': { class: 'catalog', why: 'a catalog\'s own words or a data rule\'s pattern, read where that '
      + 'catalog is the authority (an emblem by a thing\'s word, the scene kinds by their words, a view\'s fit by its '
      + 'rule\'s pattern, the voice tables\' lines by their kind)' },
    'requests': { class: 'protocol', why: 'the engine\'s own request grammar (travel:, follow:, focus:page:, '
      + 'focus:ask:, view:, sheet:, advance:, prepare:, exit:, ward:, light:, mend:, a fold\'s id), read in the layer that '
      + 'writes it' },
    'row-ids': { class: 'protocol', why: 'a row\'s id under its way\'s or group\'s (<exit>/<key>), and the story\'s '
      + 'own mark: the engine\'s id hierarchy, read where it is made' },
    'command-grammar': { class: 'protocol', why: 'a command taken apart by its form, name(arguments), whatever its name' },
    'world-query': { class: 'query', why: 'a world query by a relation\'s name (world.test(ModuleWriter.call(…))), no '
      + 'read of words' },
    'own-state': { class: 'query', why: 'whether a state is one written under the thing\'s own id, and so never meant to be '
      + 'read: an id compared with an id, and no word of either' },
    'namespace': { class: 'protocol', why: 'whose installation a thing is, by its namespace (<id>__), and a shared '
      + 'thing by having none: read in src/campaign alone, the layer that writes it (ModuleNamespace); anywhere else it '
      + 'is a kind by its name' },
    'kyr-syntax': { class: 'protocol', why: 'Kyr\'s own marks in what is being compiled: a variable\'s ?, a template\'s '
      + 'brace, a module\'s head in its source text; an author who changes one has written other Kyr, not other words' },
    'typed-in': { class: 'protocol', why: 'something given from outside held to the form it must have, or refused: a '
      + 'save\'s name, a companion\'s, a file\'s extension, a number in a catalog, a condition a script gives' },
    'script-steps': { class: 'diagnostics', why: 'a script\'s step matched with the row it names (Journey, which plays '
      + 'scripts and specs by the words on the page): finding words is its purpose, and no game reads it' },
    'id-lists': { class: 'query', why: 'a list of ids asked whether it holds one (told.includes(id)) or where it stands in it, no '
      + 'read of words' },
  };
  // [file, the read's own text, its family]: the first that matches a read names it.
  static readonly reads: readonly (readonly [string, RegExp, string])[] = [
    ['src/presentation/rehearsal-view.ts', /startsWith\('trial:'/, 'requests'],
    ['src/session/play-session.ts', /startsWith\('dream:'/, 'requests'],
    ['src/presentation/acquainted.ts', /new RegExp/, 'name-in-words'],
    // Where a name stands in a text, and nothing more: what is made of it is its askers' (whom a page has just told of,
    // JustTold; who has a row, QuietPeople), whose own reads these patterns do not know.
    ['src/presentation/named-in.ts', /this\.text\.(indexOf|slice)/, 'shaping'],
    ['src/presentation/affordances.ts', /startsWith\(`\$\{exit\}\/`\)/, 'row-ids'],
    ['src/presentation/affordances.ts', /'ward:'|'light:'|'mend:'/, 'requests'],
    ['src/presentation/attest.ts', /'mend:'/, 'requests'],
    ['src/frame/resting-page.ts', /'mend:'/, 'requests'],
    ['src/frame/place-rest.ts', /'mend:'/, 'requests'],
    ['src/presentation/affordances.ts', /startsWith\(`\$\{e\.id\}\/`\)/, 'row-ids'],
    ['src/presentation/aim-case.ts', /travel:/, 'requests'],
    ['src/presentation/aim-acting.ts', /travel:/, 'requests'],
    ['src/presentation/aim-needs.ts', /travel:/, 'requests'],
    // An aim's names linked in its words: whom it is about is given by reference, and its words say only where the name
    // stands in them; the link's own form.
    ['src/presentation/aim-cold.ts', /why\.startsWith\(shut\)/, 'shaping'],
    ['src/presentation/aim-named.ts', /href\.startsWith/, 'requests'],
    ['src/presentation/aim-named.ts', /test\(label\)|word\.test\(p\)/, 'shaping'],
    ['src/presentation/aim-named.ts', /e\.name\.includes/, 'kyr-syntax'],
    ['src/presentation/aim-said.ts', /exec\(title\b/, 'shaping'],
    // An aim's own words cut for saying: its second sentence after its first, and whether a name stands in them.
    ['src/presentation/aim-said.ts', /first\.startsWith\(this\.waits\)/, 'shaping'],
    ['src/presentation/aim-said.ts', /aim\.startsWith\(`\$\{title\}\. `\)/, 'shaping'],
    ['src/presentation/held-acts.ts', /aim\.text\.includes\(about\)/, 'shaping'],
    ['src/presentation/held-acts.ts', /\^Go \(/, 'shaping'],
    ['src/presentation/aim-words.ts', /indexOf\(`\{\$\{id\}\}`\)|o\.text\.slice/, 'shaping'],
    ['src/presentation/book-peek.ts', /exec\(p\.trim\(\)\)/, 'shaping'],
    ['src/presentation/choice-ids.ts', /this\.fold/, 'requests'],
    ['src/presentation/kindling.ts', /\(the\|a\|an\|your\)/, 'articles'],
    ['src/presentation/choice-list.ts', /whereabouts\.test|Go by |Make camp/, 'shaping'],
    ['src/presentation/choice-price.ts', /endsWith\(fee\)/, 'shaping'],
    ['src/presentation/choice-wording.ts', / to \(\.\+\?\)\) to /, 'shaping'],
    ['src/presentation/choice-words.ts', /\(on\|for\|to/, 'shaping'],
    ['src/presentation/homeward.ts', /travel:/, 'requests'],
    ['src/presentation/company-knowledge.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/process/lights.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/campaign/role-requirements.ts', /ModuleParser\.predicate/, 'world-query'],
    ['src/presentation/company-preview.ts', /\[aeiou\]/, 'articles'],
    ['src/presentation/daily-needs.ts', /this\.tail\.exec/, 'shaping'],
    ['src/presentation/doable-journeys.ts', /travel:/, 'requests'],
    ['src/presentation/battle-line.ts', /exec\(weapon\.damage\)/, 'catalog-words'],
    ['src/presentation/emblem-categories.ts', /re\.test\(name\)/, 'catalog-words'],
    ['src/presentation/fold.ts', /travel:/, 'requests'],
    ['src/presentation/glance-lines.ts', /life\?\.text\.includes/, 'shaping'],
    ['src/presentation/glance-lines.ts', /at\.told\.includes/, 'id-lists'],
    ['src/presentation/glance.ts', /travel:/, 'requests'],
    ['src/presentation/grave.ts', /\[\.!\?\]\$/, 'shaping'],
    ['src/presentation/hand.ts', /\[\.!\?\]\$/, 'shaping'],
    ['src/presentation/strangers.ts', /named\.test/, 'name-in-words'],
    ['src/presentation/ground-words.ts', /\^Ask /, 'word-review'],
    ['src/presentation/guarded.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/guarded.ts', /row\.startsWith\('To '\)/, 'shaping'],
    ['src/presentation/held-acts.ts', /follow:|travel:/, 'requests'],
    ['src/presentation/held-acts.ts', /aim\.text\.indexOf\(name\)/, 'shaping'],
    ['src/presentation/information-view.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/introduced.ts', /startsWith\((?:label|this\.label\((?:row|other)\))\)/, 'shaping'],
    ['src/presentation/itinerary.ts', /toward\.told\.includes/, 'id-lists'],
    ['src/presentation/known-country.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/leaving.ts', /startsWith\(`\$\{w\}\/`\)/, 'row-ids'],
    ['src/presentation/map-rows.ts', /travel:/, 'requests'],
    ['src/presentation/marks.ts', /startsWith\(`\$\{e\.id\}\/`\)/, 'row-ids'],
    ['src/presentation/mechanics-text.ts', /'s\\s|\[aeiou\]/, 'articles'],
    ['src/presentation/moods.ts', /inn\\b|shrine/, 'kind-by-name'],
    ['src/presentation/shut-ways.ts', /__shut/, 'kind-by-name'],
    ['src/presentation/offer.ts', /travel:|follow:/, 'requests'],
    ['src/presentation/out-of.ts', / out of /, 'shaping'],
    ['src/presentation/outcome.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/patience.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/place-facets.ts', /travel:/, 'requests'],
    ['src/presentation/player-view.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/player-view.ts', /state\.startsWith/, 'own-state'],
    ['src/presentation/player-view.ts', /\\\{\[\^\}\]\*\\\(/, 'shaping'],
    ['src/presentation/player-view.ts', /PlayerView\.slot\.test/, 'word-review'],
    ['src/presentation/player-view.ts', /\[a-z0-9_\]\+\$/, 'shaping'],
    ['src/presentation/presence.ts', /this\.test\(world|ModuleWriter\.call/, 'world-query'],
    ['src/presentation/prologue.ts', /endsWith\(this\.mark\)/, 'row-ids'],
    ['src/presentation/prose-lint.ts', /re\.exec\(text\)/, 'word-review'],
    ['src/presentation/spoken.ts', /SpeechTurns\.spans/, 'speech-by-words'],
    ['src/presentation/speech-prose.ts', /SpeechTurns\.spans/, 'word-review'],
    ['src/presentation/scene.ts', /tells\.test\(label\)/, 'row-by-label'],
    ['src/presentation/scene.ts', /exec\(label\)|test\((name|after)\)|test\(asked/, 'shaping'],
    ['src/presentation/site-scale.ts', /rising\.test/, 'kind-by-name'],
    ['src/presentation/speech-turns.ts', /\[\\s\(\[\{—–\]/, 'shaping'],
    ['src/presentation/speech-owed.ts', /about/, 'shaping'],
    ['src/presentation/tending.ts', /includes\(': '\)|\\bthem\\b/, 'shaping'],
    ['src/presentation/tending.ts', /\(The\|A\|An\|Some\)/, 'articles'],
    ['src/presentation/worded.ts', /\\p\{L\}|Extended_Pictographic/, 'word-review'],
    // A fact learned, as a toast says it: one cut short is left out by its words; the way to somewhere, or what a place
    // is, is worded for saying.
    ['src/presentation/toasts.ts', /NarratorWords\.words\(note\)/, 'said-by-words'],
    ['src/presentation/toasts.ts', /test\(name!\)/, 'shaping'],
    ['src/presentation/toasts.ts', /test\(what\)/, 'articles'],
    ['src/presentation/words.ts', /\.(exec|test)\((label|said|l)\)/, 'shaping'],
    ['src/narrative/band-names.ts', /\(the\|a\|an\)/, 'articles'],
    ['src/narrative/telling.ts', /said\.includes\(name\)/, 'name-in-words'],
    ['src/narrative/voice-context.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/narrative/voice-context.ts', /\[A-Z\]\[a-z\]\+\$/, 'shaping'],
    ['src/narrative/rule-words.ts', /exec\(upto\)/, 'shaping'],
    ['src/narrative/voice-coverage.ts', /startsWith\(`\$\{kind\}\.`\)/, 'catalog-words'],
    ['src/narrative/voice-review.ts', /test\(text|exec\(text|\.test\(text/, 'word-review'],
    ['src/narrative/voice.ts', /line\.text/, 'agreement'],
    ['src/narrative/voice.ts', /startsWith\(`\$\{kind\}\.`\)/, 'catalog-words'],
    ['src/frame/four-words.ts', /\^travel:/, 'requests'],
    ['src/frame/four-words.ts', /\^exit:/, 'shaping'],
    ['src/frame/gathered-row.ts', /startsWith\(this\.like\)/, 'row-ids'],
    ['src/frame/gathering.ts', /\^\\w\+\\\(/, 'command-grammar'],
    ['src/frame/lock-row.ts', /startsWith\(this\.prefix\)/, 'row-ids'],
    ['src/frame/lock-row.ts', /startsWith\(`\$\{exit\.id\}/, 'row-ids'],
    ['src/frame/lock-row.ts', /\^\\w\+\\\(/, 'command-grammar'],
    ['src/frame/health-walk.ts', /focus:page:/, 'requests'],
    ['src/frame/menu-model.ts', /advance:|prepare:|view:|follow:/, 'requests'],
    ['src/frame/mark-asked.ts', /test\(said\)/, 'shaping'],
    ['src/frame/menu-model.ts', /\(Ask\|Tell|\\w\+\( \\w\+\)\?/, 'shaping'],
    ['src/frame/menu-tree.ts', /travel:/, 'requests'],
    ['src/frame/notebook.ts', /includes\(', '\)/, 'shaping'],
    ['src/frame/asked-aloud.ts', /endsWith\(','\)/, 'shaping'],
    ['src/frame/place-question.ts', /view:/, 'requests'],
    ['src/frame/place-rest.ts', /startsWith\(`\$\{of\}\/`\)/, 'row-ids'],
    ['src/frame/place-ways.ts', /travel:/, 'requests'],
    ['src/frame/place-ways.ts', /startsWith\(`\$\{exit\}\/`\)/, 'row-ids'],
    ['src/frame/row-depth.ts', /\[A-Z\]|\(what\|where/, 'agreement'],
    ['src/frame/scene-told.ts', /\[\.!\?\]/, 'shaping'],
    ['src/frame/scene-told.ts', /\\w\+|startsWith\(`\$\{Typography|is\|are/, 'shaping'],
    ['src/frame/sheet-menu.ts', /'sheet:'/, 'requests'],
    ['src/frame/threads.ts', /focus:page:/, 'requests'],
    ['src/frame/trade-use.ts', /\(for\|to\)/, 'shaping'],
    ['src/ui/choice-grouping.ts', /\\S\/\.test\(data\.choice\)/, 'shaping'],
    ['src/ui/combat-telling.ts', /\.test\(name/, 'agreement'],
    ['src/ui/fits.ts', /new RegExp\(r\./, 'catalog-words'],
    ['src/ui/intentions.ts', /includes\(' '\)/, 'shaping'],
    ['src/ui/scene-kinds.ts', /k\.words\.includes/, 'catalog-words'],
    ['src/ui/told-apart.ts', /the\|an\?\|one/, 'articles'],
    ['src/ui/told-apart.ts', /startsWith\('T'\)/, 'articles'],
    ['src/ui/told-apart.ts', /startsWith\('of '\)/, 'agreement'],
    ['src/ui/scenery.ts', /words\.indexOf/, 'catalog-words'],
    ['src/campaign/anchoring.ts', /ModuleWriter\.call|KeptPredicates/, 'world-query'],
    ['src/campaign/arriving-beside.ts', /this\.there/, 'world-query'],
    ['src/campaign/campaign-tick.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/campaign/campaign-tick.ts', /startsWith\('\?'\)/, 'kyr-syntax'],
    ['src/campaign/cast.ts', /p\.name/, 'shaping'],
    ['src/campaign/clock-shift.ts', /startsWith\(prefix\)|includes\('__'\)/, 'namespace'],
    ['src/campaign/company-choices.ts', /context\.name/, 'typed-in'],
    ['src/campaign/company-first.ts', /startsWith\(this\.scope\)/, 'namespace'],
    ['src/campaign/exposure.ts', /exposedTo/, 'world-query'],
    ['src/campaign/field-use.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/campaign/joined-declarations.ts', /__`\)|includes\('__'\)/, 'namespace'],
    ['src/campaign/module-installations.ts', /__`\)|includes\('__'\)/, 'namespace'],
    ['src/campaign/module-namespace.ts', /startsWith\('\?'\)|includes\('\{'\)/, 'kyr-syntax'],
    ['src/campaign/nearby.ts', /ModuleWriter\.call/, 'world-query'],
    // A name in a compiled module, told from its prose by its form.
    ['src/campaign/lent-names.ts', /\^\\w\+\$/, 'kyr-syntax'],
    ['src/campaign/pending-placements.ts', /startsWith\(p\)|includes\('__'\)/, 'namespace'],
    ['src/campaign/progression.ts', /\$\{m\.id\}__/, 'namespace'],
    ['src/process/provocation.ts', /kind: 'call'/, 'world-query'],
    ['src/process/lead-aims.ts', /name: 'askedOf'/, 'world-query'],
    ['src/campaign/schema-families.ts', /world\.test\(a, /, 'world-query'],
    ['src/campaign/single-module.ts', /Module\\s/, 'kyr-syntax'],
    ['src/campaign/staged-situations.ts', /search\(pattern\)/, 'kyr-syntax'],
    ['src/campaign/story-casts.ts', /Module\\s/, 'kyr-syntax'],
    ['src/campaign/venturing-surveys.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/rules/amounts.ts', /const half =|!.*test\(half\[1\]/, 'typed-in'],
    ['src/presentation/mechanics-text.ts', /test\(d\.expression\)/, 'catalog-words'],
    ['src/rules/amounts.ts', /\\d\+\$/, 'typed-in'],
    ['src/rules/positions.ts', /this\.line\.indexOf/, 'id-lists'],
    // Who has looked through the images already.
    ['src/rules/images.ts', /check\.seen\.includes/, 'id-lists'],
    ['src/session/checkpoint-store.ts', /test\(name\)/, 'typed-in'],
    ['src/session/journey.ts', /re\.test|who\.test|what\.test|pattern\.test/, 'script-steps'],
    ['src/session/journey.ts', /this\.named/, 'world-query'],
    ['src/session/journey.ts', /Journey\.called/, 'typed-in'],
    ['src/session/travel.ts', /exec\(said\)/, 'shaping'],
    ['src/session/travel.ts', /An\?\|The\|You/, 'articles'],
    ['src/process/acts.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/process/acts.ts', /includes\('__'\)/, 'namespace'],
    ['src/process/ways.ts', /siuo/, 'agreement'],
    ['src/presentation/toast-words.ts', /\.test\(verb\)/, 'agreement'],
    ...EngineWordWide.reads,
  ];
  // Reads whose own text says what they are wherever they stand, where no file's entry above names them: a variable's
  // mark, a request's or a row's, an article.
  static readonly shapes: readonly (readonly [RegExp, string])[] = [
    [/startsWith\('\?'\)/, 'kyr-syntax'],
    [/\b(travel|follow|advance|prepare|focus|view|exit|to|hex|thing|take-up)\)?:|place:kind:/, 'requests'],
    [/#\(?(talk|look)|'(note|fight|rule|act):'|\(rule\|observation\)/, 'row-ids'],
    [/\[aeiou(AEIOU)?\]|\^\((a\|an\|the|the\|a\|an|A\|An\|The)\b/, 'articles'],
  ];
  static named(file: string, line: string): { family: string; class: WordReadClass } | undefined {
    const family = this.reads.find(([f, read]) => f === file && read.test(line))?.[2]
      ?? this.shapes.find(([read]) => read.test(line))?.[1];
    return family ? { family, class: this.families[family]!.class } : undefined;
  }
}
