# Figure studies

Run `bun scripts/models/build.ts` from the repository root. Open `/tmp/kyrie-models.html` directly in a browser.
The optional argument is an output path. Rebuild after editing a mesh. The file includes all its data and scripts.

Choose a model from the gallery. Drag to turn and tilt, or use the sliders. The six silhouettes keep the same view
at characteristic moments. Choose one, then scrub Phase to inspect a joint through the movement. Use the framing
menu for the face or either hand. A detail follows its bone. The link fragment remembers the model, e.g. `#elephant`.

The workshop uses the arena's packed meshes, weights, colours and pose rows. Its orthographic camera, depth buffer
and inspection light are local to this tool. The figure studies fit each view independently. Use the arena for relative
scale, perspective, lighting, and timing. The workshop exposes raw intersections, including knees through cloth at
some running angles. The arena applies a depth offset to the skirt.

## Review of 1 January 2027

Compared against 8afa5a5cef. Triangle counts come from the parts actually drawn, counting the shoulder panels
when visible. The two basic human builds share all parts. The haircut, face and fit vary by vertex displacement.
The look texture grows by one RGBA texel per look. There are no additional bones or draw calls for the second build.

| Selection | Before | After |
| --- | ---: | ---: |
| Human body including head and hair | 520 | 496 |
| Head and hair | 152 | 146 |
| Both hands | 42 | 48 |
| Elephant | 478 | 497 |
| All 57 entries of beasts.json, one of each | 24,496 | 24,587 |

The workshop's human in a tunic costs 598 triangles, in a robe 646, and in leather with sword and shield 758.
The gallery also includes the hall's separate 239-triangle rat. The counts measure geometry only.

- On four legs, check the ankle meeting the paw, the tail meeting the rump, and the weight over the feet.
  The elephant trades two sides of the torso for a trunk, fan ears, tusks and padded feet. Its trunk follows its head.
- On two legs, compare the monkey and ape against the goblin and ogre. The primates have a lighter muzzle.
- Turn a bird edge on. The tail fan keeps a central pair of feathers in profile. A bat has no fan.
- Compare the resting snake, eel and viper. Only the viper shows fangs among these three.

Run `scripts/machine/heavy.sh bun test test/beasts.test.ts test/small/figure-mesh.test.ts` to check the budgets
and the six poses of each model.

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
| Circe | 818 | Raised brow, tapered chin, swept hair and gold drops |
| Archer | 676 | Wide-set eyes, short nose and forward chin |
| Diotima | 802 | High cheeks, broad chin and grey waves |
| Hector | 776 | Strong bridge, dark forelock, cropped beard and spear |
| Merlin | 856 | Long nose, hollow cheeks, pale beard and plum cap |
| Bradamante | 852 | Prominent bridge, forward chin and banded headcloth |
| Priest | 772 | Exposed scalp, narrow lids and a short grey beard |
| Smith | 754 | Broad temples, wide nose, full cheeks and brown beard |
| Sappho | 776 | Open eyes, short nose, full upper lip and forelock |

Each slider runs from −1 to 1. Nose length moves the tip forward and down. Bridge relief raises the bridge
independently of nose width. Brow tilt also moves the outer corner of the eye. The fifteen measurements and body build
take four RGBA pixels, one more than the first figure workshop. Each look now takes 112 bytes. The named
portrait replaces the basic 108 triangles of the head with 186, including the neck. Hair and accessories are
separate. The detailed eye rim, nose, ears and lips share the rest pose and shader of the common head.
Each vertex still takes at most two displacements. Normals stay at their rest values.
At extreme combinations a lid or beard can intersect the face. The paintings give one
view each, so the depth of the face, its far side and the back of the hair are interpretations.
