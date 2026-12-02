# Good Seat: build report

**Status: builds the approved brief (`devpost/design-brief.md`) for SPECS. Compiles, runs in the Lens Studio 5.25.1 preview.
All five done criteria pass the in-Lens self-check (74/74, 3 counted runs plus 1 in the visible panel). LEAF scenarios are
written for all five but are not compiled and not run, because LEAF is not installed (the LEAF Plugin permission was not
granted). Not run on a device; no SPECS device is available.**

This build continues the preview prototype (branch `prototype`, merged into `main`). The earlier notes, PROTOTYPE.md, were
renamed to this file. For this pass the running Lens was checked against every line of the brief, and what already matched
was kept. The changes in this pass:

- `Assets/Scripts/SelfCheck.ts`: every check is labelled with its done criterion (C1-C5); new checks for the blind visibly
  moving (C2), reason words in transit and after the stop (C4), and the real view from each chair (C5).
- `Assets/Scripts/GoodSeatMain.ts`: three read-only report methods for the self-check (`blindReport`, `sceneReport`,
  `cueReport`), and `HEAD_R`/`HEAD_H` are exported. Behaviour is unchanged.
- `../prep/leaf-held/Tests`: one held LEAF scenario per done criterion (unrun, see below).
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

## LEAF: written, not run

`../prep/leaf-held/Tests` has one scenario per criterion: `Criterion1CentreScenario` to `Criterion5ViewScenario`, the shared
`SeatTestKit.ts` and `LeafIndex.ts`. The three older scenarios were removed. They move the real camera with DeviceTracking
paused and press the button with `DefaultLeafInteractor.trigger`, the same approach as the self-check.

They are **not compiled and not run**. LEAF is not installed in this project, and installing it raises the LEAF Plugin
permission prompt, which has not been granted. The LEAF import paths are copied from the earlier held files and are
unchecked. To use them: allow the plugin, install LEAF, copy `Tests` into `Assets`, attach `LeafIndex`, compile, fix
whatever the real API differs in, and run.

## Unrun or unchecked

- LEAF (above). Device, hand tracking, real head jitter against the "Moving" speeds, brightness, comfort, text on the real
  display, device frame rate.
- Aiming at the button is not in the self-check; the screenshot press used the panel pointer through an undocumented call
  (`sendGesture`, `../prep/pose-panel.ts`).
- In C1-C4 the reader moves through the test seam, not the tracked camera; only C5 moves the camera.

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

1. Allow or deny the LEAF Plugin prompt. If allowed, install LEAF and run the held scenarios.
2. Whether a 2 % margin at the end chairs is enough, or the far row should sit closer together.
3. Whether the stand-ins should exist in the scene at edit time, as the brief asks.
4. Whether the console should follow seat and gaze, or stay fixed.
5. Whether to unplug the Android phone while recording, and record again if the frame rate improves.
