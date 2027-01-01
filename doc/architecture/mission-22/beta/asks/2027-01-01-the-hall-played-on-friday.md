# The hall, played on Friday (the owner, 1 January, morning)

> Good morning, happy Friday! Let's not interrupt existing work streams but try to gradually spin down active work that _isn't_ "largely for fun" or related to the survival/messenger/etc demos we want to explore today

After playing the hall of the tree (game-23):

> You will need some meter for your special; the actual effects are kind of disappointing but maybe proper effects aren't enabled (I notice I can't press 'x' to try graphics upgrades). The enemies should be much faster; this all needs to be way more exciting? And we do need some basic means to view your stats overall with any bonuses you've earned and configure abilities with spells/charms/etc. Also you should absorb gold from a larger radius

And a few minutes later:

> Okay, it took a while for it to _update_ after pressing 'x'. But the effects don't seem significantly better, just the main figure. And some of the advancements don't seem to compose well with the abilities -- I got an 'extra fan' (additional projectile?) but it didn't change my ice (?) lance attack, which incidentally needs work beyond just visualization (it doesn't rotate correctly to point where it's flying). Let's see if we can't improve all of this quickly

And later in the morning:

> I guess more broadly from a design perspective -- we really shouldn't be choosing abstract 'upgrades' but specific things. A "shield" should be an _actual shield you equip_ with specific durability, not a three-hit damage-prevention boon (we can _also_ have something like that but it's mechanically closer to a magic ward or an aura? Or possibly some big wooden suit that absorbs a hit before breaking apart completely etc?) --In any case everything we offer to the player should be _concrete_ and ideally adding value to the entire engine (ie an Ioun stone for the mystic should have the same effect in the normal engine as in the explorer/survivor test; a charm applied to the signature spell slot should have a similar effect etc -- we probably need to start sketching at least a minimal inventory manager and slots we can drag items between; this is potentially an MWE of it's own -- simple stats output + equipment slots + inventory slots)

Ruled on in DR-709 and DR-710, which name the rows.

And at half past twelve, of main as it then stood (commit f421d49f, engine 3985bdf70cade781):

> I just tried playing a bit -- I'm really still pretty disappointed by the combat effects. Everything looks very cheap and rough. Basic enemies shouldn't throw magic-looking projectiles at you -- they need to be mundane arrows? The shield looks miserable (it's just an oval and intersects your character at top and bottom so just looks broken?) and not clear it's actually a shield at all. Anyway maybe a lot of this is already addressed -- this needs to be 10x more engaging and clear and the choices need to be much more meaningful (flaming hands needs to be much better, the rolling fireball needs to start simpler etc)

Ruled on in DR-725, which names the rows.

And of a tree of choices for every spell, which the lead had shown them:

> Okay, but the development "steps" shouldn't be customized _per ability_ -- or rather the interaction between a given _generic_ "build development step", which generally we've been calling "charms" before and the idea is they can be grafted onto a spell to permanently enhance it -- the effect the specific charm has, e.g. "fork" charm, can be designed to be unique/singular per family. Anyway it's hard to describe I guess but we want an extensible system, and ideally most wizard spells available soon even if the animations are rough

Ruled on in DR-726, which names the rows.

And a little after one, after playing to about the sixteenth level with Fireball in the hall:

> The fireball is fun; most of the other effects need work. I got to about level 16 and it was getting very laggy. I'm not sure the rat's eyes need to be glowing. My biggest issues are with visual presentation of things like _flame hands_ which doesn't read as continuous jets but just a tiny quick animation; and we should probably actually have a chance to catch enemies on fire, for fire to spread. Most of the other effects besides fireball still don't look that great. Let's try to deepen things here and make it feel right. Even the nova felt off somehow, like it had a very flat perspective even though our projection implies at least _some_ tilt

Ruled on in DR-728, which names the rows.
