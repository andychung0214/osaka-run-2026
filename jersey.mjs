import { trunkWeight } from "./body-shape.mjs";
import { Vector3 } from "three";
const v = () => new Vector3();
// Cluster the garment mesh and weld material boundaries to the same particles.
export function pattern(positions, data, normals) {
  const groups = new Map(),
    ids = new Map(),
    nodes = [],
    edges = [],
    seen = new Set();
  const keys = data.zone.map((_, i) =>
    positions.slice(3 * i, 3 * i + 3).join(","),
  );
  data.zone.forEach((z, i) => {
    if ((z !== 1 && z !== 2) || ids.has(keys[i])) return;
    const p = v().fromArray(positions, 3 * i);
    const key = [z, ...p.toArray().map((x) => Math.round(x / 0.035))].join(",");
    if (!groups.has(key)) {
      groups.set(key, nodes.length);
      nodes.push({
        rest: v(),
        normal: v(),
        weights: new Map(),
        indices: [],
        count: 0,
        zone: z,
      });
    }
    const id = groups.get(key),
      n = nodes[id];
    ids.set(keys[i], id);
    n.rest.add(p);
    n.normal.add(v().fromArray(normals, 3 * i));
    n.count++;
    for (let j = i * 4; j < i * 4 + 4; j++) {
      const b = data.joints[j],
        w = data.weights[j];
      if (w) n.weights.set(b, (n.weights.get(b) || 0) + w);
    }
  });
  keys.forEach((k, i) => {
    if (ids.has(k)) nodes[ids.get(k)].indices.push(i * 3);
  });
  for (const n of nodes) {
    n.rest.divideScalar(n.count);
    n.normal.normalize();
    const total = [...n.weights.values()].reduce((a, b) => a + b);
    n.bind = [...n.weights].map(([b, w]) => [
      b,
      w / total,
      n.rest.clone().sub(v().fromArray(data.rest[b])),
    ]);
  }
  for (let i = 0; i < data.indices.length; i++) {
    const a = ids.get(keys[data.indices[i]]),
      b = ids.get(keys[data.indices[i % 3 === 2 ? i - 2 : i + 1]]);
    if (a == null || b == null || a === b) continue;
    const k = Math.min(a, b) * nodes.length + Math.max(a, b);
    if (!seen.has(k)) {
      seen.add(k);
      edges.push([a, b]);
    }
  }
  // Opposite corners of adjacent triangles resist folding. Exclude colour
  // boundaries between the jersey and shorts, and collapsed cluster triangles.
  const opposite = new Map(),
    bends = [],
    faces = [],
    unique = new Set();
  for (let i = 0; i < data.indices.length; i += 3) {
    const triangle = data.indices.slice(i, i + 3).map((v) => ids.get(keys[v]));
    if (triangle.includes(undefined) || new Set(triangle).size !== 3) continue;
    const key = triangle
      .slice()
      .sort((a, b) => a - b)
      .join(",");
    if (
      !unique.has(key) &&
      triangle.every((i) => nodes[i].zone === nodes[triangle[0]].zone)
    ) {
      unique.add(key);
      faces.push(triangle);
    }
    for (let j = 0; j < 3; j++) {
      const a = triangle[j],
        b = triangle[(j + 1) % 3],
        c = triangle[(j + 2) % 3];
      const edge = Math.min(a, b) * nodes.length + Math.max(a, b);
      const other = opposite.get(edge);
      if (other === undefined) {
        opposite.set(edge, c);
        continue;
      }
      if (
        other === c ||
        [a, b, other].some((k) => nodes[k].zone !== nodes[c].zone)
      )
        continue;
      const pair = Math.min(other, c) * nodes.length + Math.max(other, c);
      if (seen.has(pair)) continue;
      seen.add(pair);
      bends.push([other, c]);
    }
  }
  return { nodes, edges, bends, faces };
}
export function jersey({ nodes, edges, bends, faces }) {
  const particles = nodes.map((node) => ({
    node,
    morph: v(),
    x: v(),
    old: v(),
    lining: v(),
    previous: v(),
    target: v(),
    normal: v(),
    delta: v(),
  }));
  const panels = faces.map((tri) => tri.map((i) => particles[i]));
  const ab = v(),
    ac = v(),
    plane = v(),
    gb = v(),
    gc = v(),
    ga = v();
  function preserveArea() {
    for (const [a, b, c] of panels) {
      ab.subVectors(b.target, a.target);
      ac.subVectors(c.target, a.target);
      plane.crossVectors(ab, ac);
      const area = plane.length();
      if (area < 0.00008) continue;
      plane.multiplyScalar(1 / area);
      ab.subVectors(b.x, a.x);
      ac.subVectors(c.x, a.x);
      gb.crossVectors(ac, plane);
      gc.crossVectors(plane, ab);
      ga.addVectors(gb, gc).negate();
      const signed = ab.dot(gb);
      const step = Math.max(
        -0.3,
        Math.min(
          0.3,
          (area - signed) /
            (ga.lengthSq() + gb.lengthSq() + gc.lengthSq() + 1e-9),
        ),
      );
      const stiffness = signed < 0 ? 0.92 : a.node.zone === 1 ? 0.24 : 0.35;
      a.x.addScaledVector(ga, step * stiffness);
      b.x.addScaledVector(gb, step * stiffness);
      c.x.addScaledVector(gc, step * stiffness);
    }
  }
  const links = [...edges, ...bends].map(([a, b], index) => ({
    stiffness:
      index < edges.length ? 0.36 : nodes[a].zone === 1 ? 0.054 : 0.082,
    a: particles[a],
    b: particles[b],
    length: 0,
  }));
  const capsules = [3, 4, 9, 10, 6, 12].map((id, i) => ({
    id,
    axis: v(),
    r: i >= 4 ? 0.078 : i % 2 ? 0.043 : 0.054,
  }));
  const d = v(),
    grid = new Int32Array(4096),
    next = new Int32Array(nodes.length);
  const hash = (i, j, k) =>
    ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) & 4095;
  let lastContacts = new Map();
  let last, previousStep, snapshot, sample;
  function step(t, bones, out, base, neighbors = []) {
    if (t === last) return false;
    const start = last,
      span = t - start;
    if (!snapshot) {
      const capture = (b) => ({
        position: b.position.clone(),
        quaternion: b.quaternion.clone(),
      });
      snapshot = bones.map(capture);
      sample = bones.map(capture);
    }
    // Bound catch-up cost for dense fields. Interpolate the skeleton in pose
    // space so a long frame doesn't apply a single impulse to both layers.
    const steps =
      span > 0 && span < 0.24 ? Math.min(3, Math.ceil(span * 30 - 1e-6)) : 1;
    for (let j = 1; j < steps; j++) {
      const f = j / steps;
      sample.forEach((b, i) => {
        b.position.lerpVectors(snapshot[i].position, bones[i].position, f);
        b.quaternion.slerpQuaternions(
          snapshot[i].quaternion,
          bones[i].quaternion,
          f,
        );
      });
      // Preserve the identity of the limb when the neighbor list reorders.
      const between = neighbors.map((c) => {
        const prev = lastContacts.get(c.key);
        if (!prev) return c;
        const axis = v().lerpVectors(prev.axis, c.axis, f);
        return {
          ...c,
          start: v().lerpVectors(prev.start, c.start, f),
          axis,
          len: Math.max(axis.lengthSq(), 1e-9),
        };
      });
      integrate(start + span * f, sample, null, null, between);
    }
    snapshot.forEach((b, i) => {
      b.position.copy(bones[i].position);
      b.quaternion.copy(bones[i].quaternion);
    });
    lastContacts.clear();
    for (const c of neighbors)
      if (c.key !== undefined) lastContacts.set(c.key, c);
    return integrate(t, bones, out, base, neighbors);
  }
  function integrate(t, bones, out, base, neighbors) {
    const dt = t - last,
      reset = !(dt > 0 && dt < 0.24);
    last = t;
    const h = reset ? 1 / 60 : Math.min(dt, 0.033);
    const ratio = reset ? 1 : Math.min(1.6, h / previousStep);
    previousStep = h;
    const drag = Math.exp(-14 * h),
      baseDrag = Math.exp(-26 * h);
    for (const c of capsules) {
      c.start = bones[c.id].position;
      c.axis.subVectors(bones[c.id + 1].position, c.start);
      c.len = Math.max(c.axis.lengthSq(), 1e-9);
    }
    grid.fill(-1);
    let index = 0;
    for (const p of particles) {
      const { node, x, old, target, normal } = p;
      target.setScalar(0);
      normal.setScalar(0);
      for (const [id, w, local] of node.bind) {
        const b = bones[id];
        target.addScaledVector(
          d
            .copy(local)
            .add(p.morph)
            .applyQuaternion(b.quaternion)
            .add(b.position),
          w,
        );
        normal.addScaledVector(
          d.copy(node.normal).applyQuaternion(b.quaternion),
          w,
        );
      }
      normal.normalize();
      // Compression layer in skin-relative coordinates. The loose layer uses posed coordinates.
      const { lining, previous } = p;
      if (reset) {
        lining.copy(normal).multiplyScalar(0.003);
        previous.copy(lining);
      } else {
        d.subVectors(lining, previous).multiplyScalar(baseDrag * ratio);
        previous.copy(lining);
        lining.add(d).multiplyScalar(Math.exp(-14 * h));
        lining.y -= 1.6 * h * h;
        lining.addScaledVector(normal, 0.003 * (1 - Math.exp(-14 * h)));
      }
      if (reset) {
        x.copy(target).addScaledVector(normal, 0.005);
        old.copy(x);
      } else {
        d.subVectors(x, old)
          .multiplyScalar(drag * ratio)
          .clampLength(0, 0.055);
        old.copy(x);
        x.add(d);
        x.lerp(target, 1 - Math.exp(-19 * h));
        x.y -= 9.81 * h * h;
        x.addScaledVector(
          normal,
          h *
            h *
            (14 + 8 * Math.sin(12 * t + 17 * node.rest.x + 23 * node.rest.y)),
        );
      }
      // Sweep overlapping cells for contacts between nonadjacent folds.
      const gx = Math.floor(x.x * 50),
        gy = Math.floor(x.y * 50),
        gz = Math.floor(x.z * 50);
      for (let i = gx - 1; i <= gx + 1; i++)
        for (let j = gy - 1; j <= gy + 1; j++)
          for (let k = gz - 1; k <= gz + 1; k++) {
            for (
              let other = grid[hash(i, j, k)];
              other !== -1;
              other = next[other]
            ) {
              const first = particles[other],
                l2 = x.distanceToSquared(first.x);
              if (
                l2 >= 0.019 ** 2 ||
                first.node.rest.distanceToSquared(node.rest) <= 0.0025
              )
                continue;
              if (l2 === 0)
                d.subVectors(node.rest, first.node.rest).setLength(0.0095);
              else
                d.subVectors(x, first.x).multiplyScalar(
                  0.5 * (0.019 / Math.sqrt(l2) - 1),
                );
              x.add(d);
              first.x.sub(d);
            }
          }
      const key = hash(gx, gy, gz);
      next[index] = grid[key];
      grid[key] = index++;
    }
    for (const e of links) e.length = e.a.target.distanceTo(e.b.target);
    const passes = neighbors.length ? 5 : 3;
    for (let pass = 0; pass < passes; pass++) {
      for (const { a, b, length, stiffness } of links) {
        // Limit relative strain of the underlayer along each connected edge.
        d.subVectors(a.lining, b.lining).multiplyScalar(stiffness * 0.5);
        a.lining.sub(d);
        b.lining.add(d);
        d.subVectors(a.x, b.x);
        const l = d.length();
        if (l > 1e-7) {
          d.multiplyScalar((stiffness * (l - length)) / l);
          a.x.sub(d);
          b.x.add(d);
        }
      }
      if (pass === 0 || pass === passes - 1) preserveArea();
      for (const {
        x,
        target,
        normal,
        node,
        delta,
        lining,
        previous,
        old,
      } of particles) {
        for (const c of capsules) {
          if (node.weights.has(c.id)) continue;
          d.subVectors(x, c.start);
          d.addScaledVector(
            c.axis,
            -Math.min(1, Math.max(0, d.dot(c.axis) / c.len)),
          );
          const l = d.lengthSq();
          if (l <= 1e-9) x.addScaledVector(normal, c.r);
          else if (l < c.r * c.r) x.addScaledVector(d, c.r / Math.sqrt(l) - 1);
        }
        for (const c of neighbors) {
          d.subVectors(x, c.start);
          d.addScaledVector(
            c.axis,
            -Math.min(1, Math.max(0, d.dot(c.axis) / c.len)),
          );
          const l = d.lengthSq();
          if (l <= 1e-9) x.addScaledVector(normal, c.radius);
          else if (l < c.radius * c.radius)
            x.addScaledVector(d, c.radius / Math.sqrt(l) - 1);
        }
        const inner = lining.dot(normal);
        lining.addScaledVector(normal, -inner).clampLength(0, 0.003);
        lining.addScaledVector(
          normal,
          Math.min(0.005, Math.max(0.0015, inner)),
        );
        delta.subVectors(x, target);
        const depth = delta.dot(normal);
        delta.addScaledVector(normal, -depth).clampLength(0, 0.013);
        const separation = node.zone === 2 ? 0.0045 : 0.005;
        const contact = lining.dot(normal) + separation;
        if (depth < contact) {
          // Friction transfers tangential motion at the interface.
          d.subVectors(old, target).add(lining).sub(previous);
          d.addScaledVector(normal, -d.dot(normal)).clampLength(0, 0.013);
          delta.lerp(
            d,
            Math.min(0.54, 0.2 + Math.max(0, contact - depth) * 34),
          );
          const pressure = Math.min(0.001, (contact - depth) * 0.18);
          lining.addScaledVector(
            normal,
            -Math.min(pressure, lining.dot(normal) - 0.0015),
          );
        }
        delta.addScaledVector(
          normal,
          Math.max(contact, Math.min(0.018, depth)),
        );
        // Limit relative slip at seams. Preserve signed clearance even on fast swings.
        const height = delta.dot(normal);
        d.subVectors(delta, lining);
        d.addScaledVector(normal, -d.dot(normal)).clampLength(
          0,
          node.zone === 2 ? 0.006 : 0.009,
        );
        delta
          .copy(lining)
          .add(d)
          .addScaledVector(normal, height - lining.dot(normal));
        x.copy(target).add(delta);
        if (pass === passes - 1 && depth < contact && !reset) {
          // Remove velocity into the lining to prevent rebound on release.
          const vn = d.subVectors(x, old).dot(normal);
          if (vn < 0) old.addScaledVector(normal, vn);
        }
      }
    }
    if (!out) return true;
    for (const { node, delta, lining } of particles)
      for (const i of node.indices) {
        delta.toArray(out, i);
        if (base) lining.toArray(base, i);
      }
    return true;
  }
  return {
    step,
    setShape(amount) {
      // Match the rest-space vertex shader before blending bone transforms.
      for (const {
        node: { rest },
        morph,
      } of particles) {
        const w = amount * trunkWeight(rest);
        morph.set(w * rest.x, 0, 0.7 * w * rest.z);
      }
      last = undefined;
      lastContacts.clear();
    },
    reset() {
      last = undefined;
      lastContacts.clear();
    },
  };
}
