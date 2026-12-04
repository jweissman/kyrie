# Adventures bind; they do not define companies

*5 December 2026. The owner: "Adventures shouldn't define companies. They can bind to the existing protagonist and
one sidekick. These would be special-case names that script Kyr understands. There probably shouldn't be any idea of
a campaign.json anymore if we can avoid it (especially not one that defines some stock starting company)."* Rows:
OR-7600 (the refits), OR-7601 (the engine's binding of the sidekick and the members).

## The survey

Every adventure declares its company twice: a `Company party "…" of N at <place>.` in its Kyr (most in its
company.kyr), and a `party` list in data/campaigns/<id>.campaign.json, whose length must fall within N
(ModuleBundle.sized; CompanyChoices.apply refuses a list of another length).

- **A stock company of three** (a campaign.json party of three, `of 3`): let-one-remember, low-water, quittance,
  romance, skerrow, tallow, the-dorothea, the-long-man, thrume, wrongboat. Each still starts the player with two
  companions the adventure chose.
- **Refitted to the protagonist and one sidekick** (`of 2`, a party of two): sallowfield, muster (below).
- **One alone, `of 1`** (a party of one): cleave, wetdrusilla, lowlight, ombry, eelbell, stillhours, warmwall, skirl,
  windfall, dryfleet, latethunder, leaven, haywad, leaving, sennow, overexall, rejoinder, candlewing (in its
  company.scene), ridgerace, tailrace, glassfall, winnard, woadsel, hexworth, weatherdrove, whaleface, pitchpass,
  raingourd, seventhdark; and the field fixture of house-that-grows.
- **One to three, `of 1 to 3`** (a party of one): parliament-of-books, the-grand-tour, patient-star, the-lull,
  house-that-grows, book-of-faces, winter-in-carth, hessel, gosses-company (and its road/village.kyr), skeel,
  wrayford, hollins, goingbank, what-tessary-owes, half-the-hive, liberty-of-the-ice, quiet-in-the-sky.
- **Ready companies:** data/campaigns/companies.json holds five stock companies of three (the fellowship, delvers,
  pilgrims…), offered by the page's creation (web/engine/creation.ts) and read by eight specs (company-range,
  holt-keep, march-journey, advancement, company-differences, conflict, darkness).

What ties an adventure to its campaign.json besides the party: `modules` (its bundle, and the canon and country
modules it installs before it), `calendar` and `night` (its start), `pitch` (the title's words), `name`; the tools
that take a campaign path (lint, play, inspect, reach, forecast, preview, prose, transcripts, `kyrie new`), the
adventure-spec lint (data/campaigns/<id>.campaign.json is how a folder's specs find their campaign), the DMG handbook
(one entry per campaign file), and every spec that starts a Journey from one (Journey.start takes the path).

## The binding names

Script Kyr knows two people it never declares (packages/kyr-lang/src/party-names.ts):

- `PROTAGONIST.` is a speaker bound to whoever plays (and `YOU.`, as before).
- `{{Protagonist.member}}` and `{{Sidekick.member}}` read a closed, typed set of members: name, nickname, lastName,
  calling, people, pronouns; the formation facts background, standing and formation; and each persona word the
  shared rules declare (core.kyr's personaword: `{{Sidekick.wit}}`).

PersonaBinding binds them with every other name a script writes, so `bin/kyrie lint` says an unknown member, or a
name that is neither, as a `script bind` error at its line and column
(`ford.scene:10:15: {{Protagonist.nickame}}: nickame is no member of the protagonist …`). The lowering names the
protagonist as the engine names the company (`{party}`); the sidekick and every member beyond the name stay seams
until the engine binds them (OR-7601), the sidekick told meanwhile as "your companion".

## The refits

- **Three Nights at Sallowfield:** the party is Elen (the protagonist) and Bran (the sidekick), `of 2`; Dori is gone.
  Its helpers are met: Davy Pinn and Father Mowbray are asked to join; Ellen Cragg is talked to and not taken, so
  the company is four at most, and the played spec asserts it. Two specs changed their choices: "leaves nobody" now
  posts Ellen at the mill yard (she no longer travels, so she is a villager to post), and "does not know what is
  built after the boy has gone" waits to 20:00, after the boy leaves at 214 (the smaller company is at the ford
  sooner, so at 19:00 he had not yet gone). The Ford and the Hill (data/adventures/tallow/long-ford.campaign.json),
  which installs Sallowfield, takes the same party of two.
- **The Long Muster's Road:** the same party of two. Its played routes recruit at most two (Marra Tellis and Dunya;
  Fenn Thorley in one walk), so none passes four; "Bran: light a torch" still has its Bran. Dori's background coin
  (2) is folded into the company's own (14 to 16), so the opening purse stays 22 and the purse specs stand.

## What still ties us to campaign.json

The `party` list (every campaign has one: the protagonist the title offers, and for ten a stock company), `modules`
and the canon's install order, the start's `calendar` and `night`, the `pitch`, the tools and specs that take a
campaign path, and companies.json's ready companies. Twenty-two campaign files also live inside data/adventures (tallow's
long-campaign and long-ford; the specs' campaigns of the-lull, winter-in-carth, quiet-in-the-sky, skeel,
house-that-grows, winnard, leaven, dryfleet, rejoinder), against the ruling that the directory hold only stories,
people and Kyr/Deem. The `Company … of N` declaration in each adventure's Kyr is the
other half of the same tie: the size it declares is what makes a party list necessary. Retiring both is the move to
a start the engine owns (the protagonist made at creation, one sidekick bound, the adventure's place given by its
module), done adventure by adventure with its specs, from the ten stock companies down.
