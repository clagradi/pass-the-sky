# Pass the Sky

[Play the arcade](https://clagradi.github.io/pass-the-sky/) · [How the handoff was tuned](AI_SHOWCASE.md) · [MIT](LICENSE)

One screen. One button. Twenty-four seconds. Each time you miss a ring, the next person in line gets a wider opening on that side. At the finish line they can take your wing away, watch the same input sequence again and see exactly how much you helped.

![A striped extension catches the next plane above the first ring](docs/assist.png)

## First visit

- **Take off.** Hold Space or press the sky to climb. Release to dive. The white nose is the scoring point. A mouse, touchscreen or single Space key works.
- **Gold** earns 100 points. A **striped wing** earns 60. Miss both and a fresh wing appears for the next person at that ring, above or below it. A consumed wing disappears. There is no crash or early elimination.
- **Next pilot** passes the station to another person. A missed wing is never banked for a third pilot. A new miss creates a new opportunity.
- **See a pass** on the title screen runs a short, clearly labeled two-pilot example from actual button sequences. The example never changes station history.
- **Watch the pass** on a score screen with a save shows your first assisted crossing. Remove the wing to see that crossing again with your exact input. This is separate from the example.

![A flight scoring 500 independently and 120 from the previous visitor](docs/score.png)

## At a booth

Use one tab on a shared device. Let a new group start in a fresh browser profile. Open the hosted build online once, then reload to check the cache before unplugging the connection. In a normal browser the game only saves the best score, counts of flights and assists, and 12 direction values in local storage. It collects no player names, microphone data or accounts. There is no tracking code. Hosting infrastructure can log page requests.

The log returns to the runway after 45 seconds. Backgrounding or losing focus pauses the flight. The question mark shows the scoring guide. Escape pauses or resumes. Sound is optional and made from a local noise buffer and short synthesized effects. The game recognizes reduced motion for decorative motion, with the moving course still integral to play. A visual timing game is not independently playable without sight. No event attendance figures or visitor study are claimed.

## Run and verify

Use Node.js 22. The game itself has no runtime dependencies or build server. No keys or paid services are required.

```sh
npm ci
npm start
# Visit http://127.0.0.1:4439/
```

The development server serves the source files without the service worker. Stop it with Ctrl+C. To verify the browser build:

```sh
npm test
npx playwright install chromium
npm run test:browser
npm run test:offline
npm run build
```

Serve the contents of `dist/` under one HTTPS directory or a loopback address. The build hashes its own static assets and uses a scope-specific offline cache. Hosted subdirectories work without URL rewriting. The optional [Kotlin course generator](workshop/Course.kt) is only needed to regenerate or change the course. Its output is committed.

## Why this differs

The [event brief](https://cloud9.devpost.com/resources) calls for short, accessible-to-start rounds. A single booth cabinet makes players wait for one another. We wanted even an unlucky player to leave someone a useful result. Asynchronous cooperation already has a history, including fallen-player echoes in [Next Up Hero](https://store.steampowered.com/app/667810/Next_Up_Hero/). This experiment links an individual error to the next visitor's playable geometry for one turn, then isolates its contribution by replaying the controls. The goal is to make people root for the stranger taking their seat.

## Source and credits

The illustration, simulation, sound effects and course tools are original work for this project. The project was developed with AI assistance, IntelliJ IDEA and its bundled Kotlin compiler. Read the [workflow and limitations](AI_SHOWCASE.md). The local Barlow Condensed and Plus Jakarta Sans font files are covered by their respective [Barlow](public/fonts/Barlow-OFL.txt) and [Plus Jakarta Sans](public/fonts/Jakarta-OFL.txt) SIL Open Font Licenses. Development dependencies retain their own licenses. The project does not use sports data, player likenesses or game assets from other titles.
