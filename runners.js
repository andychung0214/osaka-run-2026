import { runnerHeads } from "./runner-heads";
import { footwear } from "./footwear";
import { athletes, runningBones, runningHead } from "./athletes";
import { runningPose } from "./motion";
import { apparel, footShadows } from "./anatomy";
import * as T from "three";
export function runners(city) {
  const detailLimit = 14;
  const footwearPool = footwear(city, detailLimit);
  const nearby = athletes(city, detailLimit);
  const heads = runnerHeads(city, 88);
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
    const bib = new T.Mesh(bibSurface, new T.MeshLambertMaterial({ map }));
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
    heads.reset();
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
        if (j === 46) {
          // A short shoulder harness keeps the flag behind the cap on every stride.
          const socket = pt(-0.102, hip + 0.37, -0.066);
          const sway = 0.028 * Math.sin(phase - 0.32);
          const mast = pt(-0.158 + sway, hip + 1.21, -0.147);
          pace.visible = true;
          pace.position.copy(mast);
          pace.rotation.set(0, angle, -sway, "YXZ");
          limb(socket, mast, 0.009, 0x182033);
        }
        const joints = offset < 14 ? runningBones(pose) : null;
        const near =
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
            joints,
            stride / 8.8,
            false,
            actor,
          );
        const {
          x: mirror,
          y: hy,
          z: hz,
        } = joints ? joints[2] : runningHead(pose);
        const hx = -mirror;
        const hat = j === 46 || j % 3 === 0;
        const hair = Math.abs(j) % 3 ? 0x221914 : 0x382620;
        const band = !hat && j % 4 === 1;
        heads.draw(
          pt(hx, hy, hz),
          angle,
          size,
          near,
          hat,
          band,
          skin,
          shirt,
          shorts,
        );
        if (hat) {
          oval(hx, hy + 0.056, hz + 0.164, 0.089, 0.006, 0.082, shirt, -0.064);
          oval(hx, hy + 0.161, hz + 0.043, 0.009, 0.004, 0.009, shirt);
          oval(hx, hy + 0.059, hz - 0.068, 0.031, 0.006, 0.004, 0xdfe6da);
          oval(hx, hy + 0.059, hz - 0.072, 0.009, 0.006, 0.003, shorts);
        }
        if (j % 5 === 2) {
          // Each link lags the previous one and overlaps its neighbours.
          let tip = pt(hx, hy + 0.034, hz - 0.031);
          for (let k = 1; k <= 5; k++) {
            const joint = [
              hx + 0.009 * k * Math.sin(phase - 0.22 * k),
              hy +
                0.032 -
                0.031 * k +
                0.004 * k * Math.cos(2 * phase - 0.35 * k),
              hz - 0.041 - 0.018 * k,
            ];
            const next = pt(...joint);
            const r = 0.03 - 0.003 * k;
            limb(tip, next, r + 0.003, k === 1 ? shirt : hair);
            if (k < 5) oval(...joint, r, 0.026, r, hair);
            tip = next;
          }
        }
        if (near) {
          const bib = bibs[j];
          if (bib.geometry === bibSurface) bib.geometry = bibSurface.clone();
          actor.paper = { surface, geometry: bib.geometry, phase };
          bib.position.set(x, 0, -z);
          bib.scale.setScalar(size);
          bib.rotation.set(0, angle, 0);
          bib.frustumCulled = false;
          shade.add(x, -z, 0.71, 1.1, angle);
          oval(0, hip + 0.074, -0.009, 0.184, 0.023, 0.151, shorts);
          if (j % 2) oval(0, hip + 0.079, -0.14, 0.081, 0.042, 0.03, 0x222b34);
          const wrist = pt(...pose("lwrist")),
            elbow = pt(...pose("lhumerus"));
          limb(
            wrist.clone().lerp(elbow, 0.08),
            wrist.clone().lerp(elbow, 0.19),
            0.042,
            0x19242c,
          );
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
          size * 0.935,
          shirt,
          0.98 + 0.16 * rand(j + 17),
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
        }

        // Stay attached to the shoulder line, independent of the head motion.
        const shoulderX = (left[0] + right[0]) * 0.5;
        const shoulderZ = (left[2] + right[2]) * 0.5;
        limb(
          pt(shoulderX, hip + 0.478, shoulderZ),
          pt(hx, hy + 0.008, hz + 0.018),
          0.057,
          skin,
        );
        oval(shoulderX, hip + 0.506, shoulderZ, 0.088, 0.023, 0.086, shorts);
        if (!hat) oval(hx, hy + 0.088, hz + 0.032, 0.082, 0.073, 0.107, hair);
        oval(hx, hy + 0.025, hz - 0.011, 0.072, 0.067, 0.052, hair);
        if (offset < 32) {
          for (const side of [-1, 1]) {
            oval(
              hx + side * 0.031,
              hy + 0.022,
              hz + 0.126,
              0.013,
              0.004,
              0.004,
              0x58392c,
            );
            oval(
              hx + side * 0.032,
              hy + 0.039,
              hz + 0.125,
              0.017,
              0.003,
              0.004,
              hair,
            );
          }
          oval(hx, hy + 0.003, hz + 0.13, 0.012, 0.022, 0.016, skin);
          oval(hx, hy - 0.036, hz + 0.136, 0.019, 0.004, 0.004, 0x8e5442);
        }
        const bib = bibs[j];
        if (bib.geometry !== bibSurface) {
          bib.geometry.dispose();
          bib.geometry = bibSurface;
        }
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
        for (const k of [-1, 1]) {
          oval(
            hx + k * 0.078,
            hy + 0.006,
            hz + 0.012,
            0.011,
            0.026,
            0.015,
            skin,
          );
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
      heads.finish();
      footwearPool.finish();
      kit.finish();
      shade.finish();
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    };
  };
}
