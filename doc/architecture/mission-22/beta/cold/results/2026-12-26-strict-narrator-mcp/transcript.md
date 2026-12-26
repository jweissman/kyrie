# The Long Man — strict narrator cold play (session strict-merrow-1226, seed merrow)

`[capabilities {schemas:true}]` `[start_session → rev 0]`

**Narrator:** *The end of the south road, 17 Leaffall, morning.* "The south road comes up out of the willows into a dale of black, wet-smelling earth. At its head a long green ridge lies across the valley, dead straight, like a sleeper under a blanket." You see the straight ridge above Merrow. You are Elen, elf ranger (12 of 12), with Bran, human warrior (16 of 16), and Dori, dwarf cleric (8 of 8); 20 coin, 2 rations. The road runs on into Merrow, half an hour. You could stop and study that ridge first, rest here, or Dori could brew a minor healing potion from bandages and herbs (an hour; she thinks it likely), or lay Comprehend Languages or Obscuring Mist on one of you, or change which prayers she holds.

**Player:** Before we go in, I study that ridge.

`[command look_closely(longman__ridge) → rev 1]`

**Narrator:** "You look closely at the straight ridge above Merrow. One silver thread comes out of the rushes. It crosses the dyke into the low field. A man in the furrow has taken off his boots. Ask at the well where that water comes from." *(Noted in your book: from the south road you can trace a line of water from the ridge into the low field.)* The road into Merrow lies open.

**Player:** Into the village, then.

`[command go(longman__south_road,longman__green) → rev 2]`

**Narrator:** "A well, a lime tree, grey houses backing onto the hill. The chapel faces the Drowned Ox across the green. Talk at the well stops as you approach." There is a notice on the Ox's door, and the people at the well could be asked about the floodwater. Lanes lead to the Hall yard, the mill race, Gammer Coller's cottage, the chapel, the Ox, and back down the dyke path to the low field.

**Player:** I ask the people at the well where the floodwater comes from.

`[command longman__folk_rushes → rev 3]`

**Narrator:** The people of Merrow answer: "‘Four crowns buys you four spades, or try the miller for nothing. Take the dyke path to the Weeping Springs. Look at the turf under the water before you speak to him.’" *(A question now sits with you: find out why the springs are flooding the low field.)* You could pay the four crowns for spades, take that question up as your own, or read the notice first.

**Player:** Cautious — read the notice before spending anything.

`[command examine(longman__notice) → rev 4]`

**Narrator:** "The notice on the Ox’s door, in a clerk’s hand: WHOEVER LAYS THE MOWER THAT WALKS THE LONG MAN SHALL HAVE FORTY CROWNS OF THE STEWARD. A. VENN, FOR THE LORD." *(Interpretation: a second errand — Aldous Venn will pay forty crowns for the Mower's mask.)* The spades are no longer pressed on you here; the springs question waits to be taken up.

**Player:** The water matters more than the bounty. We resolve to find out why the springs flood.

`[command follow:longman__stem_springs → rev 5]`

**Narrator:** You set your mind to it. *Following: Find out why the springs are flooding the low field.* Daylight; food for two days. The four crowns for spades are on offer again, and the dyke path leads to the low field, twenty minutes.

**Player:** No spades yet; we walk down to the low field to see it.

`[command go(longman__dyke_path,longman__low_field) → rev 6]`

**Narrator:** "Water stands in the furrows. The grass has the fierce green of meadow turning to bog." Paths go on to the Weeping Springs, back to Merrow, or to the mill landing.

**Player:** Is the barefoot man in the furrow here? I'd like a word with him.

**Narrator:** He is not someone you can speak with here; the field offers no such meeting. *(Unsupported wish.)* The spring path runs on up.

**Player:** Then up to the springs.

`[command go(longman__spring_path,longman__springs) → rev 7]`

**Narrator:** "Cold, clear springs well through the turf below the Long Man and feed the mill ditch. You see the spring-heads." The folk said to look at the turf under the water. You could look closely at the spring-heads, prod them with Bran's pole, search here, or — this is your craft, Elen — walk the ditch and read where the water goes (half an hour). Paths climb to the crest and to the Hollow Door.

**Player:** Look closely at the turf under the water, like they said.

`[command look_closely(longman__cuts) → rev 8]`

**Narrator:** "You look closely at the spring-heads. Under the water the turf is cut in clean square bites. A spade did this." *(In your book: someone has cut the Weeping Springs wider with a spade, this year: the edges are still square.)* Your ranger's eye could still read the whole ditch.

**Player:** I walk the ditch and read the ground.

`[command longman__read_the_ground(party,longman__springs,longman__member_party_1) → rev 9]`

**Narrator:** "You walk the spring-ditch end to end with the flat of a hand on the turf, and stop where the grass turns from bent to straight. ‘See how the grass is shorn along the bank? A long blade did that. And under it, older, a channel laid with stone by somebody with a line.’ A flag has been lifted and set back so well that you would have gone past it. Under the flag a drain goes down into the dark, dry, and wide enough for a man bent double, and the air that comes up it smells of wet iron and the inside of a bell." *(In your book: a reeve's drain, older than the Hall's grate, takes some of the springs' water down into the hill.)* The drain leads down to a sluice chamber, half an hour. Dori could still try her potion first.

**Player:** Before we crawl into the dark — Dori, make that healing draught.

`[command make_remedy(longman__member_party_3,minor_healing_potion,longman__party_3__bandages,longman__party_3__herbs) → rev 10, check: Dori's mending 6 vs 13, failure]`

**Narrator:** "It boils over, or goes to a brown sludge: bandages is spoiled." *(Dori's mending 6 against 13: missed. The bandages are gone; an hour has passed, 10:49.)* The drain is still open below you.

**Player:** Unlucky. Down the drain.

`[command go(longman__reeve_drain,longman__sluice) → rev 11]`

**Narrator:** "It is pitch dark. Without a light you can see nothing." You need a light to hand: Bran carries one torch, and there are three candles among you. Something roars nearby — you could listen at the culvert.

**Player:** Elen has elf eyes — can she see without a light?

**Narrator:** The world offers no such sight here. *(Unsupported wish.)* Bran can light his torch, or you a candle.

**Player:** Bran, light the torch.

`[command light_item(longman__party_2__torch) → rev 12]`

**Narrator:** "Bran lights a torch. Above the grating the wheels and the culvert make plain what the Long Man is: not a barrow, a wall, with a lake behind it and a sluice through it. The beck roars underfoot through iron bars. Green bronze teeth stud two wheels pale as tallow. You see the bottom sluice." The iron grate wants unlocking "with the steward's key: needs the steward's iron key, and the company has none". A small wheel works the bottom sluice; the grey gallery leads on.

**Player:** Bran's a locksmith — can he pick the grate?

**Narrator:** Not here; only the steward's iron key is named for it. *(Unsupported wish.)* You might push at the grate, listen at the culvert, look at the sluice, or turn its wheel.

**Player:** I don't touch the wheel. I look closely at the sluice first.

`[command look_closely(longman__bottom_sluice) → rev 13]`

**Narrator:** "You look closely at the bottom sluice. A shutter of grey stone in a groove, worked by the small wheel. The groove is worn as smooth as the font: it has gone up and down ten thousand times, and the last time not long ago."

**Player:** Someone's been working it. I listen at the culvert.

`[command listen(longman__grate) → rev 14]`

**Narrator:** "You put an ear to the iron grate, and hold your breath. Over the clatter of the beck on stone you hear the slow drip from the roof of the culvert." The grey gallery leads deeper.

**Player:** Leave the wheel alone. On into the gallery.

`[command go(longman__sluice_way,longman__gallery) → rev 15]`

**Narrator:** "Ways branch left and right. Dry, still air." The ways lead to the foot of a gauge shaft, a wet gallery, and a keeper's niche.

**Player:** Follow the water — the wet gallery.

`[command go(longman__wet_way,longman__leak) → rev 16]`

**Narrator:** "Fresh bright scars on the stone by the crack show where a bar has been used, and lately. A body of one element given shape and will. You see the bronze shutter and a miner’s lantern. At the far end of the wet gallery the floor heaves, and a shape stands up out of the clay, streaming, as tall as a door. In 6 minutes it will be on you." *(A new weight: the Long Man is leaking where its bronze was taken, and the storm is coming.)* You can stand and fight the Wet — it looks a hard fight — stand your ground and wait (it will not wait for you), snatch up the lantern, look at the bronze shutter, or get out: back to the grey gallery, or up through a sinkhole to the crest.

**Player:** Grab the lantern, but don't fight.

`[command take_item(longman__lantern,longman__member_party_1) → rev 17]`

**Narrator:** "You take a miner’s lantern. In a few minutes the Wet will be on you."

**Player:** One quick look at the shutter, then we go.

`[command look_closely(longman__leak_gate) → rev 18]`

**Narrator:** "You look closely at the bronze shutter. Each of the twelve sockets is shaped for one of the bell-teeth, and each is bright at its edges where a bar went in and levered the tooth out. Water beads along the crack behind the shutter and runs down into the clay. In a few minutes the Wet will be on you."

**Player:** Back out to the gallery. Now.

`[command go(longman__wet_way,longman__gallery) → rev 19]`

**Narrator:** "Ways branch left and right." *(Nothing follows you that the world reports.)* The niche and the gauge shaft remain.

**Player:** The keeper's niche.

`[command go(longman__niche_way,longman__rest) → rev 20]`

**Narrator:** "A niche in the gallery wall, taller than two men, with a ledge at the back and tools laid on it in order: blades, hooks, a stone trowel, each lying exactly where a hand would put it down. Notches run in close rows up the walls. The Mower is here: an automaton. A man-shaped engine of brass and iron plates." To fight it is beyond you. A stone bowl on the ledge could be lifted (a quarter hour), or the niche searched — but something here warns against lingering, and the torch will gutter. Dori could still cloak one of you in Obscuring Mist.

**Player:** Can I speak to it, or at least study it?

**Narrator:** Neither is offered; it stands, and the niche gives you nothing to say to it. *(Unsupported wish.)*

**Player:** Then leave it be. Back through the gallery to the gauge shaft.

`[pursue 2 steps → stopped: harm at step 1, rev 21]`

**Narrator:** You come back into the grey gallery and — "It is pitch dark. Without a light you can see nothing. Bran’s torch gutters out." Something is heard back toward the niche and the wet gallery. You have three candles, and the lantern you took.

**Player:** Light the miner's lantern.

**Narrator:** The lantern is not offered as a light; only a candle is. *(Unsupported wish.)*

**Player:** A candle, then.

`[command light_item(longman__party_1__candle) → rev 22]`

**Narrator:** "You light a candle. Ways branch left and right."

**Player:** To the gauge shaft.

`[command go(longman__shaft_way,longman__shaft_foot) → rev 23]`

**Narrator:** "Notches climb four corners into darkness. The stone nearest the lake sweats." You could read the notches, or climb out to the gauge stone.

**Player:** Read the notches.

`[command examine(longman__shaft_notches) → rev 24]`

**Narrator:** "The notches on the font are water heights, like the notches down the gauge shaft: the same cuts, the same spacing. The highest notch on the font is level with the chapel’s roof-beam." *(A new charge: if the Long Man goes, the water will come over the chapel roof. Someone should tell Mother Ysolt.)*

**Player:** Climb out.

`[command go(longman__gauge_shaft,longman__gauge_head) → rev 25]`

**Narrator:** "A square stone crowns a shaft at the north end. Notches descend each edge beyond the light." The crest walk runs on.

**Player:** Along the crest.

`[command go(longman__crest_walk,longman__crest) → rev 26]`

**Narrator:** "A level lane of turf divides Merrow’s roofs from the black expanse of Hollow Water. You go down on one knee by a stump and run a finger across the cut. ‘Same height, same angle, every one, all the way along,’ you say. ‘That is not a man’s hook, and it is not a deer. It is a thing with a very long reach and no hurry at all.’" Steps lead down into Merrow by the Hall yard.

**Player:** Down to Merrow to warn Mother Ysolt at the chapel.

`[pursue 3 steps → stopped: done, rev 29]`

**Narrator:** In the Hall yard: "The Long Man steals the sun from the Hall yard an hour before the green. You see the cart under the tarpaulin. Bran walks round the cart once, looking at the axle and the gouged bed. ‘That is not wool,’ Bran says. ‘Something that weighs more than a man has been dragged in and out of there, and somebody has been at pains to hang a tarpaulin over the marks. Ask the foreman about his arm before you ask anyone about the hill.’" On the green: "A well, a lime tree, grey houses backing onto the hill. Bran says it first, because somebody must. ‘Forty crowns is forty crowns. It walks the crest at night and it has hit a man; lay it and be paid.’ Dori does not raise a voice. ‘It keeps the wall that keeps the lake that keeps the chapel dry,’ says Dori. ‘I would like to be certain what it is before I put a bar under its chin.’ Neither looks at you, and both are waiting for you to say which of them is right." In the chapel: "Feet have hollowed the flags. Dori lays a hand flat on the font and keeps it there. ‘Nobody tallies sins on a floor,’ Dori says, low. ‘A tally has no use for a floor. This one has a high-water mark that somebody kept level with the roof-beam.’" Mother Ysolt is here, and Osmund Wethered.

**Player:** I'd have answered Bran and Dori — I side with Dori. But now: tell Mother Ysolt what the notches are.

**Narrator:** *(Answering them was not offered; the walk carried on. Unsupported wish.)*

`[command longman__ysolt_notches → rev 30]`

**Narrator:** "Mother Ysolt stands a long time at the font with her hand flat on the stone, looking up at the highest notch and the roof-beam beside it." Mother Ysolt: "‘The chapel step,’ she says at last. ‘The register says the water came to the chapel step.’ She turns. ‘If it comes again, it will not stop at the step.’"

**Player:** Ask her what she knows of the Long Man.

`[command longman__ysolt_sermon → rev 31]`

**Narrator:** "She takes a long time to answer, and does not look at the font." Mother Ysolt: "‘I have told them for forty years that he was a king and cruel, and that the notches were sins,’ she says." "A line has been chalked across the font at the height of the chapel step, and beside it, in a child’s capitals, HERE. Below it a row of smaller marks, each with a name." She seems to have more in her.

**Player:** Let her go on.

`[command focus:on → rev 32]`

**Narrator:** Mother Ysolt: "‘A king can be prayed at. A frightened parish will do a great deal for a king.’ She folds her hands. ‘A wall can only be mended, and nobody is afraid of a wall until it is down.’ She looks at last at the highest notch." Osmund Wethered is by the lamp.

**Player:** Talk to Osmund.

`[command longman__wethered_lamp_ask → rev 33]`

**Narrator:** Osmund Wethered: "‘Ask the parish,’ he says." You could tell him what the notches under the Long Man count.

**Player:** Tell him about the notches.

`[command longman__wethered_notches → rev 34]`

**Narrator:** "He puts down the scissors for the first time." Osmund: "‘Eleven,’ he says. ‘And a space.’ He looks at the lamp, and at the font beneath it, and the high-water mark on the wall that somebody kept level with the roof-beam." "By the font the small lamp burns with two flames, not one, side by side in the same dish, and the glass is clean all round. Under it, on the worn ledge, there is a second pair of scissors, newer than the first."

**Player:** Let him go on.

`[command focus:on → rev 35]`

**Narrator:** Osmund: "‘I have trimmed this thing forty winters,’ he says, ‘and I had it in my head that it was for the dead. For the drowned.’ He is quiet."

**Player:** Bran said to ask the foreman. To the Hall yard.

`[command travel:longman__yard → rev 36]`

**Narrator:** "The Long Man steals the sun from the Hall yard an hour before the green." Dunnet is here; there is the covered cart, the cellar stair and the steward's study. Dunnet is owed wages — you could give him three coin.

**Player:** Talk to Dunnet.

`[command talk_to(longman__dunnet) → rev 37]`

**Narrator:** "Dunnet, a big man with a slow face, is lifting a cart-shaft that two men could manage, and sets it down gently when he sees you, as though it might wake. His eyes go past you to the hill, to see what you have brought down off it." You could ask what is behind the cellar door, ask about the Mower, give him the miner's lantern (a grave gesture), or take your leave.

**Player:** Ask him about his arm.

**Narrator:** That question is not one you can put to him. *(Unsupported wish.)*

**Player:** Then about the Mower.

`[command longman__dunnet_fear → rev 38]`

**Narrator:** "Dunnet looks at the hill." Dunnet: "‘It’s not the Mower I mind,’ he says. ‘It’s what’s in the wet tunnel.’"

**Player:** Go on.

`[command focus:on → rev 39]`

**Narrator:** Dunnet: "‘It stood up out of the floor at Pell and me, all mud, and came after us.’"

**Player:** Go on.

`[command focus:on → rev 40]`

**Narrator:** Dunnet: "‘I’m not going back through that door, not for the steward, not for anyone.’" You could ask about the cellar door, ask again about the Mower, give him the lantern, or leave.

**Player:** What's behind the cellar door?

`[command longman__dunnet_door → rev 41]`

**Narrator:** Dunnet: "‘The inside of the Long Man,’ says Dunnet. ‘Tunnels, dry as a church, all that grey stone. And the wheels.’" *(In your book: what lies behind the cellar.)* He waits; the lantern in your hand may be his, or Pell's.

*(Run stopped here at 41 committed actions: Day 1, 2:35 p.m., Hall yard, mid-conversation with Dunnet; no fight joined, adventure unfinished.)*
