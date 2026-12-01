# Good Seat: prototype status

**Status: compiles, is attached to the scene, and runs in the Lens Studio 5.25.1 preview. Not run on a device. LEAF not installed, not run.**

The guests, table and window are hand-placed stand-ins. Head pose and the blind button are the only inputs.

## What exists

| File | Role |
|---|---|
| `Assets/Scripts/Sightline.ts` | Judging. Not edited; byte-identical to `../prep/core` (`cmp`). `node --test`: 7 passed. |
| `Assets/Scripts/Ribbon.ts` | Solid, dashed and filled meshes |
| `Assets/Scripts/GoodSeatMain.ts` | Scene, steadying, blind, console, edge cues. Attached to scene object `GoodSeat`. |
| `Assets/Scripts/SelfCheck.ts` | Self-check, off (`run` = false). On the same object. Needs the editor as well as the tick. |
| `Assets/Materials/LineMat.mat` | Unlit material, cloned per colour at runtime |

Layout (cm, reader at the origin looking along -Z): guests A(-48,-144) B(0,-144) C(48,-144) D(-48,0) E(48,0); end seats
x = ±106, z -72; table 150 wide.

## Verdicts, as run

Clear/harder/no. Planned values and values from the running Lens agree at all six; per-guest values are in
`../prep/shots/6-self-check.txt`.

| Seat | Blind up | Blind down |
|---|---|---|
| Centre (0,0,0) | 1/2/2 | 3/2/0 |
| Left (-106,0,-72) | 2/2/1 | 2/3/0 |
| Right (106,0,-72) | 2/2/1 | 2/3/0 |
| Arrival (0,20,130), in the core only | 1/0/4 | 3/0/2 |

## Field of view (headless preview, about 34 by 38 degrees)

| View | Result |
|---|---|
| Arrival (0,20,130), level | Whole heads A, B, C with both labels, console whole. D and E out of view: one dashed chevron on each side. |
| Centre, ahead | B whole. A and C heads are cut by the view edge (18.4 degrees off axis). Left chevron dashed (A, backlit), right solid (E, harder; C is clear so it is skipped). |
| Centre, at A | A whole, label on the pane, clear of the frame lines; one chevron on each side. |
| Centre, at D | D fills the view; its label now sits inside it (it was above the view before). |
| Centre, 45 degrees right | Console followed; a chevron on each side. Seat labels behind the console are now hidden (one showed through it). |
| Centre, down | Console, tally and button whole. A chevron touches the console's top corner on each side. |
| Left and right end | B and the far guest whole; A (left) or C (right) is half in view, so it gets no chevron. Its label is cut. |
| Centre, blind down | A, B, C green; chevrons turn solid and point at D and E. |

Chevrons: at most one per side, only for a guest whose head centre is outside the view and who is not clear, in that guest's
line style. They stay at world eye level (within 45 % of the half view) and trail the head by 0.12 s. No label was unreadable
against the window frame in the views captured. On the arrival view A's label is close to the left chevron but does not touch it.
The centre seat still cannot show all five guests at once; the row on the console and the chevrons are the substitute.

## First press ignored: cause found, not a Lens bug

Cause (InteractionKit source, confirmed with a temporary probe in the running Lens, since removed): InteractionKit's
`MouseInteractor` finds its target with a ray cast whose answer arrives a frame after the pointer moves, and it freezes
targeting while the button is held. A touch at a place the pointer was not already on therefore begins on nothing
(`triggerStart on null`, then `target BlindButton` one frame after release). The press is lost and the button looks hovered.
`MouseInteractor` switches itself off outside the editor, so a device is not affected. No Lens change was made for this.

Fresh preview refresh for every trial:

| Trial | Pressed |
|---|---|
| Cold tap, gesture tool, headless (one after about 9 s of waiting) | 0 of 7 (before-state) |
| Second tap in the same place | 2 of 2 (and 4 of 4 in a run with a stray touch open) |
| Pointer already on the button, then tap, headless | 5 of 5 |
| Real hover event, then touch, visible panel (a mouse does this) | 5 of 5 |
| Touch with no hover, visible panel | 0 of 5 |

- Six earlier cold trials were thrown out: they ended with a bare "move", which left the gesture tool believing a touch was
  open, so its next tap sent move and end without a touch start.
- A person with a mouse: the pointer hovers over the button before the click, so the first click works. It can only be lost if
  the click comes within about a frame of the pointer landing. That is from the hover trials, not from a person's mouse.

## Self-check (not LEAF)

Walks centre, left, right with the blind up; presses at the right seat; checks mid-motion; right, left, centre with the blind
down; presses again; checks centre. Compares tally, level and reason per guest, visible label text, the tally text and the
button label. 42 checks.

- Three runs: 42/42, 42/42, 42/42. A fourth after the console change below: 42/42.
- One deliberately wrong expectation: 41/42 FAIL, with the expected line; then removed.
- The press goes through InteractionKit's event dispatcher (hover, trigger start, trigger end) into the Interactable, UIKit's
  Button and the Lens's own listener. Aiming is not part of it; the trials above cover aiming.
- The reader moves through `GoodSeatMain.readerOverride`, which only the self-check sets. The camera stays where it is, so
  edge cues and gaze following are not covered.
- `Scene.scene` shows `run: false` as the input and a stored default of `run: true`. The default is not used: with the input
  false, or the component freshly added, nothing is printed.
- To run it: tick `run` on GoodSeat/SelfCheck, refresh the preview, read the log, untick it.

## Video without screen recording: works

`../prep/record-run.ts` (through `ExecuteEditorCode`) uses the visible Preview panel's `recordVideo` and `pose`.
Result: `../prep/shots/run-40s.mp4`, one uncut 42 s take: arrival (0,20,130), sit at centre, look left and right, move to the
left end, back to centre, hover and press Lower blind at 35.9 s, hold.

- 1392 by 2240 (portrait, the shape of the panel), H.264, 12 Mb/s, 63 MB, 1,222 frames: 29 per second on average.
  Most frames 18 to 45 ms; 14 of 1,222 over 100 ms; worst 407 ms. Frozen stretches only in the planned holds.
- The panel's room is "Evening Outdoor". The panel size decides the shape and size; resizing it was not tried.
- It has an audio track, silent in both files measured (-inf dB). The toolkit says this track can carry the microphone, so
  strip it before publishing. `ffmpeg` was not available in the session, so it was not stripped.
- Frames of the MP4 were not looked at, for the same reason. The panel was looked at after the take: blind down, 3 of 5 clear.
- `InjectPreviewGesture` on the recording panel cancels the recording ("Preview device changed before video recording
  completed"). The press in the take uses the panel's `sendGesture` (Hover, Touch), which is on the object but not in
  `editor.d.ts`, so it may change. `recordVideo` and `pose` are in it, on `LensPreview`.
- A separate `LensPreview` object (no panel) ran the Lens, but InteractionKit stopped it for want of a SPECS device. That
  attempt hung the script, was not disposed, and left no log lines after it.
- Uncut also means the walk shows "Blocked" and "Turned away" flickering as the camera passes guests.
- No player was opened, nothing was installed.

## Also changed

- The console could rest up to 14 degrees off centre, enough for the view to cut the button (seen in a take). If the head rests
  more than 3 degrees off for 0.8 s the console now comes back to the middle. Seen centred after the second take.

## Frame rate

Only the recording above: about 29 frames per second in a 1392 by 2240 panel on this Mac, while recording. No device number.

## Deviations from the brief

- Guests are flat busts that turn to the reader. Eyes, nose and mouth slide to show which way they face. Lips are not drawn for "no".
- Fills are dim and write depth, so a bust hides the window lines behind it.
- Tally, guest row and button are one console. It moves to the nearest seat and follows head yaw (above 14 degrees, or 3 when
  resting), up to 50. It grows up to 1.6 times when the reader is farther away. Row order is left to right from that seat.
- Seat markers lie on the table, not at the seats.
- The window counts as covered only when the 0.9 s blind animation ends.
- Steadying: 0.12 s low-pass, 0.2 s hold, 1.5 cm deadband. A new seat can show the old verdicts for about 0.2 s.

## Not tested

- LEAF scenarios (held in `../prep/leaf-held`, not compiled against this code; the rewrite may break them).
- Device, hand input, comfort, brightness in real light, text legibility on the display, device performance.
- The edge cue on the device's real field of view, and under real head jitter.
- Steadying under real head jitter.
- A person using a mouse in the preview.

## Repository notes

- `Packages/AiPreviewAgentInspect.lspkg` and `.virtual-scene.json` are left by tools, untracked. `.gitattributes` was untracked
  before this pass. None was committed.
- `../prep/record-run.ts` and `../prep/press-trials.ts` are helpers outside this repository.

## A human must decide

1. Allow or deny the LEAF Plugin prompt, then whether to restore `../prep/leaf-held` and update its tests.
2. Whether the console should follow seat and gaze, or stay fixed.
3. Whether chevrons plus the row are enough for the guests that do not fit the view.
4. Whether to keep the inspect package.
5. Whether a press made with an undocumented call is acceptable in the video, or a person should press it on camera.
