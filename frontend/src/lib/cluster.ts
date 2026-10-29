export type Pt = { id: string; x: number; y: number }
export type Cluster = { ids: string[]; x: number; y: number }

/**
 * Greedy grid-free clustering in screen space: points closer than `radius`
 * pixels to an existing cluster centre join it. Cheap and good enough for
 * a few hundred markers per screen.
 */
export function cluster(points: Pt[], radius: number): Cluster[] {
  const out: Cluster[] = []
  for (const p of points) {
    const near = out.find((c) => Math.hypot(c.x - p.x, c.y - p.y) < radius)
    if (near) {
      near.x = (near.x * near.ids.length + p.x) / (near.ids.length + 1)
      near.y = (near.y * near.ids.length + p.y) / (near.ids.length + 1)
      near.ids.push(p.id)
    } else out.push({ ids: [p.id], x: p.x, y: p.y })
  }
  return out
}
