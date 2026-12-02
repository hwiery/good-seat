# Good Seat

A Lens for Snap Spectacles (SPECS) that helps someone who lipreads choose where to sit. You arrive first at a restaurant
table and look from chair to chair. Each stand-in guest's face gets an outline that shows how readable their lips are from
where your eyes are now. If the window behind the far row hides faces, one pinch on "Lower blind" shows what lowering the
blind would change.

Entry for the Snap "Learn AR with SPECS" Devpost contest. Video: https://youtu.be/cwH403V-FZk

## Reading the outlines

| Outline | Meaning |
|---|---|
| Solid thick green | Clear |
| Thin light | Harder |
| Dashed light | Cannot be read |

A short word above a face gives the reason: Backlit, Angled, Side view, Blocked or Turned away. Colour is never the only
signal. While you walk between chairs the outlines go plain and the tally says "Moving". Verdicts come back about 0.3 s
after you stop.

## Open it

1. Open `GoodSeat.esproj` in Lens Studio 5.25.1.
2. In the Preview panel, use Interactive Preview: WASD to move, Q and E for down and up, and right-drag to look. A click
   acts as a pinch.

## What's here

| Path | Contents |
|---|---|
| `devpost/design-brief.md` | The design brief the Lens was built from |
| `BUILD.md` | Build report: how each done criterion was checked, results, and what remains unchecked |
| `Assets/Scripts/Sightline.ts` | The judging geometry. It has no Lens imports, so it also runs in Node tests |
| `Assets/Scripts/GoodSeatMain.ts` | Scene, outlines, reason words, console and blind |
| `Assets/Scripts/SelfCheck.ts` | In-Lens self-check, 74 checks grouped by done criterion (off by default) |
| `Assets/Tests/` | LEAF scenarios, one per done criterion |
| `node-tests/` | Node tests of the geometry in `Sightline.ts` |

## How it was checked

LEAF and the self-check ran in the Lens Studio preview.

- **LEAF:** 5 of 5 scenarios pass, each run twice. A deliberately wrong expectation made LEAF fail as it should.
- **Self-check:** 74 of 74 checks pass.
- **Geometry:** 8 of 8 Node tests of the geometry pass. Run them with `node --test node-tests/Sightline.test.ts`
  (Node 23.6 or later; tested on Node 24).

Not yet done:

- It has not been run on Spectacles.
- It has not been tried by hard-of-hearing people.

## Limits

- Guests and the window are placed by hand. The Lens recognises, records and identifies no one.
- Guests are assumed to face the table centre.
- The judging rules simplify Erber (1974), as read from the abstract only. "Backlit means unreadable", the 9 cm head
  radius and the 100 degree "turned away" limit are our own values.

## How it was made

Built with Claude Code and CLAD (Lens Studio's agent toolkit). Nearly all code and text, including this README, was
written by AI tools at the entrant's request. The project uses no generated 3D models, images or sounds.
