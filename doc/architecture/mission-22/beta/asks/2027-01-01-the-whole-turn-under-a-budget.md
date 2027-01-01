# The whole turn under a budget

The owner, Friday 1 January 2027, in the evening, walking the castle on main at 6e9aca7e:

> Playing the big castle area feels very soupy to me/perceptually unresponsive -- commit 6e9aca7e · engine 0f548fc2c95e840d

And a little later, of the same:

> I mean just compared to the basement but yes please investigate any source of perceptual slowness here! We should really put the whole turn under a budget so we have headroom to do the expressive things we care about

Ruled on in DR-744, which names the rows. What was found: the castle's frames were in time, and its view was not. It stirred a quarter of a second after whoever walked, and turned four tenths of a second after them, where the view
of the basement is fixed on them.
