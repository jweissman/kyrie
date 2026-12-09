# The owner's ask: the Kyrie namespace, and a deep housecleaning (12 December)

With src/Kyrie.ts selected (its one method, `presentCreature`). Verbatim:

> I'm sort of disappointed how we didn't do anything with this namespace. I appreciate we don't want internal
> references to the global default class but -- at least maybe we could put boot sequence in here, extremely
> high-level API, maybe it's an affordance largely for testing but it does sort of hint we haven't been doing much
> inversion-of-control since this is presumably the namespace where we'd be doing that (static members that resolved
> to memoized lookups of services etc). Not urgent and we don't need to replace with 500 lines of wires but just
> thinking it's free real estate and it would be nice to embark upon a deep housecleaning anyway (`data` is most
> urgent, but `test` and even `src` should probably be put under a lot more structure/order). It might be nice to have
> `Kyrie` at least be an easy place to put: common configuration, hot-swappable elements, high-level API front door
> for external/scripting use cases (maybe kyrie CLI always goes through here). Any affordances that make sense for
> testing or agentiality could fit in here too I guess. I'd also be happy just moving things into ordered folders (by
> layer or by feature just not spread all over the table)

The lead's design: doc/design/kyrie-front-door-2026-12-12.md; the data layout's census and findings:
doc/architecture/mission-22/beta/data-layout.md; rows OR-8326 to OR-8331.
