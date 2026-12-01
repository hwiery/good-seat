# Good Seat: prototype status

**Status: compiles, is attached to the scene, and runs in the Lens Studio 5.25.1 preview. Not run on a device. LEAF not installed, not run.**

The guests, table and window are hand-placed stand-ins. Head pose and the blind button are the only inputs.

## What exists

| File | Role |
|---|---|
| `Assets/Scripts/Sightline.ts` | Judging. Not edited; byte-identical to `../prep/core` (`cmp`). `node --test`: 8 passed. |
| `Assets/Scripts/Ribbon.ts` | Solid, dashed and filled meshes |
| `Assets/Scripts/GoodSeatMain.ts` | Scene, steadying, moving state, blind, console, edge cues. Attached to scene object `GoodSeat`. |
| `Assets/Scripts/SelfCheck.ts` | Self-check, off (`run` = false). On the same object. Needs the editor as well as the tick. |
| `Assets/Materials/LineMat.mat` | Unlit material, cloned per colour when the Lens starts |

Layout (cm, reader at the origin looking along -Z): guests A(-37,-170) B(0,-170) C(37,-170) D(-48,0) E(48,0); window x -104..44,
y -30..90 at z -272; end seats x = ±106, z -72; table 150 wide. Changed in the fourth pass, see below.

## Verdicts, as run

Clear/harder/no. Planned values and values from the running Lens agree at all six; per-guest values are in
`../prep/shots/6-self-check.txt`.

| Seat | Blind up | Blind down |
|---|---|---|
| Centre (0,0,0) | 1/2/2 | 3/2/0 |
| Left (-106,0,-72) | 2/2/1 | 2/3/0 |
| Right (106,0,-72) | 2/2/1 | 2/3/0 |
| Arrival (0,20,130), in the core; blind up also seen in the Lens | 1/0/4 | 3/0/2 |

## Moving state (fourth pass)

While the head travels no verdict is current, so none is shown: plain dim thin outlines, no mouths, no labels, no chevrons, the
row on the console dim, the tally reads "Moving", `verdicts` empty and `counts` zero, `moving` true.

- Speed is the slope of the low-passed head position, using the real frame time.
- Enter: faster than 60 cm/s, or faster than 18 cm/s and more than 30 cm from where the head last was slow. A jump of more than
  40 cm also enters. Leave: slower than 18 cm/s for 0.08 s; the verdicts are then judged from the head's unsmoothed position.
- Why two rules (`../prep/calc-speed.ts`, simulated with the core): walks to the left end peak at 53 (5 s) and 79 cm/s (3.5 s),
  with 17 verdict changes on the way, the slowest at 31; but a slow 8 s walk peaks at 32, less than a 25 cm lean in 0.8 s (43).
  Sway of 3 cm at 1 Hz peaks at 15. Speed alone cannot separate a slow walk from a lean; distance from rest can. These are
  simulated movements, not a person's.
- The first value was 45. One self-check run in 12 failed on it (uneven frames pushed a lean over 45), so it is 60.
- What still changes while moving slowly: in the first 30 cm of a slow walk verdicts may change as usual, because they are current
  there. In a run of the recorded path (before the last changes) that was two on leaving the centre and two on leaving the end
  seat. Within about 0.1 to 0.16 s of a sudden start the old verdicts are still up.
- Small movements are not slowed: same 0.2 s hold as before.

## Field of view (preview, about 34 by 38 degrees)

A, B and C were moved and the window narrowed so that the centre seat and both end seats hold all three heads whole. Searched with
node against the unedited core (`../prep/calc-margin.ts`): all per-guest verdicts are the same as before in all eight states
(three seats and arrival, blind up and down). Smallest head shift that flips a verdict: centre 9.5, left 4, right 4, arrival 12 cm;
before, 9.5, 4, 4, 1. D and E were not moved. Shoulders are drawn narrower (19 cm half width, was 22), because the far three now
sit 37 cm apart.

| View | Result |
|---|---|
| Arrival, level | A, B, C whole with labels, console whole, the whole window. D and E out of view: a dashed chevron each side. |
| Centre, 10 degrees down | A, B, C whole with both labels, console and button whole; a chevron each side in the gap beside the necks. |
| Centre, ahead (4 degrees down) | Heads whole; the button is cut by the bottom of the view. |
| Centre, 18 degrees down | Console whole; heads cut by the top of the view. |
| Centre, turned 4.5 degrees right | A is cut; its label slides and stays whole; a dashed chevron stands beside the head. |
| Left and right end, 46 degrees in, 10 degrees down | A, B, C whole with their labels; one chevron. |
| Centre, blind down | A, B, C green; chevrons solid, pointing at D and E. |

Labels slide sideways along the rim, and down as far as the hair, while part of the head is in view. Chevrons: at most one per
side, for the nearest non-clear guest with more than a third of the head cut, 4.2 degrees below eye level, 0.12 s behind the head.
A partly visible guest's chevron stands beside the head. D and E are never in view with A, B, C from the centre seat; the row and
the chevrons are the substitute. Only these views were looked at.

## First press ignored: cause found, not a Lens bug

InteractionKit's `MouseInteractor` finds its target with a ray cast whose answer arrives a frame after the pointer moves, and
freezes targeting while the button is held. A touch where the pointer was not already begins on nothing and is lost. It switches
itself off outside the editor. Third-pass trials, a fresh refresh each: cold tap 0 of 7 (headless) and 0 of 5 (panel); pointer
already there, 5 of 5; real hover then touch, 5 of 5. Not re-run in the fourth pass.

## Self-check (not LEAF)

50 checks: the 42 from before (seats, blind, press) and 8 for the moving state (a walk from centre to left at 100 cm/s with a dead
stop, sampled every frame; a 3 cm sway; a 25 cm lean in 0.8 s). Counts as run:

- Final code, both previews at once: 50/50 in 6 of 6 runs. Verdicts back 0.26 to 0.29 s after the stop.
- With the earlier 45 cm/s threshold: 6 runs 50/50; then, after the prebuild change, 11 of 12 runs 50/50 and one 49/50 (the lean).
- Deliberate break (moving thresholds out of reach), since removed: 48/50 FAIL in both previews, with the two expected lines.
- The press goes through InteractionKit's dispatcher; aiming is not part of it. The reader moves through
  `GoodSeatMain.readerOverride`, which only the self-check sets; edge cues, label sliding and gaze following are not covered.
- `run: true` under `ScriptInputsDefault` in `Scene.scene` is not a stored value. Every input is listed there as `true`, including
  numbers, enums and themes: it marks an input that is at its declared default, which for `run` is false. There is nothing to
  change; a re-add of the component was tried, left a duplicate, and was undone before saving. With it off, nothing is printed
  (log of the last refresh).
- To run it: tick `run` on GoodSeat/SelfCheck, refresh the preview, read the log, untick it.

## Video without screen recording: works

`../prep/record-run-v2.ts` (through `ExecuteEditorCode`) uses the visible panel's `recordVideo` and `pose`. The press uses the
panel's `sendGesture` (Hover, Touch), which is on the object but not in `editor.d.ts`, so it may change. `InjectPreviewGesture`
on the recording panel cancels the recording.

- Result: `../prep/shots/run-40s-v2.mp4`, one uncut 50 s take, the third of three (the other two were deleted): arrival, walk to the
  centre, look left and right, walk to the **right** end, back to centre, hover and press Lower blind at 43.2 s, hold. Stills, one
  per 4 s: `../prep/shots/v2-frames`. `run-40s.mp4` was not changed.
- The first recording went to the left end. In the Sunlit Room that path goes through a piece of the room's furniture, so this one
  goes to the right end (mirrored, same 2/2/1). A shelf beside the arrival path is avoided with a small curve.
- **The take was made with the 45 cm/s moving threshold, before it was raised to 60.** Nothing else in the Lens changed after it.
- Seen in the 13 stills (each looked at): heads and labels whole at the seats; "Moving" in transit; at the end 3 of 5 clear, blind
  down. In transit the console is often partly or wholly out of view, because it stays at the seat. While the head turns the console
  lags and is cut at one side until it catches up. At the end seat the window frame line runs through the word "Angled". A cursor
  ring is drawn on the button after the press.
- Room: the panel was switched from "Evening Outdoor" to "Sunlit Room" with `PreviewPanelTool setConfig`, no prompt. The Lens's
  window is a pale pane on the room's far wall, over two framed posters and partly over furniture; it is not one of the room's own
  (curtained) windows. Lowered, the blind is thin slats and the posters show through, since the display is additive. Evening Room
  (too dark) and Colorful Home (cluttered, its own window half behind the pane) were looked at and not used.
- 1392 by 2240, H.264, 8.8 Mb/s, 55 MB. An audio track, silent (-91 dB by `volumedetect`). The toolkit says that track can carry
  the microphone: strip it before publishing.

Frame times (`../prep/frame-times.mjs`, from `ffprobe` packet times):

| | Old take (Evening Outdoor) | v2 take (Sunlit Room) |
|---|---|---|
| Frames, frames per second | 1222, 29.1 | 1068, 21.3 |
| Median, 95th, 99th percentile | 33, 53, 105 ms | 40, 75, 95 ms |
| Over 50 ms | 82 | 421 |
| Over 100 ms | 14 | 7 |
| Over 200 ms, worst | 3, 407 ms | 0, 133 ms |

The worst frames are fewer and shorter, but the average is lower: the v2 take is **not** smoother overall. The two discarded takes
had 11 and 9 frames over 100 ms, worst 128 and 120 ms, 21.6 and 21.0 frames per second.

Why (temporary probe in the Lens, since removed): the Lens script takes 0.12 to 0.19 ms per frame, 3 ms at most. Gaps of 80 to
103 ms happen without recording too. Most long frames in the old take and all three new ones come about 3.0 s apart, so
something in the editor does it; its source was not found. The preview also runs slower while the editor pushes camera poses
(about 230 frames in 10 s against 325 to 345 at rest), at 16 ms or 33 ms between pushes alike. The heavier room and memory
pressure on this Mac are likely too, not measured. In the Lens: materials and text are now prepared at start, the row is sorted
only when the seat changes. The headless preview was closed while recording.

## Also changed

- A settled guest's waiting time is cleared, so a later change always waits the full hold (one frame apart in a dry run before).
- The console returns to the middle when the head rests more than 1 degree off it (was 3).

## Frame rate

Only the recordings above, in a 1392 by 2240 panel on this Mac. No device number.

## Deviations from the brief

- Guests are flat busts that turn to the reader. Eyes, nose and mouth slide to show which way they face. Lips are not drawn for "no".
- Fills are dim and write depth, so a bust hides the window lines behind it.
- Tally, guest row and button are one console. It moves to the nearest seat and follows head yaw (above 14 degrees, or 1 when
  resting), up to 50. It grows up to 1.6 times when the reader is farther away. Row order is left to right from that seat.
- Seat markers lie on the table, not at the seats.
- The window counts as covered only when the 0.9 s blind animation ends.
- Steadying: 0.12 s low-pass, 0.2 s hold, 1.5 cm deadband.

## Not tested

- LEAF scenarios (held in `../prep/leaf-held`, not compiled against this code; the moving state's empty `verdicts` may break them).
- Device, hand input, comfort, brightness in real light, text legibility on the display, device performance.
- The moving state and steadying with a real head: its speeds are simulated, and real tracking jitter may cross them.
- The edge cue on the device's real field of view.
- A person using a mouse in the preview. The panel-size effect on the recording.

## Repository notes

- `Packages/AiPreviewAgentInspect.lspkg` is removed (nothing outside its own metadata referred to it; the preview compiles and runs).
  Lens Studio's inspection tools install it again when used.
- `.virtual-scene.json` and `.gitattributes` are untracked and were left alone.
- `../prep/core/Sightline.test.ts`, "shipped layout numbers", still holds the layout from before the fourth pass. It passes, but it
  no longer describes this Lens.
- Helpers outside this repository: `../prep/record-run.ts`, `record-run-v2.ts`, `press-trials.ts`, `pose-panel.ts`,
  `calc-geometry.ts`, `calc-margin.ts`, `calc-speed.ts`, `frame-times.mjs`.
- The panel's room is a local Lens Studio setting and is not stored in this repository.

## A human must decide

1. Allow or deny the LEAF Plugin prompt, then whether to restore `../prep/leaf-held` and update its tests.
2. Whether the console should follow seat and gaze, or stay fixed.
3. Whether chevrons plus the row are enough for the guests that do not fit the view.
4. Whether the v2 video's frame rate is good enough, or it is recorded again on a quieter Mac (with the 60 cm/s threshold).
5. Whether a press made with an undocumented call is acceptable in the video, or a person should press it on camera.
6. Whether to update the layout in the core test.
