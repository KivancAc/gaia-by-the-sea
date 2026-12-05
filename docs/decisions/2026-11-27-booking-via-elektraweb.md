# Booking runs on the hotel's Elektraweb booking engine
Date: 2026-11-27
Context: The site must take direct bookings. The hotel already uses Elektraweb as PMS / channel manager and sells on Booking.com and other OTAs, so availability must stay in sync across every channel. The owner wants online payment (deposit or full) at booking.
Decision: The website does not hold availability, rates or bookings. The booking bar and every "Check availability" / "Book" button send the visitor to the hotel's Elektraweb online-reservation engine, passing arrival date, departure date, adults and language where the engine supports it. Payment is taken on the Elektraweb engine through the hotel's bank virtual POS. Card data never reaches our site or servers.
Alternatives:
- Our own booking engine: would need availability, rates, payments and an admin panel, and would double-sell rooms already sold on OTAs unless we built a channel-manager integration. Rejected: cost and risk.
- Request form confirmed by e-mail: no live availability or payment. Rejected because the hotel already has an engine.
Consequences:
- The site has no database for bookings, and has no PCI scope on our side.
- The booking step's look and URL are controlled by Elektraweb, not by us; we only style the hand-off.
- Confirmed 2026-12-05 (hotel's answers + live check): engine at `https://gaiabythesea.rezervasyonal.com/` (TR) and `/en/` (EN); parameters `checkin`, `checkout` (YYYY-MM-DD), `adult`, `language`, optionally `currency`; it opens as its own page (redirect, no iframe); full payment online; site bookings show in Elektraweb under the agency "online rezervasyon", so they can be counted without analytics on our side.
