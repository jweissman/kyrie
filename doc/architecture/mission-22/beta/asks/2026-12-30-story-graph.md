# The world as one graph of story, read without playing it (the owner, 30 December)

> Okay, I guess -- again this may be an idea we've let slip but at one point we were contemplating reifiying a big graph
> of story-nodes (decisions and places) and doing some analysis over it for coherence/consilience. Part of perf was even
> making sure we could construct a path/tree model like that. But in any case I'm not sure it's relevant to what you're
> looking into but -- it could be worthwhile to construct a tree like that and just do static analysis, no actual
> playthrough/wander but just (a) construct the big graph, (b) make sure all wonders have violet pointing to them from
> the nodes preceding them, same for knowledge/aims/etc; does that make sense? It seems like we shouldn't even have to
> spin up a proper play environment just to validate structure. But perhaps I'm not seeing things the way you are seeing
> them

And the same day, on the nightly: "Yes, and let's try to resolve any issues from nightlies before handing over r5".

The idea did slip. It was asked for in November ("I suspect there is a useful graph structure here": opportunities
derived by a bounded search of the action, location, relationship and undertaking graph) and again on 10 December, as a
checker of a fragment's reachable worlds (OR-8154), and what was built instead walks the world: the threads', the
Atlas's and the aims' censuses each play lives and read what they come upon. The parts of a graph are there. The places
and ways of a module are read from its declarations with no game begun (src/topology), and an act's needs and what it
changes are declared too. Nothing joins them.

What can be had of declarations alone, and what cannot, is DR-612; the first graph is OR-13668.
