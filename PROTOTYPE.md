# Good Seat: prototype status

**Status: blocked. Code is written, but the Lens has not been compiled, attached to the scene, run or looked at.**

## What is blocking it

Installing LEAF made Lens Studio open a permission prompt. Its log says:

    20:32:36.942 [GuiPermission] Editor JS plugin permission prompt module: LEAF Plugin
    20:32:36.943 [GuiPermission] Editor JS plugin permission prompt shown

The plugin's manifest asks for `filesystem`, `asset_library` and `push_to_device`.

From then on, a probe that creates a scene object failed every time with:

    Invalid transition from Immutable to Mutable. You cannot change model in Observers.

That the open prompt is the cause is an inference from the timing. I could not see the screen.
Three calls also timed out: the LEAF install, material creation and a TypeScript recompile.

The prompt was left for a person to answer. I did not click it and did not restart Lens Studio.
Neither the prompt nor any message asked for a Snap login. The editor reports `isAuthorized: false`.

## What exists

| File | State |
|---|---|
| `Assets/Scripts/Sightline.ts` | Byte-identical to `../prep/core/Sightline.ts` (checked with `cmp`). No changes were made. |
| `Assets/Scripts/Ribbon.ts` | Solid, dashed and filled line meshes. Not compiled. |
| `Assets/Scripts/GoodSeatMain.ts` | Scene, judging, smoothing, blind, button, tally, seats. Not compiled. |
| `Assets/Tests/*` | LEAF helper, three scenarios and `LeafIndex`. Not compiled, not run. |

On disk but not committed: `Packages/Leaf.lspkg` (4.0.0), `Packages/Bitmoji 3D.lsc` (its dependency),
`Plugins/`, and `Assets/Materials/unlit.graphShader` (left over from the unfinished material).
Not done: `Assets/Materials/LineMat.mat`, the `GoodSeat` and `LeafIndex` scene objects, saving the project.

## Test results, as run

| Check | Result |
|---|---|
| `node --test ../prep/core/Sightline.test.ts` | 7 passed |
| Node check of `Assets/Scripts/Sightline.ts` at the prototype's coordinates | 4 passed (3 seats asserted, step back only printed) |
| LEAF `centre-blind`, `end-seats`, `reason-label` | **Not run** |
| Runtime queries with the preview camera moved | **Not run** |
| Preview screenshots of the Lens (4 viewpoints) | **Not taken** |

Node output, clear/harder/no:

| Reader | Window open | Blind down |
|---|---|---|
| Centre (0,0,0) | 1/2/2 | 3/2/0 |
| Left (-128,0,-72) | 2/2/1 | 2/3/0 |
| Right (128,0,-72) | 2/2/1 | 2/3/0 |
| Step back (0,20,90), no expected value given | 1/0/4 | 3/0/2 |

These check the geometry only, not smoothing, drawing, the button or the Lens.

## Design choices in the unrun code

- Steadying: position low-pass 0.12 s; a new level must hold 0.2 s and the reader must move 1.5 cm past the last change.
- The window counts as covered only when the 0.7 s blind animation finishes.
- A guest shows a front or a profile outline, depending on the viewing angle, so a flat outline is never seen edge-on.
  This is an addition to the brief.
- Seat markers lie on the table by each seat, with short names, rather than at the seats themselves.
- LEAF scenarios turn off DeviceTracking and move the real camera. There is no test hook in the Lens.
- The preview camera's default pose has been reset once. The headless preview uses the indoor "Sunlit Room".

## Known risks to check first

- The button is at (0,-22,-47), about 52 cm away and 25 degrees down. It may be outside the view until the reader looks down.
- The button stays at the centre seat and is out of reach from the end seats.
- D and E are beside the reader at 90 degrees, so they are out of view when looking straight ahead.
- The `Backlit` label and dashes cross the window frame in view.

## A human must decide

1. Allow or deny the LEAF Plugin prompt in Lens Studio. Either answer should free the editor.
   If denied, the MCP LEAF tools will not work, and the checks fall back to camera moves and runtime queries.
2. Whether to keep LEAF and Bitmoji 3D in the project (about 0.9 MB including `Plugins/`).
3. Whether the blind button should follow the reader.
