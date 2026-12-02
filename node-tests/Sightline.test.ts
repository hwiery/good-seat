import { test } from "node:test";
import assert from "node:assert/strict";
import { judge, judgeAll, tally, viewAngle, isBlocked, isBacklit, type Room, type P3 } from "../Assets/Scripts/Sightline.ts";
const Y = 120, h = (x: number, z: number): P3 => ({ x, y: Y, z });
const room = (blindDown = false): Room => ({
  guests: [["A",-60,-72],["B",0,-72],["C",60,-72],["D",-60,72],["E",60,72]].map(([id,x,z]) => ({ id: id as string, head: h(x as number, z as number) })),
  tableCentre: h(0, 0), window: { x0: -130, x1: 70, y0: 90, y1: 210, wallZ: -200 }, blindDown });
const g = (x: number, z: number, id = "t") => ({ id, head: h(x, z) });
test("angle is 0 facing, 90 in profile, 180 from behind", () => {
  for (const [r, a] of [[h(0,100),0],[h(72,-72),90],[h(0,-150),180]] as [P3, number][])
    assert.ok(Math.abs(viewAngle(g(0,-72), r, h(0,0)) - a) < 1e-6);
});
test("45 degrees still clear, 90 is harder not unreadable, behind is no", () => {
  const r: Room = { ...room(true), guests: [g(0,-72)] };
  assert.equal(judge(r.guests[0], h(100, 28), r).level, "clear");
  assert.equal(judge(r.guests[0], h(100,-72), r).level, "harder");
  assert.equal(judge(r.guests[0], h(0,-150), r).reason, "turned");
});
test("a head on the sight line blocks; beside it or behind does not", () => {
  const f = g(0,-72,"f");
  assert.ok(isBlocked(f, h(0,100), [f, g(0,0,"o")]));
  assert.ok(!isBlocked(f, h(0,100), [f, g(20,0,"o")]));
  assert.ok(!isBlocked(f, h(0,100), [f, g(0,-150,"o")]));
});
test("leaning sideways clears a blocked face", () => {
  const f = g(0,-72,"f"), o = g(0,20,"o");
  assert.ok(isBlocked(f, h(0,100), [f,o])); assert.ok(!isBlocked(f, h(45,100), [f,o]));
});
test("window backlights only faces between it and the reader, at its height", () => {
  const w = room().window;
  assert.ok(isBacklit(g(0,-72), h(0,72), w)); assert.ok(!isBacklit(g(0,72), h(0,-100), w));
  assert.ok(!isBacklit(g(0,-72), h(0,72), { ...w, y0: 10, y1: 60 }));
});
test("blind never makes any position worse", () => {
  const rank = { no: 0, harder: 1, clear: 2 };
  for (let x = -180; x <= 180; x += 15) for (let z = -180; z <= 180; z += 15) {
    const a = judgeAll(h(x,z), room(false)), b = judgeAll(h(x,z), room(true));
    a.forEach((v, i) => assert.ok(rank[b[i].level] >= rank[v.level]));
  }
});
test("demo numbers", () => {
  const show = (n: string, p: P3) => [false,true].forEach(b => console.log(n, b ? "blind" : "open ", JSON.stringify(tally(judgeAll(p, room(b)))), judgeAll(p, room(b)).map(v => `${v.id}:${v.level}${v.reason?"/"+v.reason:""}@${Math.round(v.angle)}`).join(" ")));
  show("centre", h(0,72)); show("left  ", h(-128,0)); show("right ", h(128,0));
  assert.deepEqual(tally(judgeAll(h(0,72), room(false))), { clear: 1, harder: 2, no: 2 });
  assert.deepEqual(tally(judgeAll(h(0,72), room(true))), { clear: 3, harder: 2, no: 0 });
});
test("shipped layout numbers", () => {
  const H = (x: number, z: number): P3 => ({ x, y: 0, z });
  const lens = (blindDown: boolean): Room => ({
    guests: ([["A",-37,-170],["B",0,-170],["C",37,-170],["D",-48,0],["E",48,0]] as [string, number, number][]).map(([id,x,z]) => ({ id, head: H(x,z) })),
    tableCentre: H(0,-72), window: { x0: -104, x1: 44, y0: -30, y1: 90, wallZ: -272 }, blindDown });
  const want: [P3, number[], number[]][] = [
    [H(0,0), [1,2,2], [3,2,0]], [H(-106,-72), [2,2,1], [2,3,0]], [H(106,-72), [2,2,1], [2,3,0]],
    [{ x: 0, y: 20, z: 130 }, [1,0,4], [3,0,2]] ];
  for (const [p, up, down] of want) [up, down].forEach((w, i) => {
    const t = tally(judgeAll(p, lens(i === 1)));
    assert.deepEqual([t.clear, t.harder, t.no], w);
  });
});
