# What a miss is worth

For a single event kiosk, the interesting player is the one who just lost. How can that player help a stranger without a second controller or a leaderboard? In Pass the Sky a miss leaves a small extension on the same side of one ring for one visitor. We needed a way to show that the previous visitor actually made a difference.

## Building the game with IntelliJ IDEA

This is an AI-assisted project. OpenAI Codex contributed to ideation, code, tests, artwork expressed as drawing commands and documentation. The JetBrains tools used were IntelliJ IDEA 2026.3.2 and the Kotlin distribution bundled in the IDE. The workflow used IDEA's command-line entry points. No Junie or Air session is claimed.

The repository includes a shareable [web module](.idea/pass-the-sky.iml), [inspection profile](.idea/inspectionProfiles/Game.xml) and [run configurations](.idea/runConfigurations) for playing, checking flight invariants and exercising the browser. The IDE formatter applied the project EditorConfig to the handwritten sources. The first offline inspection reported 41 signature warnings in the art file. An optional stroke parameter was being omitted at fill-only call sites. Giving the parameter an explicit default documented that contract. A variable named like a jQuery selector also triggered 19 selector warnings even though the game uses plain DOM calls. Renaming it clarified what it did. A repeat inspection of the source directory dropped both groups. It still marked 16 module exports as unused in that scope, including the course constants. The entry point, browser tests and imports exercise them, so they were kept.

## An executable level design decision

A large automatic bonus quickly stops feeling earned. We built a second implementation in [Kotlin](workshop/Course.kt) to choose the smallest wing that retained at least 96% of the widest candidate's coverage in a seeded test. It emits the live course, timing constants, selected wing length and demonstration inputs into [course.js](src/course.js). The game needs no JVM on the booth computer.

```sh
# On macOS, the script looks inside the installed IntelliJ IDEA bundle.
# On other platforms use IDEA_HOME or a Kotlin compiler and Java on PATH.
./workshop/run.sh
git diff -- src/course.js
npm test
```

The controller has a noisy target, a short prediction horizon and delayed reactions. These are **1,024 synthetic pairs**, not playtest participants. The same seeds were used for each width. A benefiting pair has at least one save for the second pilot.

| Added opening as a share of screen height | Benefiting pairs | Saved crossings |
| ---: | ---: | ---: |
| 5.5% | 389 | 493 |
| 8.5% | 451 | 641 |
| **11.5%** | **486** | **726** |
| 14.5% | 493 | 762 |
| 17.5% | 502 | 792 |

11.5% retains 486 of 502 benefiting pairs in these simulations. The model tests the rule, not whether people like the game. A real queue trial should check that the first player understands the handoff, that the next player notices it and that nobody needs a staff explanation.

## The proof fits in a button

The browser integrates position at 120 Hz. Incoming wings change scoring alone. At landing a second run consumes the recorded button transitions at the same ticks with all wings removed. The game checks that the difference equals exactly 60 times the number of assists before updating the station. No button tape is stored between visits.

The course tool selected an illustrative pair with a save at the first ring. The first pilot scores 600. The next hits five rings and catches two wings, at rings 1 and 9, for 620. Removing the wings gives 500. The browser test drives Space on the actual page, verifies these results, opens the replay and tests the UI at a narrow width. A separate mobile-browser check reloads offline and takes off using touch. The same input sequence is used in the demonstration video, with an external caption and control display. There are no live players in the benchmark.

The game has no AI calls during play. The creative work was deciding what a miss should mean and building the playable counterexample. An unpredictable inference step during a flight would make that comparison harder to trust.

## What happened when somebody walked away?

A score screen had a 45-second timeout. If a visitor opened the replay, that timer fired under the dialog and never started again. In the first browser check the score was still there 100 seconds after closing the replay. A second failure was visible in portrait. The same CSS rule that anchored the takeoff control on the poster also put the replay buttons outside their dialog.

The [Booth check configuration](.idea/runConfigurations/Booth_check.xml) runs a [repeatable exercise](tests/booth.mjs) in Chromium and WebKit. Open a replay, wait, dismiss the guide, abandon a paused flight and fly the next pilot's exact inputs. The previous pilot still contributes 120 points. Ordinary play keeps indefinite reading time. Booth mode gives the station back without counting an interrupted flight.

An IntelliJ offline inspection of the 1.1 source in a fresh directory flagged 21 exported symbols and properties as unused. They included the plane renderer, the replay controls and the function that records a landing. Following those imports and running the browser checks made it clear why deleting the flagged code would break the game.

The most useful proof for the person running a booth turned out to need no inspection tools or input tape. Click twice on a [fresh offline copy](docs/booth.md), one flight at a time. Both planes dive. The second earns 180 points.
