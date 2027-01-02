import type { Entry, Frame } from '../../src/creation/protocol';
import type { Question } from '../../src/frame/talk-question';
import type { PlaceAsked } from '../../src/frame/place-question';
import type { Priced } from '../../src/frame/trade-question';
import type { TalkAsked } from '../../src/frame/talk-question';
import type { CharacterSheet, DevelopmentOption } from '../../src/presentation/character-sheet';
import type { Choice } from '../../src/presentation/choice-list';
import type { DoesRow } from '../../src/presentation/does-rows';
import type { Glance } from '../../src/presentation/glance-types';
import type { Leaf } from '../../src/presentation/narrator';
import type { CombatScreen, CombatantRow, MemberRow, Screen } from '../../src/presentation/screen-types';
import type { AppState } from '../../web/reader/reader-app';
import { ToldFields } from './told-fields';

// Every field of the frame, and whether each dress of the page tells it (OR-11914): 'both', said in words by the
// painted page and the Spectrum; else who leaves it out and why, or that it is told by neither, being an id, a count or
// a hint the rows and the telling are made from. A field the engine gains is in none of these lists, and nothing here
// compiles (ToldFields names it) until somebody decides whether the player of each dress is to be told it: the
// Spectrum, the site's own dress, had fallen some forty behind with no test to say so (the impatient presser of 26
// December). test/small/both-dresses holds the claims made here of a fight and a sheet to the pages as drawn.
export class DressVerdicts {
  static readonly combat = new ToldFields<CombatScreen>().all({
    both: ['whose', 'head', 'grind', 'halted', 'threshold', 'coming', 'foes', 'allies', 'moment',
      'reckoned', 'known', 'standing', 'order', 'laws', 'exchanges', 'after', 'cost', 'onward'],
    'engine: what an order keeps back, and how the fight would go so, is said on the order\'s own rows (FightPace)':
      ['spared'],
    'engine: whose turn, how it went and what can be done are said by whose, exchanges and the hand\'s rows':
      ['turn', 'actor', 'actorName', 'ours', 'outcome', 'you', 'round', 'abilities', 'unavailable', 'danger', 'log'],
    'engine: a fight\'s clock is seen on each fighter and never named (DR-482), and the order followed is said on its row':
      ['time', 'company'],
    'engine: a fight of copies says so in the words its cost is told under (FightTold.end)': ['rehearsed'],
    'engine: a fight that plays itself says so by its rows, the hand\'s (TrialBook.watched)': ['watched'],
    'painted only: which of its two layouts to draw; the Spectrum has the one the hint was named for': ['stage', 'layout'],
  });
  static readonly combatant = new ToldFields<CombatantRow>().all({
    both: ['name', 'told', 'line', 'hp', 'maxHp', 'barrier', 'temporary', 'statuses', 'down', 'yielded', 'intent', 'harm',
      'acting'],
    'engine: a hint of how large a foe is drawn, by each dress in its own room (GreatFoe, test/small/great-foe)': ['great'],
    'engine: what a spell can still be cast from is said on the hand\'s own rows': ['id', 'mana', 'maxMana', 'slots', 'maxSlots'],
    'neither: the company\'s lore tells what a foe shrugs off, where it knows (CombatScreen.known)': ['defenses'],
    'painted only: a likeness; the Spectrum draws a foe\'s as a sprite and none of the company\'s in a fight': ['face'],
    'painted only: how near each is to acting; the Spectrum tells who comes next, in order, and once': ['readiness'],
    'spectrum only: a person\'s calling by its small figure, where the painted page has room for their face': ['trade'],
  });
  static readonly member = new ToldFields<MemberRow>().all({
    both: ['name', 'line', 'background', 'level', 'hp', 'maxHp', 'mana', 'maxMana', 'progress', 'conditions', 'boons',
      'fallen', 'sheet', 'development', 'made', 'portrait', 'face'],
    'engine: said on a companion\'s own page (HeroPage), whose words both draw': ['terms'],
    'engine: the sheet, the progress and the menu are made of them': ['id', 'ref', 'calling', 'slots', 'maxSlots', 'spells',
      'abilities', 'attributes', 'acts', 'overlays', 'gold', 'next', 'experience', 'toward', 'likeness'],
    'neither: an emblem is a sign for the words beside it': ['emblems'],
  });
  static readonly sheet = new ToldFields<CharacterSheet>().all({
    both: ['qualities', 'fighting', 'saves', 'skills', 'battle', 'does', 'spellcasting', 'burden', 'specialty', 'born',
      'apart', 'heart', 'perks', 'persona'],
    'painted only: the hero\'s page of spells known, which are the acts here': ['known'],
    'painted only: the body plan\'s empty places; what is worn says so on its own row in both': ['worn'],
  });
  static readonly act = new ToldFields<DoesRow>().all({
    both: ['name', 'kind', 'level', 'yet', 'dice', 'average', 'cost', 'left', 'needs', 'dc', 'text'],
    'engine: said by the act\'s own rule (text), which the Spectrum reads out and the painted page sets as figures':
      ['does', 'hits', 'first'],
    'neither: an id, and where it comes from': ['id', 'from'],
    'engine: why it is not offered now, said on the page of what can be done (SheetFacts.waiting)': ['afield'],
    'painted only: an emblem beside its name': ['emblem'],
  });
  static readonly development = new ToldFields<DevelopmentOption>().all({
    both: ['name', 'text', 'changes', 'opens'],
    'engine: which row it is and what it sends': ['kind', 'id', 'command'],
    'painted only: a way that cannot be taken now is no row, and the painted page lists it with its reason': ['why'],
  });
  static readonly leaf = new ToldFields<Leaf>().all({
    both: ['heading', 'situation', 'presence', 'changed', 'exchange', 'sure', 'glanced', 'toasts', 'journey', 'roll',
      'recap', 'glance'],
    'engine: told within the parts of the scene (SceneTold), or for a client that asks': ['gone', 'moved', 'travel', 'shelter',
      'prologue'],
    'painted only: the sky as an instrument to be opened; the Spectrum\'s air is drawn and its word said (ZxSky)':
      ['instruments'],
  });
  static readonly frame = new ToldFields<Frame>().all({
    both: ['title', 'screen', 'entries', 'leaf', 'question', 'combat', 'opening', 'ending', 'travel', 'bound', 'repeat',
      'atmosphere', 'serial', 'rehearsal'],
    'neither: drawn by the floor that is walked (Walked); both have it at the mill itself, in its words': ['abroad'],
    'engine: read by the oracle, the census and the seasons of the books': ['revision', 'chronicle', 'transcript', 'timing'],
  });
  static readonly question = new ToldFields<Question>().all({
    both: ['talk', 'place', 'fight', 'armed', 'marks', 'opening', 'told', 'hand', 'books'],
    'engine: which step is asked and which views it draws': ['focus', 'views'],
    'painted only: the Spectrum turns to what the lenses hold by the place\'s own pages (PlaceAsked.lens)':
      ['lenses', 'lens', 'ways', 'resting'],
  });
  static readonly place = new ToldFields<PlaceAsked>().all({
    both: ['rows', 'page', 'marks', 'controls', 'depths', 'says', 'back', 'self', 'lit'],
    'engine: how the four were reached': ['promoted', 'others'],
    'painted only: a plain heading over each kind on the pages past the four, whose rows say what they are': ['groups'],
    'spectrum only: the turn to the lenses\' rest, which the painted page has as lenses': ['lens', 'within'],
  });
  static readonly talk = new ToldFields<TalkAsked>().all({
    both: ['talk', 'dismiss', 'lines', 'rows', 'buys', 'refused', 'marks', 'depths', 'list'],
    'engine: the rows are made of them': ['trading', 'owed', 'own', 'asked', 'opened', 'answers', 'shown', 'page', 'trades', 'sales',
      'services', 'wares', 'short', 'opens', 'onward', 'brings'],
  });
  static readonly choice = new ToldFields<Choice>().all({
    both: ['label', 'children', 'note', 'disabled', 'grave', 'press', 'marks', 'spent', 'priced', 'focus', 'odds', 'harm',
      'stake', 'minutes', 'versus'],
    'engine: whose words, colour or place another field already is': ['rank', 'idle', 'drawnAs', 'id', 'tone', 'command', 'act', 'asks',
      'cast',      'risk', 'gutters', 'roused', 'alone', 'apart', 'instead', 'folds', 'news', 'opens', 'does', 'targets', 'binds', 'to',
      'offTrail', 'moves', 'teaches', 'sways', 'local', 'answer', 'own', 'deed', 'spoken', 'again', 'lesson', 'kindles',
      'costs', 'decides', 'final', 'spends', 'follows', 'looks', 'fails', 'stakeBrief', 'awaited', 'toss', 'titled'],
    'spectrum only: a sheet\'s row says under it what the painted page sets out beside it': ['about'],
    'painted only: an emblem beside its words': ['emblem'],
    'painted only: those a row says the same of, each struck by its own card; the Spectrum has no cards': ['alike'],
  });
  static readonly glance = new ToldFields<Glance>().all({
    both: ['came', 'sight', 'life', 'contents', 'changed', 'acts', 'back', 'spent', 'idle', 'aim', 'continuance', 'goal',
      'next', 'need', 'rail'],
    'engine: what the rows, their marks and the telling are made of': ['arrival', 'asks', 'ways', 'onward', 'begun', 'works',
      'owed', 'sensed',
      'aimed', 'following', 'pointed', 'lead', 'lenses', 'enclosed', 'stood', 'still', 'leads', 'after', 'offer', 'why', 'recourses', 'turn',
      'grounds', 'legs', 'unjustified'],
    'painted only: a likeness of who is here; the Spectrum says who (the setting\'s roll)': ['likenesses'],
    'painted only: the compass is the places lens; the Spectrum lists the ways as rows': ['compass'],
  });
  static readonly screen = new ToldFields<Screen>().all({
    both: ['clock', 'place', 'path', 'date', 'weather', 'party', 'purse', 'bonds', 'aims', 'askedAfter', 'ended', 'expedition', 'engaged', 'warned',
      'dark', 'destinations', 'roads', 'mapped', 'chart', 'region', 'hex', 'trade', 'floors', 'waiting'],
    'engine: what the rows, the notes and the telling are made of': ['title', 'elapsed', 'running', 'prose', 'observed',
      'exits', 'people', 'things', 'items', 'camp', 'knowledge', 'done', 'surfaces', 'deadlines', 'capabilities', 'fresh',
      'map', 'objectives', 'leads', 'paying', 'weighty', 'sought', 'leading', 'aimed', 'unplaced', 'overland', 'around', 'quarters'],
    'neither: laid for a client that draws it, and none does now': ['formations', 'services', 'plan'],
    'painted only: the deeds the company goals list on the first page of a life; the notes hold them in both': ['deeds'],
  });
  // What the page itself holds that a player is told, the engine's words or the browser's (never the frame's).
  static readonly page = new ToldFields<Pick<AppState, 'stalled' | 'error' | 'unkept' | 'help' | 'pending' | 'step' | 'stage'
    | 'story' | 'outdoors' | 'charted' | 'mapPage' | 'walking' | 'ball' | 'aside'>>().all({
    both: ['stalled', 'error', 'unkept', 'help', 'pending', 'step', 'stage', 'story', 'outdoors', 'charted', 'mapPage',
      'ball', 'aside'],
    'painted only: a journey drawn as a mark walked over the board': ['walking'],
  });
  // An entry of the log (StoryTold), and what a ware of a trade says beside its words.
  static readonly entry = new ToldFields<Entry>().all({
    both: ['placeName', 'said', 'lines', 'notes'],
    'engine: whether the place is the last one\'s, and which entries came since': ['id', 'place'],
    'neither: the hour stands in what is told where it matters, and the line for tests': ['at', 'elapsed', 'arrival',
      'tone', 'title'],
  });
  static readonly priced = new ToldFields<Priced>().all({
    both: ['coin', 'left', 'use', 'versus', 'dear'],
    'engine: what a hire\'s coin is for, said in its row\'s own note': ['terms'],
    'spectrum only: a sale\'s price has a plus before it; its row says "Sell" in both': ['fetches'],
  });
  static readonly every = { combat: this.combat, combatant: this.combatant, member: this.member, sheet: this.sheet,
    act: this.act, development: this.development, leaf: this.leaf, frame: this.frame, question: this.question,
    place: this.place, talk: this.talk, choice: this.choice, glance: this.glance,
    screen: this.screen, page: this.page, entry: this.entry, priced: this.priced };
}
