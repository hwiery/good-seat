# Good Seat: build report

**Status: builds the approved brief (`devpost/design-brief.md`) for SPECS. Compiles, runs in the Lens Studio 5.25.1 preview.
All five done criteria pass the in-Lens self-check (74/74, 3 counted runs plus 1 in the visible panel) and pass LEAF in the
preview (one scenario per criterion, each run twice, 10 of 10 passed; LEAF was also shown to fail on a deliberately wrong
expectation). Not run on a device; no SPECS device is available.**

This build continues the preview prototype (branch `prototype`, merged into `main`). The earlier notes, PROTOTYPE.md, were
renamed to this file. For this pass the running Lens was checked against every line of the brief, and what already matched
was kept. The changes in this pass:

- `Assets/Scripts/SelfCheck.ts`: every check is labelled with its done criterion (C1-C5); new checks for the blind visibly
  moving (C2), reason words in transit and after the stop (C4), and the real view from each chair (C5).
- `Assets/Scripts/GoodSeatMain.ts`: three read-only report methods for the self-check (`blindReport`, `sceneReport`,
  `cueReport`), and `HEAD_R`/`HEAD_H` are exported. Behaviour is unchanged.
- `Assets/Tests`: one LEAF scenario per done criterion, run in the preview (see "LEAF: run in the preview").
- `../prep/shots`: shots 1-5 and `6-self-check.txt` replaced.

`Assets/Scripts/Sightline.ts` (the judging) was not edited.

## Done criteria: how each was checked, and the result as run

The self-check runs inside the Lens in the editor preview when `run` is ticked on GoodSeat/SelfCheck (it is off and saved
off). It is **not LEAF**. C1-C4 move the reader through a test seam (`GoodSeatMain.readerOverride`) and press the button
through InteractionKit's dispatcher (Hover, TriggerStart, TriggerEnd, HoverExit), so the Interactable, UI Kit's Button and
the Lens's listener run as in a real press; aiming (the ray cast) is not tested. C5 pauses DeviceTracking, places the real
camera at each chair and projects with the camera itself.

Counted runs of the final code: hidden preview at 14:03:49, 14:04:22 and 14:04:53, and the visible "Preview 1" (Sunlit
Room) at 14:00:52, all on 2 Dec 2026: **74/74 PASS in each** (C1 5/5, C2 20/20, C3 20/20, C4 11/11, C5 18/18). The full
lines of one run are in `../prep/shots/6-self-check.txt`.

The self-check can fail. With the expected sill height in C2 deliberately set wrong (-20 cm instead of -30), it reported
73/74 FAIL: C2 19/20 FAIL, every other criterion PASS, and exactly the one line expected. The break was then removed.

| # | Criterion (brief) | Checked by | Result as run |
|---|---|---|---|
| 1 | Centre chair, window open: 1 clear, 2 harder, 2 cannot be read; the two backlit faces say "Backlit" | Self-check: tally, per-guest verdicts, words on show, tally text, button label. Screenshot `1-centre.png` | **Pass**: 1/2/2, A and B "Backlit", "1 of 5 clear". The screenshot shows it too |
| 2 | Pinch "Lower blind": the blind lowers visibly; once down the centre shows 3/2/0; the button says "Raise blind"; raising restores 1 | Self-check: the bottom slat measured 0.4 s into each move and at the end; verdicts while moving and when down; button label; criterion 1 again after raising. Screenshot `4-centre-blind-down.png`, pressed through the panel's own pointer input | **Pass**: part way down at 0.4 s (bottom slat 83.8 to about 36 cm, progress 0.45-0.49); at the sill (-30 cm) when down; 3/2/0; "Raise blind"; after raising, 1/2/2 and "Lower blind". In the screenshot the slats cover the pane and A, B, C are green |
| 3 | Left or right end chair: 2/2/1 with the window open, 2/3/0 with the blind down | Self-check, both ends, both blind states. Screenshots `2-left-end.png`, `3-right-end.png`, `5-left-end-blind-down.png` | **Pass**: 2/2/1 and 2/3/0 at both ends, with the expected words |
| 4 | Walking between chairs shows "Moving" and no reason words; verdicts and words return within about 0.3 s of stopping | Self-check, every frame of a 100 cm/s walk from the centre to the left with a dead stop (first 0.3 s skipped), plus a 3 cm sway and a 25 cm lean, which must not blank the verdicts | **Pass**: 29-31 frames sampled in transit (45 in the panel), none with a verdict or a word on show, tally always "Moving"; back 0.28-0.31 s after the stop (limit set at 0.35); the first verdicts and words after the stop are the left chair's. Sway and lean: never blanked |
| 5 | From each chair, looking across the table, the three far faces and their words are in view; a guest out of view who is not clear has a chevron | Self-check with the real camera at each chair, looking at the middle of the far row 10 degrees down: each far head to the outer edge of a 2 cm outline, each word's plate, each chevron (its side, its guest's line style, itself in view). Screenshots 1-3 from the same poses in Preview 1 | **Pass** at all three chairs. Smallest margin to the view's edge: 2.5 % of the view at the centre, 2.0 % at each end. Chevrons: centre, left to D and right to E; left end, right to D; right end, left to E |

### What only the eye checked (screenshots, Preview 1, 1392 by 2241, Sunlit Room)

Each one was looked at:

- `1-centre.png`: centre chair, blind up. A, B, C whole; "Backlit" on A and B on dark plates; C solid green; a chevron at each side; console with five icons, "1 of 5 clear" and "Lower blind".
- `2-left-end.png`: left end, blind up. A dashed with "Backlit", B thin with "Angled", C green, all whole; one chevron on the right; "2 of 5 clear".
- `3-right-end.png`: right end, blind up. A green, B "Angled", C dashed "Backlit", all whole; one chevron on the left.
- `4-centre-blind-down.png`: centre, after a press through the panel's pointer (hover, then touch). Slats across the pane, A B C green, "3 of 5 clear", button "Raise blind" in its hover colours. The pointer's ring stays drawn on the button because the pointer stays there.
- `5-left-end-blind-down.png`: left end, blind down. A and B "Angled", C green, "2 of 5 clear".

Only the eye judged these: that the line styles read as three levels without colour, that the words are legible, that the
blind "visibly" lowers, and how the console sits against the far row (it overlaps the far guests' shoulders, not their faces).
Text legibility at 150 cm on the real display is not checked.

The panel shows the room in a tall frame, but the Lens content is drawn only in a central band of about 0.88 width to
height. The camera reports aspect 0.875 in both the visible and the hidden preview, so the self-check's projection matches
the drawn area. Nothing in the panel is cut beyond what the self-check sees.

No screenshot of the walking state was made in this pass. The pose helper's timers stop when the editor script returns, and
the verdicts return within 0.3 s of a stop, which is faster than a capture. The moving state was seen in the stills of the
v3 video (`../prep/shots/v3-frames`, made with the same behaviour code), and C4 is covered frame by frame by the self-check.

## LEAF: run in the preview

The entrant granted the LEAF Plugin permission ("trust on load") on 2 Dec 2026. `Packages/Leaf.lspkg` (with its dependency
`Packages/Bitmoji 3D.lsc`) and the plugin in `Plugins/` are in the project. `Assets/Tests` has one scenario per criterion
(`Criterion1CentreScenario` to `Criterion5ViewScenario`), the shared `SeatTestKit.ts` and `LeafIndex.ts`. `LeafIndex.ts` is
attached to a root scene object "LeafIndex"; the plugin added its own root object "LEAF Plugin Bridge" when its panel opened.

The scenarios compiled against the installed package with no changes to their logic: the import paths were right. What was
changed in `Assets/Tests`: stale "not compiled, not run" header comments; in C5, a log line per chair and one added assertion
from the brief (at most one chevron per side). No expectation was loosened. No Lens code was changed, so the self-check was
not re-run.

They run through the LEAF MCP tools (`run_leaf_scenario`, preview target, one at a time). The scenarios move the real
camera with DeviceTracking paused and press the button with `DefaultLeafInteractor.trigger` on the "BlindButton"
interactable (the Interactable fires as in a press; aiming is not tested). Each result below is the Lens-side
`DefaultLeafScenarioManager` PASSED/FAILED line in the Lens Studio log, not only the tool's return value.

Runs on 2 Dec 2026: round 1 18:16:20-18:17:03, round 2 after 18:18. **Every scenario: 2 of 2 PASSED.**

| # | Scenario id | What it asserts | LEAF result |
|---|---|---|---|
| 1 | `c1-centre` | Centre chair, window open, after settling: tally 1/2/2, tally text "1 of 5 clear", words on show exactly "A:Backlit B:Backlit D:Angled E:Angled", per-guest verdicts A, B no/backlit, C clear, D, E harder/angled; button "Lower blind" | **Pass, 2 of 2** |
| 2 | `c2-blind` | Press "Lower blind": 0.4 s in, the blind is part way (0 < progress < 1, bottom slat over 5 cm lower); when down progress 1, bottom at the sill (-30 cm), 3/2/0, words "D:Angled E:Angled", button "Raise blind". Press again: 0.4 s in it is rising; when up progress 0, 1/2/2 with A, B "Backlit", button "Lower blind" | **Pass, 2 of 2** |
| 3 | `c3-end-seats` | Left end 2/2/1 ("A:Backlit B:Angled D:Angled"), right end 2/2/1 ("B:Angled C:Backlit E:Angled"); blind lowered from the right end: 2/3/0 at the right ("B:Angled C:Angled E:Angled") and the left ("A:Angled B:Angled D:Angled"); raised again from the centre, 1/2/2 | **Pass, 2 of 2** |
| 4 | `c4-walk` | A 100 cm/s walk from the centre to the left chair, sampled about every frame after the first 0.3 s: tally "moving", text "Moving", no words, no verdicts in every sample (more than 10 samples); after a dead stop, verdicts back within 0.35 s; then the left chair's 2/2/1 and words | **Pass, 2 of 2**: 44 and 41 samples in transit, 0 wrong; back 0.29 s and 0.30 s after the stop |
| 5 | `c5-view` | At the centre, left and right chairs (camera looking at the middle of the far row, 10 degrees down): each far head (A, B, C) out to a 1 cm outline edge and each shown word's plate project inside the view; every out-of-view guest who is not clear has a chevron on its side; at most one chevron per side; each chevron belongs to a guest who is not clear, is in that guest's line style and is in view | **Pass, 2 of 2**. Round 2 log: centre, D and E out of view with chevrons left (D) and right (E); left end, D out of view, chevron right; right end, E out of view, chevron left. So the chevron checks are not empty |

**LEAF can fail.** With C1's expected tally deliberately set to "2/2/1", `c1-centre` returned `failed` and the log said
`FAILED: c1-centre - AssertionError: Expected: "2/2/1" - Received: "1/2/2"`. The wrong expectation was removed, the code was
recompiled, and `c1-centre` passed again (that is its round 2 run).

C4's return time (0.29-0.30 s) is close to its 0.35 s limit, and the brief says "about 0.3 s". It passed in both LEAF runs
and in every self-check run, but the margin is thin.

## Unrun or unchecked

- LEAF on a device (not attempted; no SPECS device). LEAF in the preview checks logic only: the verdicts, words, button
  label and geometry are read from the Lens's own report methods and the camera's projection, not from pixels.
- Device, hand tracking, real head jitter against the "Moving" speeds, brightness, comfort, text on the real display, device
  frame rate. Whether the outlines and words read well is judged only by eye in the screenshots above ("feel unproven").
- Aiming at the button is not in the self-check or in LEAF (`trigger` fires the Interactable directly); the screenshot press used the panel pointer through an undocumented call
  (`sendGesture`, `../prep/pose-panel.ts`).
- In the self-check's C1-C4 the reader moves through the test seam, not the tracked camera; only C5 moves the camera. The
  LEAF scenarios move the real camera for all five.

## Differences from the brief

- Stand-ins are built by `GoodSeatMain` when the Lens starts. They are named in the runtime hierarchy ("Guest A", "Window",
  "Table", "Seat Left"…) but do not appear in the Scene panel at edit time. The brief asks to "keep it obvious in the scene".
- Guests are flat head-and-shoulder busts that turn to the reader. Eyes, nose and mouth slide to show which way the guest
  faces. Lips are not drawn for "cannot be read". Fills are dim and write depth, so a bust hides the window lines behind it.
- Tally, guest row and button are one console. It moves to the nearest chair and follows head yaw (above 14 degrees, or 1
  degree when resting, up to 50), and grows up to 1.6 times when the reader steps back. It sits 18.4 degrees down; the row
  runs left to right as seen from that chair.
- The window counts as covered only when the 0.9 s blind animation ends, so verdicts change at the end of the move.
- Steadying: 0.12 s low-pass, 0.2 s hold, plus a 1.5 cm deadband. Moving state: faster than 60 cm/s, or faster than 18 cm/s
  and more than 30 cm from where the head was last still; still for 0.08 s ends it. These speeds are simulated, not measured
  on a person.
- The far row is 37 cm apart and the window 148 by 120 cm (x -104..44), as in the brief. The margin at the end chairs is
  small: 2 % of the view.
- Chevrons: at most one per side, for the nearest guest not clear with more than a third of the head out of view, 4.2
  degrees below eye level, trailing the head by 0.12 s.
- "Returns within about 0.3 s": measured at 0.28-0.31 s; the self-check limit is 0.35 s.

## Earlier passes, still true

- Verdicts at the three chairs and the arrival point agree with the node-tested core (`../prep/core`, 8 of 8 tests at the
  fifth pass; not re-run in this pass because the core did not change).
- First press ignored in the preview: InteractionKit's mouse interactor finds its target a frame after the pointer moves, so a
  cold tap is lost (0 of 12 in the third pass); with the pointer already over the button, 5 of 5. It is not a Lens bug.
- Video `../prep/shots/run-v3.mp4` (50 s, 29.8 frames per second, 928 by 1494) was made in the fifth pass with the same
  behaviour code. It has an audio track: strip it before publishing. Frame-time tables for the takes are in git history
  (PROTOTYPE.md).
- Long frames about 3.0 s apart were seen in the preview in earlier passes, source not found. In this pass the log shows
  "Found adb device ... SM_F711N" every 3.0 s: a connected Android phone being polled. It matches the period, but whether it
  causes the long frames was not tested.

## Repository notes

- `Packages/AiPreviewAgentInspect.lspkg` stays removed. PreviewInteractTool would install it again, so it was not used.
- `.virtual-scene.json` and `.gitattributes` are untracked and were left alone.
- Helpers outside this repository: `../prep/pose-panel.ts`, `record-run-v3.ts`, `calc-*.ts`, `frame-times.mjs`.

## A human must decide

1. Whether C4's 0.35 s limit is right for "about 0.3 s", given runs at 0.28-0.31 s.
2. Whether a 2 % margin at the end chairs is enough, or the far row should sit closer together.
3. Whether the stand-ins should exist in the scene at edit time, as the brief asks.
4. Whether the console should follow seat and gaze, or stay fixed.
5. Whether to unplug the Android phone while recording, and record again if the frame rate improves.
