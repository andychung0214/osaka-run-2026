import { footwear } from "./footwear";
import { athletes, runningBones } from "./athletes";
import { runningPose } from "./motion";
import { apparel, footShadows } from "./anatomy";
import * as T from "three";
export function runners(city) {
  const detailLimit = 14;
  const footwearPool = footwear(city, detailLimit);
  const nearby = athletes(city, detailLimit);
  const kit = apparel(city),
    shade = footShadows(city);
  const batch = new T.InstancedMesh(
    new T.SphereGeometry(1, 14, 10),
    new T.MeshStandardMaterial({ roughness: 0.84 }),
    7400,
  );
  batch.castShadow = true;
  batch.receiveShadow = true;
  batch.frustumCulled = false;
  city.add(batch);
  const temp = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    color = new T.Color();
  const shirts = [
    0xe94a33, 0x128581, 0xffbf39, 0x2258b2, 0x482364, 0xf78a60, 0x16a4ca,
  ];
  const rand = (n) => Math.abs(Math.sin(n * 782.31) * 54962) % 1;
  function add(c) {
    temp.updateMatrix();
    batch.setMatrixAt(batch.count, temp.matrix);
    batch.setColorAt(batch.count++, color.set(c));
  }
  const bibSurface = new T.PlaneGeometry(0.236, 0.152, 12, 3);
  const surface = bibSurface.attributes.position;
  for (let i = 0; i < surface.count; i++) {
    const u = surface.getX(i);
    surface.setZ(i, -1.32 * u * u);
  }
  bibSurface.computeVertexNormals();
  const bibs = Array.from({ length: 88 }, (_, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 164;
    const g = canvas.getContext("2d");
    g.fillStyle = "#faf7eb";
    g.fillRect(0, 0, 256, 164);
    g.fillStyle = ["#d74a32", "#11677c", "#41509c"][i % 3];
    g.fillRect(0, 0, 256, 45);
    g.fillStyle = "white";
    g.textAlign = "center";
    g.font = "bold 31px Arial";
    g.fillText("OSAKA 2026", 128, 34);
    g.fillStyle = "#112438";
    g.font = "bold 70px Arial";
    g.fillText(
      i === 46 ? "PACE" : String.fromCharCode(65 + (i % 8)) + (3104 + i * 113),
      128,
      116,
    );
    g.fillRect(12, 133, 232, 4);
    g.font = "bold 16px Arial";
    g.fillText("OSAKA   •   2026", 128, 156);
    for (const x of [9, 247])
      for (const y of [9, 155]) {
        g.beginPath();
        g.arc(x, y, 4, 0, Math.PI * 2);
        g.fillStyle = "#999";
        g.fill();
      }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const bib = new T.Mesh(
      bibSurface.clone(),
      new T.MeshLambertMaterial({ map }),
    );
    bib.receiveShadow = true;
    city.add(bib);
    return bib;
  });
  const flag = document.createElement("canvas");
  flag.width = 256;
  flag.height = 280;
  const ctx = flag.getContext("2d");
  ctx.fillStyle = "#0f2333";
  ctx.fillRect(0, 0, 256, 280);
  ctx.fillStyle = "#32e6cb";
  ctx.fillRect(0, 66, 256, 180);
  ctx.textAlign = "center";
  ctx.fillStyle = "white";
  ctx.font = "900 48px Arial";
  ctx.fillText("PACE", 128, 51);
  ctx.fillStyle = "#092639";
  ctx.font = "900 114px Arial";
  ctx.fillText("6:30", 128, 200, 235);
  const tex = new T.CanvasTexture(flag);
  tex.colorSpace = T.SRGBColorSpace;
  const pace = new T.Mesh(
    new T.PlaneGeometry(0.48, 0.525),
    new T.MeshBasicMaterial({ map: tex }),
  );
  city.add(pace);
  return function draw(m, t, local, end, stride, contacts) {
    const entries = [];
    nearby.reset();
    footwearPool.reset();
    kit.reset();
    shade.reset();
    batch.count = 0;
    pace.visible = false;
    for (let j = 0; j < 88; j++) {
      if (j >= 46 && m > 150) {
        bibs[j].visible = false;
        continue;
      }
      const offset =
        j === 46
          ? 5.55 + t * 0.32 + Math.max(0, m - 60) * 0.8
          : j >= 47
            ? 3.3 +
              Math.floor((j - 47) / 5) * 2.72 +
              rand(j) * 1.96 +
              t * (0.12 + rand(j) * 0.15) +
              Math.max(0, m - 60) * 0.8
            : (m < 45 ? 9 : 5 + 4 * Math.max(0, 1 - (m - 45) / 30)) +
              ((j * 13.7 + t * (rand(j + 9) - 0.48) + 10000) % 78);
      bibs[j].visible = m + offset <= end && offset < 32;
      if (m + offset > end || offset > 84) continue;
      const origin = local(
        offset,
        j === 46
          ? -0.62
          : j >= 47
            ? ([-3.9, -2.02, 1.25, 2.6, 4.1][(j - 47) % 5] +
                (rand(j) - 0.5) * 0.66) *
              Math.max(0.55, Math.min(1, (60 - m - offset) / 15))
            : (j % 2 ? 1 : -1) * (0.94 + rand(j) * 1.67),
      );
      const size = 0.9 + rand(j + 6) * 0.16;
      const phase = stride * (0.95 + rand(j) * 0.1) + j,
        pose = runningPose(phase);
      entries.push({
        j,
        offset,
        pose,
        phase,
        actor: contacts.add(origin, size, false, offset < 22 ? pose : null, j),
      });
    }
    return () => {
      entries.sort((a, b) => a.offset - b.offset);
      for (const { j, offset, actor, pose, phase } of entries) {
        const { x, z, yaw: angle, size } = actor,
          c = Math.cos(angle),
          s = Math.sin(angle);

        function pt(u, h, v) {
          return new T.Vector3(
            x + size * (u * c - v * s),
            size * h,
            -z - size * (u * s + v * c),
          );
        }
        function oval(u, h, v, w, b, d, col, tilt = 0) {
          if (h > hip + 0.55 && h < hip + 1) {
            const [dx, dy, dz] = pose("head");
            u += dx;
            v += dz - 0.104;
            h += dy - hip - 0.7;
          }
          temp.position.copy(pt(u, h, v));
          temp.scale.set(w * size, b * size, d * size);
          temp.rotation.set(tilt, angle, 0, "YXZ");
          add(col);
        }
        function limb(a, b, r, col) {
          temp.position.lerpVectors(a, b, 0.5);
          temp.scale.set(r * size, a.distanceTo(b) * 0.54 + r * 0.28, r * size);
          temp.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
          add(col);
        }
        if (j === 46) {
          pace.visible = true;
          pace.position.copy(pt(0, 2.12, 0));
          pace.rotation.y = angle;
          limb(pt(0, 1.4, -0.15), pt(0, 2.0, 0), 0.012, 0x182033);
        }
        const shirt = j === 46 ? 0x009b89 : shirts[j % shirts.length],
          skin = [0xd6926d, 0xc28262, 0x935638, 0xe8ae89][j % 4],
          shorts = [0x182033, 0x20242c, 0x103a4a, 0x3d243e][j % 4],
          shoe = j % 2 ? 0xff622d : 0xf9f9f5;
        const hip = (pose("lhipjoint")[1] + pose("rhipjoint")[1]) * 0.5 + 0.024,
          twist =
            Math.atan2(pose("rclavicle")[2] - pose("lclavicle")[2], 0.35) * 0.5;
        const left = pose("lclavicle"),
          right = pose("rclavicle"),
          roll = Math.atan2(right[1] - left[1], 0.35),
          lean = (0.15 - left[2] - right[2]) * 0.9;
        if (
          offset < 14 &&
          nearby.draw(
            j,
            x,
            -z,
            angle + Math.PI,
            size,
            shirt,
            shorts,
            shoe,
            runningBones(pose),
            stride / 8.8,
            false,
            actor,
          )
        ) {
          const bib = bibs[j];
          bib.position.copy(pt(-0.27 * roll, hip + 0.292, -0.154 - 0.3 * lean));
          const paper = bib.geometry.attributes.position;
          for (let k = 0; k < paper.count; k++) {
            const u = surface.getX(k),
              v = surface.getY(k);
            const freeEdge = (0.076 - v) / 0.152;
            const ripple =
              0.003 * Math.sin(85 * u + 9 * v + phase) +
              0.006 * freeEdge * Math.sin(2 * phase + 21 * u);
            paper.setZ(k, surface.getZ(k) + 0.01 + freeEdge * ripple);
          }
          paper.needsUpdate = true;
          bib.geometry.computeVertexNormals();
          bib.scale.setScalar(size * 0.9);
          bib.rotation.set(-0.09, angle + twist * 2, roll, "YXZ");
          shade.add(x, -z, 0.71, 1.1, angle);
          oval(0, hip + 0.074, -0.009, 0.184, 0.023, 0.151, shorts);
          if (j % 2) oval(0, hip + 0.079, -0.14, 0.081, 0.042, 0.03, 0x222b34);
          const [hx, hy, hz] = pose("head");

          const hat = j === 46 || j % 3 === 0;
          oval(
            0,
            hip + 0.744,
            0.086,
            0.097,
            0.091,
            0.111,
            hat ? shorts : 0x281e1a,
          );
          if (hat) {
            oval(0, hip + 0.724, 0.189, 0.098, 0.011, 0.092, shirt);
            oval(0, hip + 0.725, 0.08, 0.101, 0.012, 0.12, shirt);
            oval(0, hip + 0.833, 0.086, 0.012, 0.006, 0.012, shirt);
          } else if (j % 4 === 1)
            oval(0, hip + 0.726, 0.084, 0.101, 0.018, 0.117, shirt);
          const wrist = pt(...pose("lwrist")),
            elbow = pt(...pose("lhumerus"));
          limb(
            wrist.clone().lerp(elbow, 0.08),
            wrist.clone().lerp(elbow, 0.19),
            0.042,
            0x19242c,
          );
          if (j % 5 === 2) {
            let tip = pt(hx, hy - 0.014, hz - 0.092);
            for (let k = 1; k <= 4; k++) {
              const next = pt(
                hx + 0.015 * k * Math.sin(phase - 0.22 * k),
                hy -
                  0.015 -
                  0.039 * k +
                  0.006 * k * Math.cos(2 * phase - 0.35 * k),
                hz - 0.095 - 0.022 * k,
              );
              limb(tip, next, 0.041 - 0.005 * k, k === 1 ? shirt : 0x35201a);
              tip = next;
            }
          }
          if (hat) {
            oval(0, hip + 0.726, -0.034, 0.035, 0.008, 0.006, 0xdfe6da);
            oval(0, hip + 0.727, -0.04, 0.012, 0.008, 0.004, shorts);
          }
          for (const side of ["l", "r"]) {
            const [u, h, v] = pose(side + "tibia");
            const toe = pose(side + "toes"),
              pitch = Math.atan2(toe[1] - h, toe[2] - v) + 0.3,
              ax = Math.max(0.1, h + 0.026);
            const f = pt(
              u,
              Math.max(ax, 0.097 * Math.cos(pitch) - 0.18 * Math.sin(pitch)),
              v,
            );
            footwearPool.add(f, angle, pitch, size, shoe, shirt);
            if (h < 0.17) shade.add(f.x, f.z, 0.28, 0.5, angle);
          }
          continue;
        }
        oval(0, hip, 0, 0.19, 0.144, 0.135, shorts);
        kit.torso(
          pt(0, hip, 0),
          angle + twist * 2,
          size,
          shirt,
          0.91 + 0.16 * rand(j + 17),
          roll,
          lean,
        );
        shade.add(x, -z, 0.71, 1.1, angle);
        if (offset < 25) {
          for (const k of [-1, 1]) {
            limb(
              pt(k * 0.151, hip + 0.1, 0),
              pt(k * 0.192, hip + 0.405, 0.05),
              0.016,
              j % 2 ? 0xeff9fa : shorts,
            );
          }
          oval(0, hip + 0.51, 0.085, 0.105, 0.044, 0.11, shorts);
        }
        oval(0, hip + 0.586, 0.088, 0.071, 0.105, 0.071, skin);
        oval(0, hip + 0.744, 0.114, 0.104, 0.139, 0.111, skin);
        oval(0, hip + 0.79, 0.081, 0.114, 0.108, 0.116, 0x2a2022);
        if (j % 3 === 0) oval(0, hip + 0.84, 0.157, 0.123, 0.055, 0.178, shirt);
        if (j === 46 || j % 4 === 2) {
          oval(
            0,
            hip + 0.846,
            0.094,
            0.123,
            0.061,
            0.139,
            j === 46 ? 0x102d3a : 0xf1efe4,
          );
          oval(0, hip + 0.838, 0.212, 0.121, 0.014, 0.103, shorts);
        }
        const bib = bibs[j];
        bib.position.copy(pt(-0.3 * roll, hip + 0.307, -0.115 - 0.3 * lean));
        bib.scale.setScalar(size);
        bib.rotation.set(-0.14, angle + twist * 2, roll, "YXZ");
        oval(
          0,
          hip + 0.08,
          0.018,
          0.192,
          0.037,
          0.145,
          j % 4 === 1 ? 0x060b12 : shorts,
        );
        if (j % 4 === 1)
          oval(0, hip + 0.075, -0.125, 0.092, 0.049, 0.046, 0x20272d);
        if (j % 5 === 1 || j % 5 === 2) {
          const dy = Math.sin(phase * 2) * 0.039;
          limb(
            pt(0, hip + 0.8, -0.017),
            pt(0.05 * Math.cos(phase), hip + 0.63 + dy, -0.138),
            0.054,
            0x2d1f1c,
          );
        }
        if (j % 3 === 0)
          oval(0, hip + 0.82, -0.018, 0.106, 0.03, 0.028, 0xf8f8f8);
        for (const k of [-1, 1]) {
          oval(k * 0.099, hip + 0.73, 0.104, 0.021, 0.038, 0.024, skin);
          limb(
            pt(k * 0.17, hip + 0.43, -0.012),
            pt(k * 0.114, hip + 0.52, -0.019),
            0.008,
            0xefede4,
          );
        }
        for (const side of [-1, 1]) {
          const prefix = side === 1 ? "r" : "l",
            joint = (name) => {
              const [x, y, z] = pose(prefix + name);
              return [x, y + 0.024, z];
            },
            [u, raw, front] = joint("tibia"),
            toe = joint("toes"),
            pitch = Math.atan2(toe[1] - raw, toe[2] - front) + 0.32,
            ankle = Math.max(raw, 0.094 - 0.16 * Math.min(0, Math.sin(pitch))),
            lift = ankle - 0.094,
            knee = pt(...joint("femur")),
            pelvis = pt(...joint("hipjoint")),
            foot = pt(u, ankle, front);
          kit.limb(1, pelvis, knee, 0.088 * size, j % 6 === 0 ? shorts : skin);
          const hem = pelvis.clone().lerp(knee, j % 3 === 1 ? 0.59 : 0.42);
          kit.limb(5, pelvis, hem, 0.105 * size, shorts);
          kit.limb(2, knee, foot, 0.06 * size, j % 6 === 0 ? shorts : skin);
          oval(
            ...joint("femur"),
            0.062,
            0.064,
            0.062,
            j % 6 === 0 ? shorts : skin,
          );
          if (offset < 23) {
            const cuff = foot.clone().lerp(knee, 0.245);
            kit.limb(2, cuff, foot, 0.058 * size, j % 4 ? 0xe8f4f3 : shorts);
            limb(cuff, cuff.clone().lerp(knee, 0.047), 0.058, shirt);
            oval(
              u,
              ankle - 0.077 * Math.cos(pitch) + 0.04 * Math.sin(pitch),
              front + 0.04 * Math.cos(pitch) + 0.077 * Math.sin(pitch),
              0.069,
              0.017,
              0.147,
              0x242c36,
              pitch,
            );
            oval(
              u,
              ankle - 0.016 - 0.085 * Math.sin(pitch),
              front - 0.085 * Math.cos(pitch),
              0.06,
              0.049,
              0.018,
              shirt,
            );
            if (lift < 0.12) shade.add(foot.x, foot.z, 0.31, 0.57, angle);
          }
          oval(
            u,
            ankle - 0.058 * Math.cos(pitch) + 0.049 * Math.sin(pitch),
            front + 0.049 * Math.cos(pitch) + 0.058 * Math.sin(pitch),
            0.073,
            0.033,
            0.155,
            0xf8f3df,
            pitch,
          );
          limb(foot, foot.clone().lerp(knee, 0.28), 0.056, 0xf4eee1);
          oval(
            u,
            ankle - 0.023 * Math.cos(pitch) + 0.05 * Math.sin(pitch),
            front + 0.05 * Math.cos(pitch) + 0.023 * Math.sin(pitch),
            0.07,
            0.062,
            0.151,
            shoe,
            pitch,
          );
          const shoulder = pt(...joint("clavicle")),
            elbow = pt(...joint("humerus")),
            hand = pt(...joint("wrist"));
          const cap = joint("clavicle");
          cap[1] -= 0.024;
          oval(...cap, 0.069, 0.061, 0.075, j % 3 === 1 ? skin : shirt);
          limb(pt(side * 0.082, hip + 0.51, 0.08), pt(...cap), 0.061, shirt);
          const sleeve = j % 7 === 2 ? shorts : skin;
          kit.limb(3, shoulder, elbow, 0.059 * size, sleeve);
          oval(...joint("humerus"), 0.046, 0.044, 0.045, sleeve);
          if (j % 3 !== 1) {
            const edge = shoulder.clone().lerp(elbow, 0.5);
            kit.limb(5, shoulder, edge, 0.079 * size, shirt);
            limb(
              edge,
              edge.clone().lerp(elbow, 0.1),
              0.068,
              j % 2 ? shorts : 0xeeeedd,
            );
          }
          kit.limb(4, elbow, hand, 0.048 * size, sleeve);
          if (side < 0)
            limb(
              elbow.clone().lerp(hand, 0.7),
              elbow.clone().lerp(hand, 0.87),
              0.051,
              0x22262c,
            );
          oval(...joint("hand"), 0.049, 0.069, 0.048, skin);
        }
      }
      footwearPool.finish();
      kit.finish();
      shade.finish();
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    };
  };
}
