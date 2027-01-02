import { describe, expect, it } from 'bun:test';
import scenery from '../data/paintings/scenery.json';
import { Scenery } from '../src/ui/scenery';
import type { PlaceRef, Screen } from '../src/presentation/screen-types';
import { Tiny } from './support/tiny';

// A scene's painting is of the kind of place it is (the owner and two fresh playtests, 7 November): a taproom had
// been a vaulted cathedral library, a spider nest the same library, a tower a log cabin, the rat-runs a tropical palm
// grotto, a necromancer's study figures at a well, a market woodland, a town gate a mountain range, every barrow room
// one painting, and one lane of sheep the road, the bridge-foot and the forge. Each place here is written as the
// generators write it (its id, its name, what it lies within); its painting is one of its kind's, or none where the
// corpus has nothing of the kind, and never one known to be wrong for it.
class Scene {
  static readonly region: PlaceRef = { id: 'region', name: 'Marshfen', kind: 'region' };
  static readonly town: PlaceRef = { id: 'region__s2', name: 'Millholm', kind: 'settlement' };
  static of(place: PlaceRef, within: PlaceRef[] = [Scene.town]): Screen {
    return { path: [Scene.region, ...within, place], place, dark: false,
      region: { areas: [], terrain: 'forest', edges: [], within: {} },
      date: { short: '', long: 'the 25th of Haysel; summer' } } as unknown as Screen;
  }
  static room(id: string, name: string, more: Partial<PlaceRef> = {}): PlaceRef {
    return { id, name, kind: 'room', ...more };
  }
  static seen(place: PlaceRef, within?: PlaceRef[]): string | undefined {
    return Scenery.seen(Scene.of(place, within));
  }
}
const under = { underground: true };
const vaults = ['library', 'cathedral', 'colonnade', 'narthex', 'well', 'grotto'];

describe('the painting of a place', () => {
  // The way in through a country in winter is a winter's country, even where the country's own paintings are all of
  // leaf (OR-46: "snowy, Deepwinter" over a summer wood); in summer never a winter painting.
  // A painting of a season is shown in it alone (the owner's lake and oak pasture in four seasons, 21 November): over
  // forty places of a forest country, no season draws another's, and winter draws its own.
  it('shows a season\'s painting only in its season', () => {
    const tied = scenery as unknown as Record<string, string[]>;
    const seasons = ['spring', 'summer', 'autumn', 'winter'];
    for (const season of seasons) {
      const drawn = Array.from({ length: 40 }, (_, i) => Scenery.of({ ...Scene.of({ id: `region__w${i}_wood`,
        name: 'the wood', kind: 'wild' }, []), date: { short: '', long: `the 1st; ${season}` } } as Screen));
      const others = new Set(seasons.filter(s => s !== season).flatMap(s => tied[s] ?? []));
      expect(drawn.filter(d => d && others.has(d))).toEqual([]);
      if (season === 'winter') { expect(drawn.some(d => d && tied.winter!.includes(d))).toBe(true); }
      // And a room's: the tops of forty towers, none drawing another season's painting (Scenery.inside).
      const rooms = Array.from({ length: 40 }, (_, i) => Scenery.seen({ ...Scene.of(Scene.room(`tower${i}__top`,
        'the top of the tower'), [{ id: `tower${i}`, name: 'The tower', kind: 'site' },
        { id: `tower${i}__inside`, name: 'Inside the tower', kind: 'level' }]),
      date: { short: '', long: `the 1st; ${season}` } } as Screen));
      expect(rooms.filter(d => d && others.has(d))).toEqual([]);
    }
  });
  it('agrees with the season on the way in', () => {
    const road: PlaceRef = { id: 'region__w1_road', name: 'the road into Pardaael', kind: 'wild' };
    const on = (long: string) => ({ ...Scene.of(road, []), date: { short: '', long } }) as Screen;
    expect(Scenery.winter.has(Scenery.approach(on('the 12th of Deepwinter; winter'))!)).toBe(true);
    expect(Scenery.winter.has(Scenery.approach(on('the 25th of Haysel; summer'))!)).toBe(false);
  });
  it('is of a town\'s rooms by what each is, never a vault of a church or a library', () => {
    const inn: PlaceRef = { id: 'region__s2_inn', name: 'the Ancient Boar', kind: 'building' };
    const taproom = Scene.seen(Scene.room('region__s2_taproom', 'the taproom of the Ancient Boar'), [Scene.town, inn]);
    expect(['scene-inn-town', 'scene-inn-village', 'scene-inn-hamlet']).toContain(taproom!);
    expect(['scene-inn-town', 'scene-inn-village', 'scene-inn-hamlet']).toContain(Scene.seen(Scene.room('region__s3_taproom', 'Milo\'s alehouse'))!);
    expect(['scene-apothecary', 'scene-alchemist-still']).toContain(Scene.seen(Scene.room('region__s1_shop', 'Falkor\'s herb-shop'))!);
    expect(['scene-counting-house', 'scene-cache']).toContain(Scene.seen(Scene.room('region__s1_jewelry', 'Joan\'s jewel-shop'))!);
    expect(Scene.seen(Scene.room('region__s1_scriv', 'the scrivener\'s'))).toBe('scene-scriveners');
    expect(['scene-stable', 'scene-town-stable', 'scene-byre']).toContain(Scene.seen(Scene.room('region__s2_byre', 'the byre'))!);
    // A forge: the owner's smithy with no smith in it (7 November); before it, a dim ground.
    expect(['scene-forge', 'scene-ironmongery']).toContain(Scene.seen(Scene.room('region__s3_forge', 'the smithy'))!);
    for (const [id, name] of [['region__s2_taproom', 'Corrin\'s alehouse'],
      ['region__s2_chandlery', 'Wat\'s chandlery'],
      ['region__s2_shrine', 'the shrine of Boann'], ['region__s2_houses', 'the houses of Millholm']] as const) {
      expect(vaults).not.toContain(Scene.seen(Scene.room(id, name)));
    }
  });
  it('is of a town\'s open places by what each is: a market a street, a gate a wall, a road a road', () => {
    expect(['scene-market', 'scene-fishmonger']).toContain(Scene.seen(Scene.room('region__s1_green', 'the market-place of Newmeet'))!);
    const foot = Scene.room('region__s2_green', 'the bridge-foot at Brightbridge');
    const gate = Scene.room('circus__rest_gate', 'the gatehouse of the King\'s Rest');
    const road = Scene.room('region__s1_s4_way', 'the road between Newmeet and Brockfield');
    expect(['scene-bridge', 'bridge', 'arcadia']).toContain(Scene.seen(foot)!);
    expect(Scene.seen(gate)).toMatch(/^scene-castle/);
    expect(['scene-valley-road', 'scene-road', 'scene-road-night', 'scene-country-lane', 'scene-country-lane-dawn',
      'scene-country-lane-dusk', 'scene-country-lane-night']).toContain(Scene.seen(road, [])!);
    const camp = Scene.room('region__s5_green', 'the camp at Windscar');
    expect(Scene.seen(camp)).toBe('scene-village-square');
    // No lane of sheep for the road, the bridge-foot or the forge; no wood for a market; no mountains for a gate.
    expect(Scene.seen(road, [])).not.toBe('herd');
    const market = Scene.seen(Scene.room('region__s1_green', 'the market-place'));
    expect(['grove', 'forest', 'gale', 'herd']).not.toContain(market);
    expect(['bridge', 'idyll']).not.toContain(Scene.seen(gate));
  });
  // OR-13430 (29 December): the gate a life's first village is left by, told as a gap in a paling with a trader's cart
  // beside it, had been the broken arch of a ruined keep. A walled town's gate, and a castle's, are as they were.
  it('is of a village\'s gate by the country it opens on, at every hour and season, and of no castle or keep', () => {
    const village: PlaceRef = { id: 'region__s1', name: 'Grovewatch', kind: 'settlement' };
    const at = Scene.of(Scene.room('region__s1_shop', 'the gate of Grovewatch'), [village]);
    const shown = (terrain: string, season: string, weather: string, daylight: string) => Scenery.seen({ ...at, weather,
      region: { ...at.region, terrain }, expedition: { daylight }, date: { short: '', long: `the 1st; ${season}` } } as
      unknown as Screen) ?? 'none';
    const drawn = (terrain: string) => new Set(['spring', 'summer', 'autumn', 'winter'].flatMap(season =>
      ['fair', 'rain', 'fog', 'snow'].flatMap(weather => ['day', 'evening', 'night'].map(daylight =>
        shown(terrain, season, weather, daylight)))));
    for (const terrain of ['forest', 'mountain', 'frost', 'marsh']) {
      expect([...drawn(terrain)].filter(p => !/-lane|hamlet|village|coast|tundra|reed|bog/.test(p))).toEqual([]);
    }
    expect(shown('forest', 'summer', 'fair', 'day')).toBe('scene-meadow-lane');
    expect(Scene.seen(Scene.room('region__s4_gate', 'the gate of Orlay'))).toMatch(/gate|castle|keep/);
  });
  it('is of what lies under a town by what it is, and of no grotto, library or well', () => {
    const cellar = Scene.seen(Scene.room('region__s2_u_cellar', 'the corn-store cellar', under));
    expect(['scene-cellar', 'scene-salt-warehouse']).toContain(cellar!);
    // The hole's own room, a stock opening's (OR-7913): a farm's dug store, never the
    // orchard over it, whose fields are seen only from the open (OR-8823: a blank field, its first steps lit).
    expect(['scene-cellar', 'scene-grain-cellar']).toContain(Scene.seen(Scene.room('region__s2_hole_hole',
      'the hiding-hole under the orchard', under))!);
    for (const [id, name] of [['region__s2_u_warren', 'the rat-runs'], ['region__s2_u_nest', 'the nest'],
      ['region__s2_u_brood', 'the brood-chamber'], ['region__s2_u_drain', 'the old drain']] as const) {
      // The owner's paintings of 8 November: the runs and the drain, a burrow or a culvert; the brood, its webbed cave.
      expect(['scene-burrow', 'scene-sewer-drain', 'scene-spider-chamber']).toContain(Scene.seen(Scene.room(id, name, under))!);
    }
    // A sealed vault's own painting among them: the crypt's, lit by a window, is not one under the ground (S3-4).
    const dead = ['scene-crypt', 'scene-ossuary', 'scene-barrow-interior', 'perdition', 'scene-vault-sealed'];
    const crypt = Scene.seen(Scene.room('region__s2_u_crypt', 'the crypt', under));
    const ossuary = Scene.seen(Scene.room('region__s2_u_ossuary', 'the ossuary', under));
    const vault = Scene.seen(Scene.room('region__s2_u_vault', 'the sealed vault', under));
    for (const v of [crypt, ossuary, vault]) { expect(dead).toContain(v!); }
    expect(new Set([crypt, ossuary, vault]).size).toBe(3);
    expect(Scene.seen(Scene.room('x__study', 'the necromancer\'s study'))).toBe('scene-necromanteion');
  });
  it('is of a site by its kind, and varies from room to room of a barrow', () => {
    const site: PlaceRef = { id: 'region__s1_ud_site', name: 'the barrow under Newmeet', kind: 'site' };
    const level: PlaceRef = { id: 'region__s1_ud_barrow', name: 'the passage-grave', kind: 'level' };
    const rooms = [['mouth', 'the forecourt'], ['passage', 'the long passage'], ['chamber', 'the cross-chamber'],
      ['back_stone', 'the back-stone'], ['recess', 'a side recess'], ['recess2', 'the north recess'],
      ['vent', 'the light-box']]
      .map(([id, name]) => Scene.seen(Scene.room(`${level.id}_${id}`, name!, under), [site, level]));
    // Each of its parts as a barrow's: a forecourt with its seal-stone, a passage of slabs, a corbelled chamber, a
    // recess, not a cathedral's hall or a scholar's room (Mission 20's third cold round).
    expect(rooms.slice(0, 5)).toEqual(['scene-barrow-forecourt', 'scene-barrow-passage', 'scene-barrow-chamber',
      'scene-barrow-chamber', 'scene-barrow-recess']);
    expect(new Set(rooms).size).toBeGreaterThanOrEqual(3);
    // A barrow known by a name and no kind (Dolorechies) is what the map marks its ground for.
    const named: PlaceRef = { id: 'region__w1_site', name: 'Dolorechies', kind: 'site' };
    const end = Scene.room('region__w1_end', 'the round chamber', under);
    const marked = { ...Scene.of(end, [named]), region: { areas: [], terrain: 'forest', edges: [], within: {},
      land: { ground: 'region__w1', marks: [{ id: 'region__w1', kind: 'barrow' }] } } } as unknown as Screen;
    expect(Scenery.seen(marked)).toBe('scene-barrow-chamber');
    const wild: PlaceRef = { id: 'region__z1', name: 'Birchwood', kind: 'wilderness' };
    const tower: PlaceRef = { id: 'tower__tower', name: 'The tower', kind: 'site' };
    expect(Scenery.seen(Scene.of(tower, [wild]))).toBe('scene-lone-tower');
    const inside: PlaceRef = { id: 'tower__inside', name: 'Inside the tower', kind: 'level' };
    expect(Scene.seen(Scene.room('tower__hall', 'the tower hall'), [wild, tower, inside])).toBe('scene-broken-keep-tower');
    const roof = Scene.room('tower__roof', 'the tower roof');
    expect(Scene.seen(roof, [wild, tower, inside])).toBe('scene-tower-roof');
    // A room named for what it would be in the open ("the crossing") deep in a mine is of the mine, not a ford.
    const mine: PlaceRef = { id: 'region__s2_ud_adit', name: 'the adit level', kind: 'level' };
    const crossing = Scene.room('region__s2_ud_adit_crossing', 'the crossing', under);
    expect(['scene-mine-gallery', 'scene-mine-shaft', 'scene-mine-tunnel']).toContain(Scene.seen(crossing, [site, mine])!);
    const cave: PlaceRef = { id: 'raidersHold__lair', name: 'the cave', kind: 'site' };
    expect(['scene-cave', 'scene-crystal-grotto', 'scene-cave-mouth-interior'])
      .toContain(Scene.seen(Scene.room('raidersHold__cavern', 'the smoky cavern', under), [wild, cave])!);
    expect(Scene.seen(Scene.room('sink__nest', 'the nest', under), [wild, cave])).not.toBe('library');
  });
  it('is of a small town\'s own places, not a castle\'s or a chapel\'s', () => {
    // The owner's paintings of 10 November: Brockminster's gate-yard had been a gothic castle's, the lanes a chapel.
    const open = { open: true };
    expect(Scene.seen(Scene.room('region__s2_gate', 'the gate-yard', open))).toBe('scene-village-gate-yard');
    expect(['scene-town-lane', 'scene-town-lanes', 'scene-alley', 'scene-town-alley-fog', 'scene-town-alley-rain'])
      .toContain(Scene.seen(Scene.room('region__s2_lanes', 'the lanes behind Millholm', open))!);
    expect(Scene.seen(Scene.room('region__s2_houses', 'the houses of Millholm', open))).toBe('scene-town-houses');
    // Porthalen's customs-house, a counter and a barred window, had been a cottage room with a bed (S3-4).
    expect(['scene-counting-room', 'scene-accountancy', 'scene-accountancy-night'])
      .toContain(Scene.seen(Scene.room('drove__customs', 'the customs-house', { indoors: true }))!);
    expect(['scene-vault-sealed', 'scene-crypt', 'scene-ossuary'])
      .toContain(Scene.seen(Scene.room('region__s2_u_vault', 'the sealed vault', under))!);
    expect(Scene.seen(Scene.room('region__s2_green', 'the landing at Millholm', open))).toBe('scene-landing');
    expect(['scene-boat-sheds', 'scene-boat-sheds-rain', 'scene-shipwright'])
      .toContain(Scene.seen(Scene.room('region__s2_sheds', 'the boat-sheds', open))!);
    expect(['scene-counting-room', 'scene-accountancy', 'scene-accountancy-night'])
      .toContain(Scene.seen(Scene.room('region__w7_counting', 'the counting-room'))!);
    expect(Scene.seen(Scene.room('region__w7_store', 'the warehouse'))).toBe('scene-warehouse');
  });
  // An author's choice of an old master gives way to the kind's commissioned painting (the owner, 25 November).
  it('keeps the painting an author chose for a place of theirs, where it is commissioned', () => {
    expect(Scenery.places.fellowship__hall_a).toBe('scene-great-house');
    expect(Scene.seen(Scene.room('fellowship__hall_a', 'the hall'), [])).toBe('scene-great-house');
    expect(Scenery.places.infinite_library_threshold).toBeUndefined();
    expect(Scene.seen(Scene.room('infinite_library_threshold', 'the threshold of the Library'), [])).toMatch(/^scene-/);
  });
});
// OR-13432 (29 December, DR-510): in the rain a life's first village had been a town's back lane, its green, its
// smithy and its church alike, and on a fair day its church, "a long stone under a low roof", a marble temple in the
// sun. Its places as their pages tell of them, at every hour, season and weather, lit or in the dark; a town keeps
// its lanes.
describe('the painting of a village', () => {
  it('is of its places as their pages tell of them, in any sky, and never of a town\'s', () => {
    const site: PlaceRef = { id: 'region__s1_wood', name: 'the old woods above Grovewatch', kind: 'site' };
    const drawn = (id: string, name: string, o: Partial<PlaceRef> & { terrain?: string; daylight?: string[] } = {}) => {
      const { terrain = 'forest', daylight = ['day', 'evening', 'night'], ...more } = o;
      const place = Scene.room(`region__s1_${id}`, name, more), out: [string, boolean][] = [];
      const town: PlaceRef = { id: 'region__s1', name: 'Grovewatch', kind: 'settlement', village: true };
      const at = Scene.of(place, id === 'wood_edge' ? [town, site] : [town]);
      for (const season of ['spring', 'summer', 'autumn', 'winter']) {
        for (const weather of ['fair', 'cloudy', 'rainy', 'stormy', 'foggy', ...season === 'winter' ? ['snowy'] : []]) {
          for (const hour of daylight) {
            for (const dark of hour === 'day' ? [false] : [false, true]) {
              const screen = { ...at, weather, dark, region: { ...at.region, terrain }, expedition: { daylight: hour },
                date: { short: '', long: `the 1st; ${season}` } } as unknown as Screen;
              out.push([Scenery.seen(screen) ?? 'none', Scenery.indoor(screen)]);
            }
          }
        }
      }
      return { shown: [...new Set(out.map(([p]) => p))].sort(), within: new Set(out.map(([, x]) => x)) };
    };
    const about = /^scene-(town-green|village-|hamlet$|valley-hamlet|country-lane-winter)/;
    for (const terrain of ['forest', 'mountain']) {
      const green = drawn('green', 'Grovewatch green', { terrain }).shown;
      const smithy = drawn('smithy', 'the smithy', { terrain, open: true }).shown;
      expect([...green, ...smithy].filter(p => !about.test(p))).toEqual([]);
      // Seen from within, whatever the sky: a stone under shingles; a hearth, herbs and a bed behind a curtain.
      expect(drawn('shrine', 'the church of Arawn', { terrain }))
        .toEqual({ shown: ['scene-woodland-shrine'], within: new Set([true]) });
      expect(drawn('taproom', 'Arannis\'s house', { terrain, daylight: ['day'] }))
        .toEqual({ shown: ['scene-rustic-home'], within: new Set([true]) });
      expect(drawn('taproom', 'Arannis\'s house', { terrain, daylight: ['evening', 'night'] }).shown)
        .toEqual(['scene-hearth']);
    }
    const edge = { open: true };
    expect(drawn('wood_edge', 'the edge of the old woods', edge).shown
      .filter(p => !/^scene-(woodland-|forest|enchanted-glade|large-oak)/.test(p))).toEqual([]);
    expect(drawn('wood_edge', 'the head of the lane', { ...edge, terrain: 'mountain' }).shown
      .filter(p => !/^scene-(pass$|valley-(autumn|night|winter)$)/.test(p))).toEqual([]);
    expect(drawn('wood_edge', 'the end of the causeway', { ...edge, terrain: 'marsh' }).shown)
      .toEqual(['scene-bog', 'scene-reed-landing']);
    // By day in the rain at midsummer, the village in the rain; and a town's lane there, for a town.
    const rain = (place: PlaceRef, town: PlaceRef) => Scenery.seen({ ...Scene.of(place, [town]), weather: 'rainy',
      expedition: { daylight: 'day' } } as unknown as Screen);
    expect(rain(Scene.room('region__s1_green', 'Grovewatch green'), { ...Scene.town, id: 'region__s1', village: true }))
      .toBe('scene-village-overview-rain');
    expect(rain(Scene.room('region__s2_yard', 'Millholm'), Scene.town)).toBe('scene-town-alley-rain');
  });
  it('knows a village by its size, as the world has it', async () => {
    const t = await Tiny.start(`
      Place green "The green" is room within thorp. Place square "The square" is room within burg.
      Place thorp "Thorp" is settlement. Place burg "Burg" is settlement.
      Initially Assert townSize(thorp, size_village). Initially Assert townSize(burg, size_town).
      Passage road "the road" is road between green and square taking 1 hours.
      Company party "You" of 1 at green.
      Goal false.`, { horizon: ['inhabitants'] });
    const village = () => t.look().screen.path.filter(p => p.village).map(p => p.name);
    expect(village()).toEqual(['Thorp']);
    await t.play('>square');
    expect(village()).toEqual([]);
  });
});
describe('the painting of a great building', () => {
  // A great church, a nave and a castle's hall, each an inside of its own size (OR-14052): an abbey's church had been a
  // wayside stone under shingles, a minster's nave a plain lived-in room, a castle's great hall its bailey in the sun.
  it('is of a church, a nave and a hall by the size of what each is in', () => {
    const at = (kind: string, id: string, name: string): PlaceRef => ({ id, name, kind });
    const laid = (id: string, name: string, of: string) => Scene.seen(Scene.room(`x__${id}`, name,
      { indoors: true, planned: true }), [at('site', 'x__house', of), at('level', 'x__floor_0', 'the ground floor')]);
    const nave = (name: string, id: string, of: string) =>
      Scene.seen(Scene.room('y__nave', name, { indoors: true }), [Scene.town, at('building', `y__${id}`, of)]);
    expect([laid('church', 'the church', 'the abbey'), nave('the nave of the Minster', 'minster', 'the Minster'),
      nave('the nave of the Lamp', 'church', 'the Church of the Lamp'), nave('Saint Ebba\'s', 'ebbas', 'Saint Ebba\'s')])
      .toEqual(Array(4).fill('scene-cathedral'));
    expect([nave('the nave of Saint Eadred\'s', 'chapel', 'the chapel of Saint Eadred'),
      laid('ward_chapel', 'the chapel', 'the castle'), laid('commons_chapel', 'the chapel', 'the academy')])
      .toEqual(Array(3).fill('scene-adyton'));
    // A laid room's id is the way it was come to, and only its last word its own.
    expect([laid('works_bailey_ward_board_hall', 'the great hall', 'the castle'), laid('commons_board', 'the hall', 'the academy'),
      laid('works_keep_great', 'the keep\'s great hall', 'the castle')]).toEqual(Array(3).fill('scene-great-hall'));
    expect(laid('cloister_crossing_frater', 'the frater', 'the abbey')).toBe('scene-commandery');
    expect(laid('gatehouse_gatehall', 'the gate-hall', 'the castle')).not.toBe('scene-great-hall');
    // On a foggy day too, whose sky is not seen from within; by night there is none, and the page is dim.
    const church = (weather: string, daylight: string) => Scenery.seen({ ...Scene.of(Scene.room('x__church', 'the church',
      { indoors: true }), [at('site', 'x__house', 'the abbey')]), weather, expedition: { daylight } } as unknown as Screen);
    expect([church('foggy', 'day'), church('fair', 'night')]).toEqual(['scene-cathedral', undefined]);
    // A nave cut in a glacier has nothing painted of it: a dim ground, and never a room somebody lives in.
    const ice = ['nave', 'choir', 'lake'].map(id => laid(id, `the ${id}`, 'the nave in the ice'));
    expect(ice).toEqual([undefined, undefined, undefined]);
    // And a church of a village is what its page tells of it.
    expect(Scene.seen(Scene.room('region__s1_shrine', 'the church of Orlay'))).toBe('scene-woodland-shrine');
  });
});

describe('a place under a roof', () => {
  // In fog a draper's, which its own page calls a long dim shop, had been a street of the town, as it was said to be
  // out of doors (OR-14401).
  it('is of the room in any weather', () => {
    const shop = Scene.room('pentrice__draper', 'Mistress Pardew\'s draper\'s', { indoors: true });
    for (const weather of ['fog', 'rain', 'snow', 'clear']) {
      expect(Scenery.seen({ ...Scene.of(shop), weather })).toBe('scene-clothier');
    }
  });
});
