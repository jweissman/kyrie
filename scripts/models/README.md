# Figure studies

Run `bun scripts/models/build.ts` from the repository root. Open `/tmp/kyrie-models.html` directly in a browser.
The optional argument is an output path. Rebuild after editing a mesh. The file includes all its data and scripts.

Choose a model from the gallery. Drag to turn and tilt, or use the sliders. The six silhouettes keep the same view
at characteristic moments. Choose one, then scrub Phase to inspect a joint through the movement. Use the framing
menu for the face, chest, either hand or the boots. A detail follows its bone. The link fragment remembers the model, e.g. `#elephant`.

The workshop uses the arena's packed meshes, weights, colours and pose rows. Its orthographic camera, depth buffer
and inspection light are local to this tool. The figure studies fit each view independently. Use the arena for relative
scale, perspective, lighting, and timing. The workshop exposes raw intersections. The arena applies a depth offset to the skirt.
Turn a runner side on and watch the back hem rise above the returning boot. The lining of a coat starts
on the coat's last ring. The short skirt follows the knees and the robe also follows the ankles.

## Review of 1 January 2027

Compared against 8afa5a5cef. Triangle counts come from the parts actually drawn, counting the shoulder panels
when visible. The two basic human builds share all parts. The haircut, face and fit vary by vertex displacement.
The look texture grows by one RGBA texel per look. There are no additional bones or draw calls for the second build.

| Selection | Before | After |
| --- | ---: | ---: |
| Bare human including head and hair | 520 | 498 |
| Head and hair | 152 | 148 |
| Both hands | 42 | 48 |
| Elephant | 478 | 497 |
| All 57 entries of beasts.json, one of each | 24,496 | 24,579 |

The first workshop used 598 triangles for a tunic, 646 for a robe and 758 for a guard in leather.
The gallery also includes the hall's separate 239-triangle rat. The counts measure geometry only.

- On four legs, check the ankle meeting the paw, the tail meeting the rump, and the weight over the feet.
  Compare the width at the cheek and the end of the muzzle on the cat, rat, horse and boar.
  The elephant trades two sides of the torso for a trunk, fan ears, tusks and padded feet. Its trunk follows its head.
- On two legs, compare the monkey and ape against the goblin and ogre. The primates have a lighter muzzle.
- Turn a bird edge on. The tail fan keeps a central pair of feathers in profile. A bat has no fan.
- Compare the resting snake, eel and viper. Only the viper shows fangs among these three.

Run `scripts/machine/heavy.sh bun test test/beasts.test.ts test/small/figure-mesh.test.ts` to check the budgets
and the six poses of each model.

## The dressed human

Compare the two builds in the same outfit. Check the neckline between the shoulders, the flare of the
cuffs and the fingers in profile. Turn a runner sideways to see the cloth lift over the knee and the sole
roll away from the ground. The wrist, knees and boots use the existing bones.

| Outfit | Triangles including gear |
| --- | ---: |
| Tunic | 1000 |
| Robe | 988 |
| Leather, sword and shield | 1064 |
| Warrior in mail with cloak, helm, sword and shield | 1156 |

The budget is 1,200 per dressed human. A plain tunic or robe has room for the portrait head.
An open hand uses 84 triangles and the closed hand behind a shield uses 36. Each thumb shares its
root with the palm. The weapon hand uses 144 triangles. Look down the shaft in the right hand view,
then turn to the side and scrub through a strike. The fingers cross the shaft, the thumb lies across
the fingers and the wrist follows the knuckles. The hollow grasp shares the weapon bone and needs
no extra joint. The measurement pose puts the weapon down and opens the hand.

Check the guard from the side in Strike. The hand begins and ends in its carrying pose. The forearm
sets the plane of the cut, and the wrist is the pivot for the adult width adjustment. Between two
poses both renderers restore perpendicular axes around that joint so that the blade keeps its length.

Choose Chest and turn from front to profile. The collarbone runs out to the cap of the shoulder,
which rounds over the upper arm and folds down into the armpit. Check the tunic at a run and the
guard through a strike. Mail ends below the elbow and leather high on the arm. Each joins the visible
sleeve at its edge. The strap and brass fitting on the coat, the collar and the facings of the robe
share their seams with the surrounding fabric. A charm leaves less room for a separate belt fastening
and cuffs. The heaviest hoods and cowls with a shield keep simple shoes.

Human clothing has a separate cut. Turn the shoulder through a quarter circle and check the change
of slope above the upper arm. Look for the gathering above the belt, the weight on the hip under it
and the smaller folds near the hem. The matching parts replace their simpler counterparts on the same
bones. Other peoples keep their original 950-triangle limit. Boots have a ridge at the instep and a
separate sole. The loose end of the belt follows both the hip and the upper ring of cloth.

## Whole-body proportions

Choose **Proportions** on a human or a sitting. The five plates share a level camera and eight equal
divisions of standing height. Earlier applies the old proportions to the same study mesh. Current and
Side show the build in clay. The dressed pair uses that build's ruler so that a hat cannot move the grid.
The gold line is the chin. The numbers below use the actual head length for the selected sitter.

Measure the scalp and soles on the common rest pose. Take the lowest point of the projecting jaw,
excluding the throat. The two default builds go from 5.12 to 7.75 heads. The nine sitters span
7.60 to 7.80. The shoulder and hip markers are joint centres. The wrist is the root of the hand.
The elbows and knees have a slight bend in this pose.

The adult flag occupies the fourth byte of the size texel. The head shrinks about the chin and
the standing crown comes down from 116.7 to 107.8 rig units. The forward stride and grip heights
stay in place. The shader narrows the body before turning it on the floor, moving the head, shield
and weapon as rigid pieces. The workshop applies the same adjustments on the CPU. None adds faces.

## Head studies

Run `bun scripts/models/build.ts /tmp/kyrie-heads.html --heads` to open on the sittings. Either workshop
accepts a link such as `#head/sitting-diotima`. Click the painting to see it whole. The sitting angle is an
estimate from the painting. The eight views share a scale, the rest pose and a pivot at the head joint.
The bust hides Hector's spear. Full figure shows the complete model in motion with the edited face.

Try Zero all to see the unshaped head in the same hair and colours. Restore sitting returns to the hand-set
measurements. Edits live per sitting until reload. Save JSON keeps the resolved look alongside the source path
and digest from the painting register. To adopt an edit, copy the face values to the matching entry in
`web/arenas/beasts/likenesses.ts`. The workshop embeds the register's large WebP copies only at build time.

Pass `{ people: 'human', member: { sitting: 'sitting-circe' } }` to the arena cast. The resulting `look.sitting`
selects the same painting. Unknown ids fall back to ordinary dress. There is no guess from a character's name
or assignment of these paintings to random townspeople.

| Sitting | Dressed triangles | Main features |
| --- | ---: | --- |
| Circe | 1082 | Raised brow, tapered chin, swept hair and gold drops |
| Archer | 1000 | Wide-set eyes, short nose and forward chin |
| Diotima | 1066 | High cheeks, broad chin and grey waves |
| Hector | 1162 | Strong bridge, dark forelock, cropped beard and spear |
| Merlin | 1142 | Long nose, hollow cheeks, pale beard and plum cap |
| Bradamante | 1116 | Prominent bridge, forward chin and banded headcloth |
| Priest | 1058 | Exposed scalp, narrow lids and a short grey beard |
| Smith | 1080 | Broad temples, wide nose, full cheeks and brown beard |
| Sappho | 1040 | Open eyes, short nose, full upper lip and forelock |

Each slider runs from −1 to 1. Nose length moves the tip forward and down. Bridge relief raises the bridge
independently of nose width. Brow tilt also moves the outer corner of the eye. The fifteen measurements and body build
take four RGBA pixels, one more than the first figure workshop. Each look now takes 112 bytes. The named
portrait replaces the basic 110 triangles of the head with 198, including the neck. Hair and accessories are
separate. The detailed eye rim, nose, ears and lips share the rest pose and shader of the common head.
Each vertex still takes at most two displacements. Normals stay at their rest values.

Compare the two 45° views. The outline dips under the brow, meets the far eye and comes out again
at the cheekbone. Both brows share their edges with the skin. The irises meet the whites and lids.
The beard rim follows the same landmarks,
bones and displacements as the face. Turn Hector and the Priest past profile and tilt up under the jaw,
then compare the fuller cut on Merlin and the Smith. Change jaw width, lip fullness and chin projection.
At extreme combinations the interior of a beard or a lid can still intersect the face. The paintings give one
view each, so the depth of the face, its far side and the back of the hair are interpretations.
