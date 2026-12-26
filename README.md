# Pass the Sky

[Play the arcade](https://clagradi.github.io/pass-the-sky/) · [Watch the 32-second handoff](https://github.com/clagradi/pass-the-sky/releases/download/v1.2.0/Pass-the-Sky-Relay.mp4) · [Booth mode](https://clagradi.github.io/pass-the-sky/?booth=1) · [Offline kit](https://github.com/clagradi/pass-the-sky/releases/tag/v1.2.0) · [How the handoff was tuned](AI_SHOWCASE.md) · [MIT](LICENSE)

One screen. One button. Twenty-four seconds. Each time you miss a ring, the next person in line gets a wider opening on that side. At the finish line they can take your wing away, watch the same input sequence again and see exactly how much you helped.

[**Try a six-wing handoff**](https://clagradi.github.io/pass-the-sky/#w1=7HWC8) on your phone. The practice flight starts with the misses of an example pilot. Catch a striped wing, land, then choose **Watch the pass** to find out what your own flight would have scored without it.

![A striped extension catches the next plane above the first ring](docs/assist.png)

## First visit

- **Take off.** Hold Space or press the sky to climb. Release to dive. The white nose is the scoring point. A mouse, touchscreen or single Space key works.
- **Gold** earns 100 points. A **striped wing** earns 60. Miss both and a fresh wing appears for the next person at that ring, above or below it. A consumed wing disappears. There is no crash or early elimination.
- **Next pilot** passes the station to another person. A missed wing is never banked for a third pilot. A new miss creates a new opportunity.
- **Take the wings** opens a larger QR at the end of a flight with misses. On a smaller screen choose **Share wings**. A scan or link carries only the twelve wing positions to a new guest relay. The next visitor in line can still play at the booth. [How a pass works](docs/boarding.md).
- **See a pass** on the title screen runs a short, clearly labeled two-pilot example from actual button sequences. The example never changes station history.
- **Watch the pass** on a score screen with a save shows your first assisted crossing. Remove the wing to see that crossing again with your exact input. This is separate from the example.

![A booth flight scoring 500 independently and 120 from the previous visitor, with a QR for the next pilot](docs/score.png)

## At a booth

[Download the game](https://github.com/clagradi/pass-the-sky/releases/download/v1.2.0/Pass-the-Sky.html) and [print the sign and crew sheet](https://github.com/clagradi/pass-the-sky/releases/download/v1.2.0/Pass-the-Sky-Counter.pdf). Open the HTML file on a laptop. Even the first flight needs no connection. Keep one tab open and pass the controls down the line. The printed QR supplies a simulated first pilot. A QR on the flight log carries that player's actual misses. A visitor opening the game for the first time on a phone needs a connection.

**Check the station with two clicks.** On a fresh booth, click **Take off** without touching the controls again. The plane misses low on every ring and scores zero. Click **Next pilot** and do the same. Wings at 4, 8 and 12 now catch the same path for 180 points. **Watch the pass** shows the first catch. Reload the booth to clear the two test flights.

The file and the hosted **Booth mode** keep totals just in memory. An unattended replay, guide or paused flight returns to the runway after 45 seconds. Tap or press Shift to keep reading. A paused flight never spends a wing or adds an unfinished result. [How to check the build](docs/booth.md).

The regular arcade saves the best score, counts of flights and assists, and 12 direction values in local storage when available. It keeps an open guide or paused flight until the player returns. The hosted build can cache its assets for offline use after a connected visit. Neither mode collects player names, microphone data or accounts. There is no tracking code. Hosting infrastructure can log page requests.

The log returns to the runway after 45 seconds. Backgrounding or losing focus pauses the flight. The question mark shows the scoring guide. Escape pauses or resumes. Sound is optional and made from a local noise buffer and short synthesized effects. The game recognizes reduced motion for decorative motion, with the moving course still integral to play. A visual timing game is not independently playable without sight. No event attendance figures or visitor study are claimed.

## Run and verify

Use Node.js 22 for development. The browser build includes its QR encoder, fonts and art. The offline booth is a single HTML file. Neither version needs an account, a key or a paid service.

```sh
npm ci
npm start
# Visit http://127.0.0.1:4439/
```

The development server serves the source files without the service worker. Stop it with Ctrl+C. To verify the browser build:

```sh
npm test
npx playwright install chromium webkit
npm run test:browser
npm run test:offline
npm run test:clock
npm run test:tickets
npm run test:booth
npm run build
```

Serve the contents of `dist/` under one HTTPS directory or a loopback address. The build hashes its own static assets and uses a scope-specific offline cache. Hosted subdirectories work without URL rewriting. The optional [Kotlin course generator](workshop/Course.kt) is only needed to regenerate or change the course. Its output is committed.

## Why this differs

The [event brief](https://cloud9.devpost.com/resources) calls for short, accessible-to-start rounds. A single booth cabinet makes players wait for one another. We wanted even an unlucky player to leave someone a useful result. Asynchronous cooperation already has a history, including fallen-player echoes in [Next Up Hero](https://store.steampowered.com/app/667810/Next_Up_Hero/). This experiment links an individual error to the next visitor's playable geometry for one turn, then isolates its contribution by replaying the controls. The goal is to make people root for the stranger taking their seat.

## Source and credits

The illustration, simulation, sound effects and course tools are original work for this project. The project was developed with AI assistance, IntelliJ IDEA and its bundled Kotlin compiler. Read the [workflow and limitations](AI_SHOWCASE.md). The local Barlow Condensed and Plus Jakarta Sans font files are covered by their respective [Barlow](public/fonts/Barlow-OFL.txt) and [Plus Jakarta Sans](public/fonts/Jakarta-OFL.txt) SIL Open Font Licenses. The code for [uqr](https://github.com/unjs/uqr) is bundled with its MIT notice in both versions. Development dependencies retain their own licenses. The project does not use sports data, player likenesses or game assets from other titles.
