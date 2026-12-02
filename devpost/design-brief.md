---
status: approved
---

# Design brief: Good Seat

<!-- Provenance: the entrant did not take the plan-lens interview. On 2026-12-02 they asked Claude Code to write this brief
itself ("you just do it yourself ... you can make the plan yourself"), and that request is taken as approval. Claude wrote it
after building a preview prototype (branch `prototype`, PROTOTYPE.md), so it describes decisions tested there. Values marked
(default) are Claude's choices with no stronger reason than the design rules. Nothing here states the entrant's own reasons
or experience. -->

## The one spatial moment
A hard-of-hearing diner arrives first at a restaurant table and, before anyone sits, moves their head from chair to chair. Each
stand-in guest's face is outlined by how readable its lips are from where the diner's eyes are now. From the centre chair two
faces are lost against the window; the diner pinches "Lower blind" and three of five become clear. The best seat was not
another chair. It was a favour to ask the staff.

## Why it belongs on glasses
- Uses: shares your view, draws in the world.
- Why it's better than the phone or laptop version: the answer depends on where the diner's eyes are. A phone would have to be
  held where the head will be, and then the diner looks down at it instead of at the table. On glasses the verdict sits on each
  face, from exactly that eye position, and updates as the diner leans or moves.

## Product or overlay
- Type: overlay. It responds to a real table, real seats and a real window.
- What the real version would sense: the table, where each guest will sit and which way they face, and bright windows.
- Stand-in for the preview: a virtual table with five hand-placed guest busts (head and shoulders), all facing the table
  centre, and a virtual window on the far wall. Nobody is recognised, recorded, identified or followed; the guests are
  placeholders for chairs.

## Where things live
- Where the user is looking during the main task: across the table at the far row of faces, a little below eye level, then
  down at the console to act.
- Table: 150 x 84 cm, top 35 cm below seated eye level, its near edge in front of the centre chair.
- Guests: heads at seated eye level. Far row A, B, C at 37 cm spacing about 170 cm away; D and E beside the reader's chair, 48 cm
  to each side.
- Window: on the wall behind the far row, 272 cm away, 148 x 120 cm. The blind lowers over it in 0.9 s (default).
- Reason word ("Backlit", "Angled", "Side view", "Blocked", "Turned away"): just above each face that is not clear, on a small
  dark plate, readable from 150 cm. Kept whole inside the view when the head is partly out of view.
- Console: about 56 cm from the eyes and 18 degrees below them (default), at the nearest chair, turning lazily with the head.
  Holds a row of five small guest icons in their line styles, the tally ("1 of 5 clear") and the button.
- Three seat markers on the table: left, centre, right (default).

## Hands and input
- Head position: the only continuous input. No hands needed to judge a seat.
- Pinch the console's one big button: "Lower blind" / "Raise blind" (UI Kit button, SIK).
- Targets are big and highlight when aimed at.
- Voice: none.

## When things show
- Guest outlines: always, by level: solid thick green = clear; thin light = harder; dashed light = cannot be read. Colour is
  never the only signal.
- Reason word: shows while that face is not clear, hides when it becomes clear.
- While the head is travelling (walking between chairs), no verdict is current, so none is shown: outlines go dim and plain,
  words and arrows hide, and the tally says "Moving". Verdicts return within about 0.3 s of stopping. Small leans while seated
  are judged as usual.
- Verdicts are steadied (0.12 s smoothing, 0.2 s hold, default) so they do not flicker at a threshold.
- If something needs attention out of view: a small chevron at the side of the view, at most one per side, pointing to the
  nearest out-of-view guest who is not clear, drawn in that guest's line style. Gone when that guest is in view.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. Sitting in the centre chair with the window open shows 1 clear, 2 harder, 2 cannot be read, and the two backlit faces carry
   the word "Backlit".
2. Pinching "Lower blind" lowers the blind visibly, and once it is down the centre chair shows 3 clear, 2 harder, 0 cannot be
   read; the button then says "Raise blind" and raising it restores criterion 1.
3. Moving to the left or right end chair shows 2 / 2 / 1 with the window open and 2 / 3 / 0 with the blind down.
4. Walking between chairs shows "Moving" and no reason words; within about 0.3 s of stopping the verdicts and words return.
5. From each chair, looking across the table, the three far faces and their words are inside the view; a guest out of view who
   is not clear is pointed to by a chevron.

## Out of scope
- Recognising real people, faces, tables or windows; any camera use.
- Lighting other than one window; noise; people turning to talk to each other.
- Saving tables between sessions; more than one diner sharing the Lens.
- Choosing chairs for other guests.

## Risks and open questions
- The judging rules simplify Erber (1974), read only as an abstract: best at 0-45 degrees, 14-22 % lower at 90; -41 % when the
  face dims against a bright background. "Backlit = cannot be read", the 9 cm head radius and the 100 degree "turned away"
  limit are our values.
- Guests are assumed to face the table centre; real people turn.
- Not tried with hard-of-hearing people. Whether the outline styles and words are the right signal is unknown.
- Feel unproven: real head jitter against the "Moving" speeds, the console following the head, reading text on the display,
  brightness in a real restaurant.
- LEAF needs a plugin permission only the entrant can grant. (Update, 2 Dec 2026: the entrant granted it ("trust on load"),
  and all five LEAF scenarios now pass in the preview; see BUILD.md.)

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
