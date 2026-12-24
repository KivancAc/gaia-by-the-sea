# Currency per language and a visitor switch, stored nowhere
Date: 2026-12-24
Context: The hotel (2026-12-23) wants the Elektraweb engine opened in TL from the Turkish page and in EUR from the English page, USD as a third option, and a way for the visitor to choose. The engine takes a `currency` query parameter (EUR, GBP, TRY, USD; its own default is EUR). The site shows no prices itself. The only cookie is `lang`, and the privacy notice says so in one sentence per language.
Decision: `bookingConfig` gains the offered currencies (TRY, EUR, USD, in that order) and a default per language (tr → TRY, en → EUR); `buildBookingUrl` always sends `currency`, falling back to the language default for anything not offered. The booking bar gets a fourth select, Currency, in the existing input style, pre-set to the language default. The choice lives only in that select: no cookie, no localStorage or sessionStorage, no URL parameter. Switching language resets it. The no-JS link carries the language default. Architect review 2026-12-24 (approved); owner approved the switch the same day.
Alternatives:
- A currency control in the header beside TR / EN: implies a site-wide price setting while no prices are shown, and needs cross-component state. Rejected.
- A segmented control under the bar: a new pattern needing a design pass. Rejected for now; possible later refinement.
- Persisting the choice in a cookie or web storage: a second "similar technology" would reopen the privacy notice sitting with counsel and would send data to the Worker on `/` where nothing reads it. Rejected.
- Offering GBP because the engine accepts it: the hotel named three currencies; not invented. One tuple entry if asked.
Consequences:
- The privacy notice's single-cookie sentence stays true; an e2e test checks that choosing a currency sets no cookie and leaves web storage empty.
- `CLAUDE.md` (signature and privacy line), spec feature 3 and design README difference (8) updated.
- If the home-page "from" rate is ever shown (Task 1.8), it would have to follow this selector and the placement would need to be revisited.
