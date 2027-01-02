import '../src/boot/preload';
import { SpecHorizons } from './spec-horizons';
import { RatchetMerge, type RatchetLedger } from './ratchet-merge';
import { Ratchets } from './ratchet-ledger';
import { LedgerMerge } from './landing/ledger-merge';
import { SmallLane } from './small-lane';
import { KeptTime } from './kept-time';
import { WorldStarters } from './world-starters';
import { PagesUnread } from './pages-unread';
import { CreationPresses } from './census/creation-presses';
import { CanonPorts } from './canon-ports';
import { CanonReads } from './canon-reads';
import { PresenterReads } from './presenter-reads';
import { PlayerContract } from './player-contract';
import { EngineWordReads } from './engine-word-reads';
import { Layers } from './layers';
import { RulesApart } from './rules-apart';
import { Cycles } from './cycles';
import { RatchetEdges } from './ratchet-edges';
import { QualityBaseline } from './quality/baseline';
import { QuantityBaseline } from './quantity/baseline';
import { KnowledgeDoor } from './knowledge-door';
import { KnowledgeRatchets } from './knowledge-ratchets';
import { ClauseCensus } from './clause-census';
import { EmptyWords } from './empty-words';
import { SoundHeld } from './sound/sound-held';
import { BookLinks } from './book-links';
import { BookRepetition } from './book-repetition';
import { MemoCensus } from './memo-census';
import { LabelLint } from './label-lint';
import { AnswerCensus } from './answer-census';
import { SheetCensus } from './sheet-census';
import { PerkMap } from './perk-map';
import { PerkForms } from '../src/canon/perk-forms';
import { KyrWriters } from './kyr-writers';
import { KyrModern } from './kyr-modern';
import { KyrCensus } from './kyr-modern/census';
import { KyrPrice } from './kyr-price';
import { GeneratedKyr } from './census/generated-kyr';
import { ItemPipeline } from './census/item-pipeline';
import { SpellPipeline } from './census/spell-pipeline';
import { CreaturePipeline } from './census/creature-pipeline';
import { ScriptKyr } from './census/script-kyr';
import { WeaknessCensus } from './census/weakness';
import { Texts } from './texts';

if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'merge' && args.length === 3) {
    // As the trees made before scripts/landing/merge-drivers.sh name their driver.
    process.exit(LedgerMerge.main(['ratchets', ...args]));
  } else if (command === 'loosened' && args.length === 1) {
    const main = Bun.spawnSync(['git', 'show', `${args[0]}:ratchets.json`]).stdout.toString();
    const weaker = RatchetMerge.loosened(JSON.parse(main) as RatchetLedger, Ratchets.read('ratchets.json'));
    if (weaker.length) { console.log(`LOOSENED AGAINST ${args[0]}, read by a person:\n  ${weaker.join('\n  ')}`); }
  } else if (command === 'remeasure' && args.length === 3) {
    // After a rebase (rebase-register.sh): the keys both sides moved whose census this file's update does not write.
    const [base, ours, theirs] = args.map(file => Ratchets.read(file)) as [RatchetLedger, RatchetLedger, RatchetLedger];
    const commands = RatchetMerge.remeasure(RatchetMerge.both(base, ours, theirs));
    if (commands.length) {
      console.log(`RATCHETS MOVED ON BOTH SIDES, the stricter kept; measure again:\n  ${commands.join('\n  ')}`);
    }
  } else if (command === 'update' && args.length === 0) {
    Texts.keep();
    const counts = SpecHorizons.census();
    const empty = EmptyWords.count();
    PerkForms.reread();
    const sheet = SheetCensus.count(SheetCensus.census()), perks = PerkMap.coverage();
    const writers = KyrWriters.census(), writersKept = KyrWriters.kept();
    const more = Object.entries({ ...writers.files, templates: writers.templates })
      .filter(([file, value]) => value > ({ ...writersKept.files, templates: writersKept.templates }[file] ?? 0));
    if (more.length) { throw new Error(`Kyr writers increased: ${more.map(([file]) => file).join(', ')}`); }
    const measured: RatchetLedger = { ...Ratchets.falling('canon-ports', CanonPorts.count()),
      ...Ratchets.falling('canon-reads', CanonReads.count()),
      ...Ratchets.falling('presenter-reads', PresenterReads.count()),
      ...Ratchets.falling('player-contract', PlayerContract.count()),
      ...Ratchets.falling('book-links', BookLinks.read().counts),
      ...Ratchets.falling('book-repetition', BookRepetition.read().repeated),
      ...Ratchets.falling('memo-census', MemoCensus.count()),
      ...Ratchets.falling('empty-words', { indeterminate: empty.indeterminate.length, similes: empty.similes.length,
        stock: empty.stock.length }),
      ...Ratchets.falling('sheet-census', { ...sheet }),
      ...Ratchets.falling('kyr-writers.files', writers.files),
      ...KyrModern.improvements(KyrModern.counted(KyrCensus.run())),
      ...Ratchets.falling('layers', RatchetEdges.measure(Ratchets.group('layers'), Layers.edges())),
      ...Ratchets.falling('rules-apart', RatchetEdges.measure(Ratchets.group('rules-apart'), RulesApart.beside())),
      ...Ratchets.falling('rules-named', RulesApart.count()),
      ...Ratchets.falling('cycles', RatchetEdges.measure(Ratchets.group('cycles'), Cycles.edges())),
      ...Ratchets.falling('generated-kyr', GeneratedKyr.readBack()),
      ...Ratchets.falling('script-kyr', ScriptKyr.census()),
      ...Ratchets.falling('weakness', WeaknessCensus.count()),
      ...ItemPipeline.rising(), ...SpellPipeline.rising(), ...CreaturePipeline.rising(),
      ...KnowledgeRatchets.improvements(Ratchets.read('ratchets.json'), KnowledgeDoor.count()),
      ...Ratchets.falling('engine-word-reads', EngineWordReads.limits()),
      'spec-horizons.horizon': { direction: 'max' as const, value: counts.horizon },
      'spec-horizons.rules': { direction: 'min' as const, value: counts.rules },
      'clause-load.heavy': { direction: 'min' as const, value: ClauseCensus.count(true).reduce((n, c) => n + c.heavy.length, 0) },
      'clause-load.pages': { direction: 'min' as const, value: ClauseCensus.pages(10).length },
      'clause-load.chapters': { direction: 'min' as const, value: ClauseCensus.chapters(5).length },
      'answer-census.mean': { direction: 'min' as const, value: AnswerCensus.read().mean },
      'label-lint': { direction: 'min' as const, value: LabelLint.read().length },
      'perk-map.boosted': { direction: 'max' as const, value: perks.boosted },
      'perk-map.tradedOff': { direction: 'max' as const, value: perks.tradedOff },
      'kyr-writers.templates': { direction: 'min' as const, value: writers.templates },
      'untimed-specs': { direction: 'min' as const, value: Ratchets.untimed() },
      'suite.minutes': { direction: 'min' as const, value: KeptTime.held() },
      'browser.minutes': { direction: 'min' as const, value: KeptTime.held(KeptTime.times(KeptTime.browser)) },
      'small.whole': { direction: 'min' as const, value: SmallLane.held(Ratchets.read('ratchets.json')['small.whole']!.value) },
      ...Ratchets.falling('sound', await SoundHeld.count()),
      'world-starters': { direction: 'min' as const, value: WorldStarters.list().length },
      'pages-unread': { direction: 'min' as const, value: PagesUnread.list().length },
      'creation.presses': { direction: 'min' as const, value: CreationPresses.total() },
      'prices.handwritten': { direction: 'min' as const, value: KyrPrice.count() } };
    Ratchets.update(measured);
    await QualityBaseline.write();
    await QuantityBaseline.write();
  } else {
    throw new Error('Usage: bun scripts/ratchets.ts merge <base> <ours> <theirs> | remeasure <base> <ours> <theirs>'
      + ' | loosened <revision> | update');
  }
}