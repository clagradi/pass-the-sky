# A relay in a room with no Wi-Fi

A queue of visitors, a shared laptop and one button mapped to Space are enough. Keep a mouse nearby for setup. [Download the HTML and PDF](https://github.com/clagradi/pass-the-sky/releases/tag/v1.2.0) before leaving for the venue. Transfer them to the booth by USB if needed. The game opens directly from disk. Print page one for the queue and keep page two behind the counter.

[![Pass the Sky counter sign with the three ring crossings](counter.png)](https://github.com/clagradi/pass-the-sky/releases/download/v1.2.0/Pass-the-Sky-Counter.pdf)

## Can you prove it with no piloting skill?

Open the file. Click **Take off**, leave the plane alone and let it land. Click **Next pilot** and do the same. Avoid Space for this particular check because holding it would change the path.

| Click | Solo | From the previous flight | Total | Catches |
| --- | ---: | ---: | ---: | --- |
| Take off | 0 | 0 | 0 | None |
| Next pilot | 0 | 180 | 180 | Rings 4, 8 and 12 |

Click **Watch the pass** to see the extra opening at ring four. Remove it in the replay. The nose now passes below the gold ring. This also exposes a limitation. An unattended plane can earn help, so the flight log measures crossings assisted, not how many people visited or learned to fly. Reset before the first visitor.

[Recorded browser check](booth-check.json) ran two full 24-second flights in Chromium with the network disabled from the first navigation. Wall time runs from the click request until the score screen is observed, including polling. The source hash identifies the precise HTML file. The two clicks were automated with a real clock. This tests the scoring rule. Visitor experience and queue throughput would require people at a booth.

## What survives a walk-away?

- A **completed flight** leaves its one-turn wings even after the screen returns to the runway.
- A **paused flight** gets discarded after 45 seconds of inactivity in booth mode. The same incoming wings wait for the next pilot. No score or turn is added.
- The **example** never starts a flight. A forgotten guide or replay returns to the runway after 45 seconds. Tap or use Shift to extend the time.
- **Reload** clears the booth. The file and the [hosted booth](https://clagradi.github.io/pass-the-sky/?booth=1) do not read or write the personal arcade's local scores. A scan starts a separate [guest relay](boarding.md). Scanning the score copies this flight's wings. Scanning the printed sign starts a practice flight with six wings. Guest scores never replace the phone's personal record.

The ordinary arcade has no timeout in the guide, during pause, while sharing or inside a replay. Closing a panel over the flight log now gives the next person a fresh 45 seconds to use it.

## Reproduce the checks

After `npm ci` and `npx playwright install chromium webkit`:

```sh
npm run test:booth
node tests/counter.mjs
npm run test:tickets
```

The **Booth check** run configuration in IntelliJ IDEA runs the first command. It rebuilds the file with esbuild, embeds the two font licenses and the MIT license, and checks regular play, hosted booth mode and the file in Chromium and WebKit. It advances the clock for abandoned sessions, replays the two recorded input traces and checks both panels and actions at five sizes from 320 pixels wide. The second command is the separate real-time check above. The third command decodes the rendered QR and tests a recipient on a second page. The output folder is `test-results/booth/`.

To rebuild the print sheets, install [uv](https://docs.astral.sh/uv/) and run:

```sh
node workshop/poster.mjs
uv run --script workshop/print.py
```

The pictures come directly from the game's canvas drawing functions. The sign reuses the game's fonts. A printable station needs neither Python nor Node after the kit has been built.
