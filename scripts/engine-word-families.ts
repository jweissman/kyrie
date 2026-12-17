// The engine's reads of words, classified (OR-9547; scripts/engine-word-reads.ts): each family by its class and why,
// and each read by its file and its own text. Moving a read into a field lowers its family; a family emptied is
// deleted here with it. Emptied so far: own-words-back, a value read back from words the engine made (the census's
// sample, 24 December: a dice amount's "per" and "to", MechanicsText.scales; a check's "sure" or "likely",
// ChoiceWording.of; a purchase's "better than your …", Act.versus; a shelf's "×n", WaresStacked).
export type WordReadClass = 'semantic' | 'formatting' | 'diagnostics' | 'catalog' | 'protocol' | 'query';
export interface Family { class: WordReadClass; why: string }

export class EngineWordFamilies {
  static readonly families: Record<string, Family> = {
    'act-by-spelling': { class: 'semantic', why: 'an act\'s kind, what it is done to or where it goes, read from its '
      + 'command\'s or its schema\'s spelling (sell_, go(, look_closely, rest_unfed(, wait_for_light, recruit(, '
      + 'light_item(, use_item(, light_lamp(, take_pile(, put_in(, talk_to(, draw_out(, change_thing, bind_wounds(, '
      + 'field_spell(, an action\'s name for the cause of a bark): wants the row\'s own does (Act.does, the schema) or '
      + 'a typed role where it is set' },
    'kind-by-name': { class: 'semantic', why: 'a kind read from a name or an id\'s naming convention (an installed '
      + 'relation\'s <module>__, origin__, standing__, __opens, __shut, _beyond_told_, _u_notice_post, '
      + '__z<n>_strike, _traveller, a numbered band member, temper_…@, a tract\'s id, an epithet after a comma, inn '
      + 'and shrine, a spell of light, a level that rises): wants the kind declared where it is made' },
    'speech-by-words': { class: 'semantic', why: 'speech known by its quotation marks or its verbs (SaidBy, '
      + 'SpeechOwed\'s tells and says, Barks, Telling): wants speech declared apart, typed narration (OR-5203)' },
    'row-by-label': { class: 'semantic', why: 'a row\'s kind or its place among the rest read from its label '
      + '(SceneModel\'s said words, Buy from, Wait, for sale): wants the row\'s own kind' },
    'lines-by-words': { class: 'semantic', why: 'narration\'s lines picked, kept or left out by their words (You '
      + 'witness, You arrive at, time passes): OR-5203\'s, the lines carried as objects with their events' },
    'name-in-words': { class: 'semantic', why: 'whether words name someone, by a name found in them (Acquainted, '
      + 'GroundRules, Telling): wants the line\'s subjects carried with it' },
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
      + 'focus:ask:, view:, advance:, prepare:, exit:, ward:, light:, mend:, a fold\'s id), read in the layer that '
      + 'writes it' },
    'row-ids': { class: 'protocol', why: 'a row\'s id under its way\'s or group\'s (<exit>/<key>), and the story\'s '
      + 'own mark: the engine\'s id hierarchy, read where it is made' },
    'world-query': { class: 'query', why: 'a world query by a relation\'s name (world.test(ModuleWriter.call(…))), no '
      + 'read of words' },
    'id-lists': { class: 'query', why: 'a list of ids asked whether it holds one (told.includes(id)), no read of '
      + 'words' },
  };
  // [file, the read's own text, its family]: the first that matches a read names it.
  static readonly reads: readonly (readonly [string, RegExp, string])[] = [
    ['src/presentation/acquainted.ts', /new RegExp/, 'name-in-words'],
    ['src/presentation/action-feedback.ts', /You witness: /, 'lines-by-words'],
    ['src/presentation/affordances.ts', /\^sell_|\^look_closely|\^go\\\(/, 'act-by-spelling'],
    ['src/presentation/affordances.ts', /'ward:'|'light:'|'mend:'/, 'requests'],
    ['src/presentation/affordances.ts', /startsWith\(`\$\{e\.id\}\/`\)/, 'row-ids'],
    ['src/presentation/aim-care.ts', /rest_unfed/, 'act-by-spelling'],
    ['src/presentation/aim-continuity.ts', /travel:/, 'requests'],
    ['src/presentation/aim-continuity.ts', /wait_for_light/, 'act-by-spelling'],
    ['src/presentation/aim-demand.ts', /travel:/, 'requests'],
    ['src/presentation/aim-leads.ts', /\^sell_/, 'act-by-spelling'],
    ['src/presentation/aim-placed.ts', /includes\('__'\)/, 'kind-by-name'],
    ['src/presentation/aim-said.ts', /exec\(title\)/, 'shaping'],
    ['src/presentation/aim-words.ts', /indexOf\(`\{\$\{id\}\}`\)|o\.text\.slice/, 'shaping'],
    ['src/presentation/atmosphere.ts', /windy\.test/, 'kind-by-name'],
    ['src/presentation/character-sheet.ts', /recruit\(/, 'act-by-spelling'],
    ['src/presentation/charge.ts', /includes\('__'\)|Charge\.origin/, 'kind-by-name'],
    ['src/presentation/charge.ts', /follow:/, 'requests'],
    ['src/presentation/choice-ids.ts', /this\.fold/, 'requests'],
    ['src/presentation/choice-list.ts', /light_item\(|use_item\(|light_lamp\(/, 'act-by-spelling'],
    ['src/presentation/choice-list.ts', /\(the\|a\|an\|your\)/, 'articles'],
    ['src/presentation/choice-list.ts', /whereabouts\.test|Go by |Make camp/, 'shaping'],
    ['src/presentation/choice-price.ts', /endsWith\(fee\)/, 'shaping'],
    ['src/presentation/choice-wording.ts', / to \(\.\+\?\)\) to /, 'shaping'],
    ['src/presentation/choice-words.ts', /\(on\|for\|to/, 'shaping'],
    ['src/presentation/company-bed.ts', /_u_notice_post/, 'kind-by-name'],
    ['src/presentation/company-bed.ts', /travel:/, 'requests'],
    ['src/presentation/company-knowledge.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/company-light.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/company-preview.ts', /\[aeiou\]/, 'articles'],
    ['src/presentation/doable-journeys.ts', /travel:/, 'requests'],
    ['src/presentation/doable.ts', /_beyond_told_/, 'kind-by-name'],
    ['src/presentation/doable.ts', /put_in|talk_to\(/, 'act-by-spelling'],
    ['src/presentation/emblem-categories.ts', /re\.test\(name\)/, 'catalog-words'],
    ['src/presentation/fold.ts', /travel:/, 'requests'],
    ['src/presentation/glance-lines.ts', /life\?\.text\.includes/, 'shaping'],
    ['src/presentation/glance-lines.ts', /at\.told\.includes/, 'id-lists'],
    ['src/presentation/glance-lines.ts', /__opens/, 'kind-by-name'],
    ['src/presentation/glance.ts', /travel:/, 'requests'],
    ['src/presentation/grave.ts', /\[\.!\?\]\$/, 'shaping'],
    ['src/presentation/ground-rules.ts', /named\.test/, 'name-in-words'],
    ['src/presentation/ground-words.ts', /\^Ask /, 'word-review'],
    ['src/presentation/grounds.ts', /endsWith\(s\.to\)/, 'act-by-spelling'],
    ['src/presentation/guarded.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/held-acts.ts', /follow:|travel:/, 'requests'],
    ['src/presentation/held-lead.ts', /talk_to\(/, 'act-by-spelling'],
    ['src/presentation/information-view.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/introduced.ts', /startsWith\(label\)/, 'shaping'],
    ['src/presentation/itinerary.ts', /toward\.told\.includes/, 'id-lists'],
    ['src/presentation/known-country.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/known-country.ts', /endsWith\(`__/, 'kind-by-name'],
    ['src/presentation/leaving.ts', /startsWith\(`\$\{w\}\/`\)/, 'row-ids'],
    ['src/presentation/map-rows.ts', /startsWith\(tracts\)/, 'kind-by-name'],
    ['src/presentation/map-rows.ts', /kind\(row: Row\)/, 'requests'],
    ['src/presentation/map-rows.ts', /go\(|\^go\\\(/, 'act-by-spelling'],
    ['src/presentation/marks.ts', /startsWith\(`\$\{e\.id\}\/`\)/, 'row-ids'],
    ['src/presentation/marks.ts', /draw_out\(|go\(/, 'act-by-spelling'],
    ['src/presentation/mechanics-text.ts', /'s\\s|\[aeiou\]/, 'articles'],
    ['src/presentation/moods.ts', /inn\\b|shrine/, 'kind-by-name'],
    ['src/presentation/narrator.ts', /__shut|includes\('__'\)/, 'kind-by-name'],
    ['src/presentation/narrator.ts', /You arrive at /, 'lines-by-words'],
    ['src/presentation/offer.ts', /travel:|follow:/, 'requests'],
    ['src/presentation/out-of.ts', / out of /, 'shaping'],
    ['src/presentation/outcome.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/passage-model.ts', /\[\^siuo\]s\$/, 'agreement'],
    ['src/presentation/patience.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/pile-lead.ts', /take_pile\(/, 'act-by-spelling'],
    ['src/presentation/place-facets.ts', /travel:/, 'requests'],
    ['src/presentation/player-view.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/player-view.ts', /\\\{\[\^\}\]\*\\\(/, 'shaping'],
    ['src/presentation/player-view.ts', /origin__/, 'kind-by-name'],
    ['src/presentation/player-view.ts', /\[a-z0-9_\]\+\$/, 'shaping'],
    ['src/presentation/presence.ts', /this\.test\(world|ModuleWriter\.call/, 'world-query'],
    ['src/presentation/prologue.ts', /origin__|startsWith\(own\)/, 'kind-by-name'],
    ['src/presentation/prologue.ts', /endsWith\(this\.mark\)/, 'row-ids'],
    ['src/presentation/promotion.ts', /change_thing|\^sell_/, 'act-by-spelling'],
    ['src/presentation/prose-lint.ts', /re\.exec\(text\)/, 'word-review'],
    ['src/presentation/said-by.ts', /\['‘\]|\^\['‘"“\]/, 'speech-by-words'],
    ['src/presentation/scene.ts', /w\.test\(c\.label\)|whom\.test\(c\.label\)/, 'row-by-label'],
    ['src/presentation/scene.ts', /__z\\d\+_/, 'kind-by-name'],
    ['src/presentation/site-scale.ts', /rising\.test/, 'kind-by-name'],
    ['src/presentation/speech-owed.ts', /tells\|says|startsWith\(by\)|^\.test\(text\);$/, 'speech-by-words'],
    ['src/presentation/speech-turns.ts', /\[\\s\(\[\{—–\]/, 'shaping'],
    ['src/presentation/spell-kinds.ts', /lights\?/, 'kind-by-name'],
    ['src/presentation/stakes.ts', /origin__/, 'kind-by-name'],
    ['src/presentation/tending.ts', /bind_wounds/, 'act-by-spelling'],
    ['src/presentation/tending.ts', /includes\(': '\)|\\bthem\\b/, 'shaping'],
    ['src/presentation/tending.ts', /\(The\|A\|An\|Some\)/, 'articles'],
    ['src/presentation/trade-model.ts', /Buy from/, 'row-by-label'],
    ['src/presentation/undertakings.ts', /__`\)|standing__|origin__/, 'kind-by-name'],
    ['src/presentation/waits.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/presentation/wards.ts', /field_spell/, 'act-by-spelling'],
    ['src/presentation/worded.ts', /\\p\{L\}/, 'word-review'],
    ['src/presentation/words.ts', /time\|a while\|an hour/, 'lines-by-words'],
    ['src/presentation/words.ts', /\.(exec|test)\((label|said)\)/, 'shaping'],
    ['src/narrative/band-names.ts', /\(the\|a\|an\)/, 'articles'],
    ['src/narrative/band-names.ts', /\\d\+\$/, 'kind-by-name'],
    ['src/narrative/barks.ts', /\['‘"“\]/, 'speech-by-words'],
    ['src/narrative/obituary.ts', /temper_/, 'kind-by-name'],
    ['src/narrative/telling.ts', /\^\['‘"“\]/, 'speech-by-words'],
    ['src/narrative/telling.ts', /said\.includes\(name\)/, 'name-in-words'],
    ['src/narrative/voice-context.ts', /_traveller/, 'kind-by-name'],
    ['src/narrative/voice-context.ts', /ModuleWriter\.call/, 'world-query'],
    ['src/narrative/voice-context.ts', /\.test\(name\)/, 'act-by-spelling'],
    ['src/narrative/voice-coverage.ts', /startsWith\(`\$\{kind\}\.`\)/, 'catalog-words'],
    ['src/narrative/voice-review.ts', /test\(text|exec\(text|\.test\(text/, 'word-review'],
    ['src/narrative/voice.ts', /line\.text/, 'agreement'],
    ['src/narrative/voice.ts', /startsWith\(`\$\{kind\}\.`\)/, 'catalog-words'],
    ['src/frame/four-words.ts', /\^travel:/, 'requests'],
    ['src/frame/four-words.ts', /\^exit:/, 'shaping'],
    ['src/frame/health-walk.ts', /focus:page:/, 'requests'],
    ['src/frame/menu-model.ts', /advance:|prepare:|view:|follow:/, 'requests'],
    ['src/frame/menu-model.ts', /\(Ask\|Tell|\\w\+\( \\w\+\)\?/, 'shaping'],
    ['src/frame/menu-tree.ts', /travel:/, 'requests'],
    ['src/frame/notebook.ts', /includes\(', '\)/, 'shaping'],
    ['src/frame/place-question.ts', /focus:ask:|view:/, 'requests'],
    ['src/frame/place-question.ts', /startsWith\(`\$\{of\}\/`\)/, 'row-ids'],
    ['src/frame/place-question.ts', /\^Wait /, 'row-by-label'],
    ['src/frame/place-ways.ts', /travel:/, 'requests'],
    ['src/frame/place-ways.ts', /startsWith\(`\$\{exit\}\/`\)/, 'row-ids'],
    ['src/frame/row-depth.ts', /\[A-Z\]|\(what\|where/, 'agreement'],
    ['src/frame/scene-told.ts', /\[\.!\?\]/, 'shaping'],
    ['src/frame/threads.ts', /focus:page:/, 'requests'],
    ['src/frame/trade-use.ts', /\(for\|to\)/, 'shaping'],
    ['src/ui/choice-grouping.ts', /\\S\/\.test\(data\.choice\)/, 'shaping'],
    ['src/ui/combat-telling.ts', /\.test\(name/, 'agreement'],
    ['src/ui/fits.ts', /new RegExp\(r\./, 'catalog-words'],
    ['src/ui/illumination.ts', /field_spell/, 'act-by-spelling'],
    ['src/ui/intentions.ts', /__z\\d\+_/, 'kind-by-name'],
    ['src/ui/intentions.ts', /includes\(' '\)/, 'shaping'],
    ['src/ui/news-fold.ts', /_beyond_told_/, 'kind-by-name'],
    ['src/ui/scene-kinds.ts', /startsWith\(`\$\{m\.id\}_`\)/, 'kind-by-name'],
    ['src/ui/scene-kinds.ts', /k\.words\.includes/, 'catalog-words'],
    ['src/ui/scenery.ts', /words\.indexOf/, 'catalog-words'],
    ['src/ui/screen-model.ts', /includes\('__'\)|includes\(', '\)/, 'kind-by-name'],
  ];
  static named(file: string, line: string): { family: string; class: WordReadClass } | undefined {
    const hit = this.reads.find(([f, read]) => f === file && read.test(line));
    return hit ? { family: hit[2], class: this.families[hit[2]]!.class } : undefined;
  }
}
