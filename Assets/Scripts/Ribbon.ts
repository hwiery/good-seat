// Flat line work for an additive display: polylines as thin ribbons, solid or dashed.
// Local units are cm. `normal` is the direction the ribbon's flat side faces.

type Quad = [vec3, vec3, vec3, vec3]

function quadMesh(quads: Quad[]): RenderMesh {
  const b = new MeshBuilder([{name: "position", components: 3}])
  b.topology = MeshTopology.Triangles
  b.indexType = MeshIndexType.UInt16
  let base = 0
  for (const q of quads) {
    const data: number[] = []
    for (const p of q) data.push(p.x, p.y, p.z)
    b.appendVerticesInterleaved(data)
    b.appendIndices([base, base + 1, base + 2, base, base + 2, base + 3])
    base += 4
  }
  const mesh = b.getMesh()
  b.updateMesh()
  return mesh
}

/** Cut a polyline into dash segments; each result is a short polyline. */
function dashes(points: vec3[], on: number, off: number): vec3[][] {
  const out: vec3[][] = []
  let cur: vec3[] = [points[0]]
  let drawing = true
  let left = on
  for (let i = 0; i + 1 < points.length; i++) {
    let a = points[i]
    const c = points[i + 1]
    let len = a.distance(c)
    while (len > left) {
      const p = vec3.lerp(a, c, left / len)
      if (drawing) {
        cur.push(p)
        out.push(cur)
      }
      drawing = !drawing
      cur = [p]
      len -= left
      a = p
      left = drawing ? on : off
    }
    left -= len
    if (drawing) cur.push(c)
  }
  if (drawing && cur.length > 1) out.push(cur)
  return out
}

function ribbonQuads(points: vec3[], width: number, normal: vec3): Quad[] {
  const quads: Quad[] = []
  const half = width / 2
  for (let i = 0; i + 1 < points.length; i++) {
    const dir = points[i + 1].sub(points[i]).normalize()
    const side = normal.cross(dir).normalize().uniformScale(half)
    // Overrun each segment slightly so corners close without miter maths.
    const ext = dir.uniformScale(half * 0.6)
    const a = points[i].sub(ext)
    const c = points[i + 1].add(ext)
    quads.push([a.sub(side), c.sub(side), c.add(side), a.add(side)])
  }
  return quads
}

export function solidMesh(lines: vec3[][], width: number, normal: vec3): RenderMesh {
  let quads: Quad[] = []
  for (const l of lines) quads = quads.concat(ribbonQuads(l, width, normal))
  return quadMesh(quads)
}

export function dashedMesh(lines: vec3[][], width: number, normal: vec3, on: number, off: number): RenderMesh {
  let pieces: vec3[][] = []
  for (const l of lines) pieces = pieces.concat(dashes(l, on, off))
  return solidMesh(pieces, width, normal)
}

/** Filled convex outline (fan), used for the small filled marks. */
export function fillMesh(outline: vec3[]): RenderMesh {
  const quads: Quad[] = []
  for (let i = 1; i + 1 < outline.length; i++) quads.push([outline[0], outline[i], outline[i + 1], outline[i + 1]])
  return quadMesh(quads)
}

/** Filled bust: a strip through left/right pairs plus a convex head. */
export function rowsMesh(rows: [vec3, vec3][], head: vec3[]): RenderMesh {
  const quads: Quad[] = []
  for (let i = 0; i + 1 < rows.length; i++) quads.push([rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]])
  for (let i = 1; i + 1 < head.length; i++) quads.push([head[0], head[i], head[i + 1], head[i + 1]])
  return quadMesh(quads)
}

export function arc(cx: number, cy: number, rx: number, ry: number, fromDeg: number, toDeg: number, n: number,
    map: (a: number, b: number) => vec3): vec3[] {
  const pts: vec3[] = []
  for (let i = 0; i <= n; i++) {
    const t = (fromDeg + (toDeg - fromDeg) * i / n) * Math.PI / 180
    pts.push(map(cx + rx * Math.cos(t), cy + ry * Math.sin(t)))
  }
  return pts
}
