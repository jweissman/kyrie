import type { Bodies } from './kinds';
import type { Beasts } from './beasts';

// Which beast each is made as, by the words of its name: one line to a body, and its names after it. A name of more
// words is heard before one of fewer, and the last in a name before the first. ~: made so passably, until it has a line
// of its own. People are made so too: the one in the round draws them better (web/arenas/figure). The bodies that are not drawn yet are named too, so that what each is wanted by is counted.
type Line = readonly [as: keyof typeof Beasts.all | Exclude<Bodies, 'four' | 'two'>, names: string];

export const kin: readonly Line[] = [
  ['wolf', `wolf, worg, dog, hound, hellhound, warhound, mastiff, jackal, fox~, hyena~, krenshar~, howler~, yeth hound,
    shadow mastiff, barghest~`],
  ['cat', `cat, lion, tiger, leopard, cheetah, panther, hellcat, dragonne~, displacer~, lammasu~, manticore~, chimera~,
    sea cat~, androsphinx~, gynosphinx~, criosphinx~, hieracosphinx~, griffon~, lamia~`],
  ['bear', 'bear, owlbear~, render~, wolverine~, bear form, badger~, tarrasque~, mole~, pass marmot~, hedgehog~'],
  ['boar', 'boar, pig, boar form'],
  ['horse', 'horse, warhorse, pony, mule, donkey, zebra, nightmare, cauchemar, pegasus~, hippogriff~, centaur~, unicorn~, charger~, camel~, dromedary~'],
  ['stag', 'stag, deer, elk'],
  ['ox', 'bison, ox, cow, bull, gorgon, rhinoceros~, rhino~, triceratops~, three horn~, catoblepas~, bulette~'],
  ['elephant', 'elephant~, mammoth~'],
  ['goat', 'goat, ram, sheep~'],
  ['rat', 'rat, dire rat, mouse, rat form, squirrel~, rabbit~, monkey~, hedgehog~, kangaroo rat~, marmot~'],
  ['weasel', 'weasel, ferret, stoat, otter'],
  ['lizard', `lizard, monitor, crocodile, basilisk~, pseudodragon~, shocker lizard, behir~, toad~, frog~, turtle~, tojanida~,
    dragon turtle~, mud skimmer~, shore brooder~, plate back~, lantern neck~`],
  ['ape', 'ape, baboon, girallon~, athach~, skum~, sasquatch'],
  ['man', `human~, dwarf~, duergar~, elf~, drow~, gnome~, svirfneblin~, halfling~, aasimar~, tiefling~, azer~, derro~, janni~, doppelganger~,
    human form~, nymph~, dryad~, pixie~, nixie~, sprite~, satyr~, medusa~, grimlock~, vampire~, noble~, angel~, deva~, solar~,
    archon~, hound archon~, trumpet archon~, erinyes~, succubus~, ghaele~, bralani~, djinni~, efreeti~, ifrit~, lich~,
    kolyarut~, marut~, titan~, discerner~, celestial~, kyton~, mind destroyer~`],
  ['goblin', 'goblin, choker~'],
  ['orc', 'orc, hobgoblin, bugbear, bailiff~'],
  ['gnoll', 'gnoll, hybrid form, hybrid boar form~, leonal, rakshasa, barbazu~, wendigo~'],
  ['kobold', 'kobold, kobold zombie'],
  ['lizardman', 'lizardfolk, troglodyte, sahuagin, locathah, locatah, babau~, hezrou~, barbed devil~, yuanti~, xill~, slaad~'],
  ['ogre', 'ogre, ettin~, ogre mage, titan~'],
  ['giant', 'hill giant~, stone giant~, frost giant~, fire giant~, cloud giant~, storm giant~, giant form~, colossus~, behemoth~'],
  ['troll', 'troll, hag, annis, grendel, ettercap~, drider~, nightwalker~'],
  ['minotaur', 'minotaur, horned devil~, balor~, pit fiend~, glabrezu~, nalfeshnee~, fiend~, gelugon~'],
  ['imp', 'imp~, quasit~, dretch, mephit~, homunculus~, gargoyle~, magmin~, lemure~, vargouille~, grig~, osyluth~, bone devil~'],
  ['golem', 'golem, guardian~, animated object~, clockwork soldier~, automaton, shambling mound~, treant~, zelekhut~, retriever~, colossus'],
  ['skeleton', 'skeleton, bodak~, devourer~, mohrg'],
  ['dead', 'zombie, ghoul, ghast, mummy, wight, revenant, toll widow~'],
  ['bird', `eagle, hawk, owl, raven, roc, crow, falcon, grouse, curlew, lark, hen, harpy, arrowhawk, avoral, cockatrice, vrock,
    achaierai, deinonychus, megaraptor, tyrannosaurus, tyrant, digester, destrachan, fern runner, hook claw, stilt runner,
    hummingbird, dawn piper, ethereal filcher, ethereal marauder`],
  ['bat', 'bat, nightwing, cloaker, darkmantle, sail wing, yrthak, bone kite, glide lizard, rast, stirge'],
  ['serpent', `snake, viper, naga, couatl, worm, centipede, eel, grick, lillend, marilith, salamander, nightcrawler, remorhaz,
    thoqqua, ravid, delver, wyrm`],
  ['swimmer', `shark, whale, orca, porpoise, dolphin, pike, manta ray, aboleth, merfolk, triton, elasmosaurus, plesiosaur`],
  ['insect', `ant, bee, wasp, beetle, mantis, ankheg, formian, rust monster, spider eater, chuul, butterfly, moth, dragonfly,
    bone scuttler, gelugon`],
  ['spider', 'spider, scorpion, aranea, bebilith, retriever'],
  ['armed', `octopus, squid, kraken, hydra, otyugh, roper, chaos beast, assassin vine, violet fungus, tendriculos, mouther,
    xorn, phantom fungus, shrieker`],
  ['shapeless', `elemental, pudding, ooze, jelly, cube, mimic, phasm, wisp, shadow, wraith, spectre, allip, stalker, belker,
    spirit, banshee, air elemental`],
  ['dragon', 'dragon, wyvern, wyrmling, drake, dragon skeleton, pseudodragon, half dragon'],
  ['swarm', 'swarm'],
];
// What it has on its back or its head that its body does not give it.
export const winged: readonly string[] = `griffon, hippogriff, pegasus, manticore, chimera, dragonne, lammasu, androsphinx, gynosphinx, criosphinx,
  hieracosphinx, angel, deva, planetar, solar, erinyes, succubus, balor, pit, imp, quasit, mephit, homunculus, gargoyle, pixie, grig, cornugon,
  trumpet, nalfeshnee, vargouille, celestial, sprite, fiend, yrthak, vrock`.split(',').map(s => s.trim());
// What a word says of its colour: its hide, and what is lighter under it.
export const dyes: Readonly<Record<string, readonly [number, number, number]>> = {
  black: [44, 42, 46], white: [196, 196, 190], polar: [204, 200, 186], winter: [188, 196, 204], frost: [150, 172, 190], ice: [156, 182, 196],
  fire: [136, 62, 40], flame: [150, 70, 40], hellhound: [88, 40, 32], warhound: [92, 40, 32], nessian: [70, 30, 28], nightmare: [34, 32, 38], cauchemar: [28, 26, 32],
  magma: [132, 54, 34], stone: [122, 120, 114], earth: [98, 82, 62], iron: [88, 92, 98], clay: [134, 98, 72], flesh: [142, 122, 104], salt: [190, 186, 178],
  dust: [150, 136, 112], water: [74, 104, 112], sea: [84, 104, 96], green: [84, 100, 66], red: [128, 52, 40], blue: [62, 82, 112], gold: [168, 138, 76], silver: [158, 164, 170],
  brown: [84, 62, 46], shadow: [46, 44, 52], yeth: [40, 36, 42], drow: [58, 56, 66], duergar: [104, 104, 106], storm: [110, 110, 134], cloud: [176, 180, 190], hell: [110, 44, 36],
  cheetah: [170, 140, 90], leopard: [162, 130, 82], tiger: [158, 98, 52], lion: [158, 128, 84], panther: [42, 40, 44], hyena: [128, 112, 88], fox: [150, 88, 50],
  gorgon: [78, 84, 90], crocodile: [84, 90, 66], orc: [104, 108, 84], hobgoblin: [126, 84, 62], bugbear: [110, 88, 60], troll: [92, 106, 82], hag: [96, 104, 92], annis: [72, 78, 98],
  rakshasa: [156, 104, 60], sahuagin: [66, 92, 84], babau: [48, 42, 44], barbed: [104, 78, 56], ghast: [126, 128, 112], mummy: [156, 142, 112], zebra: [172, 168, 160], unicorn: [210, 208, 202],
  pegasus: [206, 202, 194], badger: [110, 108, 104], wolverine: [64, 48, 38], ettercap: [92, 78, 98], minotaur: [88, 62, 46], balor: [96, 38, 32], imp: [122, 50, 40], dretch: [158, 150, 132],
};
