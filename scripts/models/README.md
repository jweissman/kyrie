# Figure studies

Run `bun scripts/models/build.ts` from the repository root. Open `/tmp/kyrie-models.html` directly in a browser.
The optional argument is an output path. Rebuild after editing a mesh. The file includes all its data and scripts.

Choose a model from the gallery. Drag to turn and tilt, or use the sliders. The six silhouettes keep the same view
at characteristic moments. Choose one, then scrub Phase to inspect a joint through the movement. Use the framing
menu for the face or either hand. A detail follows its bone. The link fragment remembers the model, e.g. `#elephant`.

The workshop uses the arena's packed meshes, weights, colours and pose rows. Its orthographic camera, depth buffer
and inspection light are local to this tool. Each view fits its subject independently. Use the arena for relative
scale, perspective, lighting, and timing. The workshop exposes raw intersections, including knees through cloth at
some running angles. The arena applies a depth offset to the skirt.

## Review of 1 January 2027

Compared against 8afa5a5cef. Triangle counts come from the parts actually drawn, counting the shoulder panels
when visible. The human builds share all parts. The haircut, face and fit vary by vertex displacement.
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
