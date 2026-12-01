# Good Seat: prototype status

**Status: compiles, is attached to the scene, and runs in the Lens Studio 5.25.1 preview. Not run on a device. LEAF not run.**

The guests, table and window are hand-placed stand-ins. Head pose and the blind button are the only inputs.

## What exists

| File | Role |
|---|---|
| `Assets/Scripts/Sightline.ts` | Judging. Not edited this session. |
| `Assets/Scripts/Ribbon.ts` | Solid, dashed and filled meshes |
| `Assets/Scripts/GoodSeatMain.ts` | Scene, steadying, blind, console. Attached to scene object `GoodSeat`. |
| `Assets/Materials/LineMat.mat` | Unlit material, cloned per colour at runtime |

## Verdicts, as run (preview, real camera moves, final code)

Read from the Lens's `[GoodSeat]` log lines. Clear/harder/no:

| Seat | Blind up: expected / got | Blind down: expected / got |
|---|---|---|
| Centre (0,0,0) | 1/2/2 / **1/2/2** | 3/2/0 / **3/2/0** |
| Left (-128,0,-72) | 2/2/1 / **2/2/1** | 2/3/0 / **2/3/0** |
| Right (128,0,-72) | 2/2/1 / **2/2/1** | 2/3/0 / **2/3/0** |
| Step back (0,20,90), no expected value | 1/0/4 | not run in preview |

- The UIKit button was pressed at all three seats with `InjectPreviewGesture` taps (IK's MouseInteractor), and its
  label changed each time. Not every seat/blind pair was reached by a press at that seat: left blind-down was read
  after pressing at centre, for example.
- `node --test ../prep/core/Sightline.test.ts`: 7 passed; `Sightline.ts` is byte-identical to `../prep/core` (`cmp`).
- The first synthetic touch after a preview refresh only hovered, in three of three tries (one touch sequence, two taps);
  in the two tries where a tap followed straight away at the same pose, it pressed.
  This was not investigated. A cold pointer is a guess.
- `PreviewInteractTool` (simulated hands) was **not used**: its helper depends on Leaf, which carries the
  plugin permission prompt. So no hand pinch or poke has been tested.
- Startup logs showed no script errors, only renderer and batcher warnings.

## Visual checks, as run (indoor "Sunlit Room" preview)

Screenshots: `../prep/shots/1..5-*.png`. They were judged from inline captures, because the saved PNGs could not be
opened back in the session. The preview showed roughly 34 by 38 degrees, slightly more than the 32 by 37 asked for.

| View | Result |
|---|---|
| Centre, ahead | B whole, with label; window reads as a window; guest row and tally visible. A and C show only a shoulder. |
| Centre, looking down | Console, tally and button whole; B's head top is close to the upper edge. |
| Step back | B whole down to the console; A and C are cut at the outer edge; D and E and the table sides are out of view. |
| Left end, towards guests | B and C whole, guest row and tally whole, button below the view. A and E out of view. |
| Centre, blind down | Pane replaced by slats; A, B and C turn green. Mid-motion frames were not looked at. |

"Nothing needed is cut off" is **not fully met by the guests themselves**: at centre A and C sit 22.6 degrees off axis, and
from the step-back point the table needs about 77 degrees. The guest row is the substitute.
The console hides the lower chest of guests behind it. The "Centre" seat label was moved after it touched E's outline.

## Deviations from the brief

- Guests are flat busts that turn to the reader. Eyes, nose and mouth slide to show which way they face. Lips are not drawn for "no".
- Fills are dim and write depth, so a bust hides the window lines behind it.
- Tally, guest row and button are one console. It moves to the nearest seat, and follows head yaw once it is more than
  14 degrees off, up to 50. It grows up to 1.6 times when the reader is farther away. Row order is left to right from that seat.
- Seat markers lie on the table, not at the seats.
- The window counts as covered only when the 0.9 s blind animation ends.
- Steadying: 0.12 s low-pass, 0.2 s hold, 1.5 cm deadband. A new seat can show the old verdicts for about 0.2 s.

## Not tested

- LEAF scenarios (held in `../prep/leaf-held`, not compiled against this code; the rewrite may break them).
- Device, hand input, comfort, brightness in real light, text legibility on the display, performance.
- Steadying under real head jitter, and the console following a continuously turning head (only jumps were tried).

## Repository notes

- The preview tools installed `Packages/AiPreviewAgentInspect.lspkg` (a plain package; no plugin prompt seen in the log I read).
  Its scene object was deleted before saving, and the package is left untracked. A later query will add it again.
- `.virtual-scene.json` is a tool dump, untracked. `.gitignore`, `.gitattributes` and the deleted `.agents/skills/plan-lens` files
  were already changed when this session began and were left alone.

## A human must decide

1. Allow or deny the LEAF Plugin prompt, then whether to restore `../prep/leaf-held` and update its tests.
2. Whether the console should follow seat and gaze, or stay fixed.
3. Whether guests that do not fit the view need more than the row.
4. Whether to keep the inspect package, and whether the pre-existing uncommitted changes are wanted.
