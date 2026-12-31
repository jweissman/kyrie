# A narrator made ready, and things handed across the table (the owner, 30 December, night)

Of the play server's log:

> Okay, and this is not exactly a useful request log -- [four lines of it: the time, "mcp" or "command", the status, the milliseconds, the memory] Would be minimally interesting to know: connected client, world id, command executed etc but I'm sure you can think of six other things. We should keep it reasonably simple here ofc

And while it was being mended:

> If there are any QoL things for the play server you can think of while you're in there, it might be nice to try to improve things. Certainly it would be good to start the agent with some background notes it can study: The World, The Kingdom, How to Narrate, General DM Guidelines, Mercy Reference. We should tell it to get ready, to try to plan a story, and see how amenable we can be to _preflight_ customization of the world in different ways to support whatever story the DM wants to tell. Notably they shouldn't be able to run one-shot campaigns really; we should try to get rid of whatever mechanisms still refer to the one-shot flow and the default adventuring party etc (I think `countries.json` may also be something that's struck me as obviously part of that previous era of the game but maybe that's wired into world gen/assembly too deep at this point to remove, and eventually we _do_ want well-defined countries so maybe it's actually a good placeholder?) --In any case let's see if we can't make life a bit easier. It would also be nice to work out how to ship things like maps and character sheets over the wire, but I think we would have to send a link -- I was debating setting up a backblaze account to make this work, although honestly maybe simplest to do just a simple file storage mechanism for our fly app? Although keeping that running all month may be pricier than backblaze. It just seems important for the DM to be able to send/request files like that -- ie "Does this character sheet look right to you?" or "Here is an annotated map of the area after you search it" etc

## How it stands tonight

- **What a narrator is told** is a welcome, four ground rules and eight lines of guidance. There is nothing to study.
- **What can be shaped before play** is a good deal already: the land, its people and faith, the adventures it holds, the opening,
  the hour, the life and where it begins (`draw_country`, `create_character`). It is not told as one thing, nor asked for.
- **One-shots are still offered:** `catalog` lists some seventy campaigns, `start_session` takes one, and "omit character for the
  original company" gives four strangers. `draw_situation` and `propose_adjudication` serve one of those campaigns alone.
- **A sheet or a picture can be given by a link,** kept in the server's memory for an hour, where the server has an address of
  its own on the web. Through a tunnel on this machine it has none, so there it cannot be done at all. No map can be given.
- **`countries.json` is not of the old game.** It places the 72 adventures in the drawn country: which side, what land, who speaks
  of it. Its name is what misleads. It stays until there are countries to put in its place.

## The lead's reading

- **Files want a store of their own, and not a server kept awake for them.** A sheet or a map is well under a megabyte, and a
  store with ten free gigabytes holds all we would make in years. A server that must be up to answer a link costs some eleven
  dollars a month and more. Backblaze and Cloudflare are spoken to in the same way, so the choice of one binds us to nothing.
- **It needs an account, which is the owner's to open.** Everything up to it can be built and tried without one.

The ruling is DR-675; the rows are OR-14000 to OR-14005.

## The store, the same evening

The owner, verbatim:

> Okay, I've put BACKBLAZE_API_KEY into `.env` -- free up to 10g so I think we should be okay for now? We Maybe good to check
> every so often on utilization and clean things up if we're getting close to that. Bucket name is `kyrie-local` if you want to
> test with it. Would be nice to see character sheets/maps get transmitted

> Could we fold the portrait into the character sheet pdf? Maybe good to also just go through and try to improve the aesthetics of
> that doc a bit too, it was very rough when I last saw it

> Should the bucket be private? I figured it needed public access to be able to be read but I'm realizing how silly that sounds so
> just made it private (may take a few minutes to update)

The bucket is private: a link carries a pass to its one file, for a week. The rows are OR-14003 (the store), OR-14004 (maps) and
OR-14006 (the sheet).
