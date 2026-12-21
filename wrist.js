import { forearm } from "./forearm";
import { knit } from "./fabric";
import { runningPose } from "./motion";
import grip from "./hand.json";
import { loft } from "./anatomy";
import * as T from "three";
export function wrist(renderer) {
  const overlay = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.z = 4;
  const key = new T.DirectionalLight(0xffefdd, 2.2);
  key.position.set(-3, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, {
    left: -1.8,
    right: 1.8,
    top: 1.8,
    bottom: -1.8,
    near: 0.1,
    far: 9,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.003;
  key.shadow.radius = 2;
  overlay.add(key.target);
  const fill = new T.HemisphereLight(0xf1f6ff, 0xc69974, 1.75);
  overlay.add(key, fill);
  function mesh(group, geo, color, x, y, z) {
    const part = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color, roughness: 0.62 }),
    );
    part.position.set(x, y, z);
    part.castShadow = part.receiveShadow = true;
    group.add(part);
    return part;
  }
  const profile = (rows) =>
    rows.flatMap((row, i) =>
      i === 0
        ? [row]
        : Array.from({ length: 6 }, (_, j) =>
            row.map((v, k) => T.MathUtils.lerp(rows[i - 1][k], v, (j + 1) / 6)),
          ),
    );
  const armGeo = loft(
    profile([
      [-1.23, 0.182, 0.17],
      [-0.86, 0.191, 0.164],
      [-0.65, 0.185, 0.166],
      [-0.54, 0.176, 0.159],
      [-0.42, 0.161, 0.145],
      [-0.32, 0.145, 0.131],
      [-0.21, 0.126, 0.114],
      [-0.156, 0.118, 0.109],
      [-0.1, 0.112, 0.101],
      [-0.008, 0.099, 0.082],
    ]),
    64,
  );
  const arms = [-1, 1].map((side) => {
    const group = new T.Group();
    overlay.add(group);
    const { mesh: arm, wrist: hand, articulate } = forearm(armGeo, grip, side);
    arm.castShadow = arm.receiveShadow = true;
    group.add(arm);
    group.userData.flex = arm.morphTargetInfluences;
    // Anchor fine hairs to the actual raised surface below the wrist joint.
    const points = [],
      pos = arm.geometry.attributes.position;
    let seed = side < 0 ? 2497 : 951;
    function random() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let n = 0; n < 480; n++) {
      const i =
        65 * (26 + Math.floor(random() * 19)) + Math.floor(random() * 64);
      const p = new T.Vector3()
        .fromBufferAttribute(pos, i)
        .lerp(new T.Vector3().fromBufferAttribute(pos, i + 1), random());
      p.lerp(new T.Vector3().fromBufferAttribute(pos, i + 65), random() * 0.9);
      if (p.y < -0.384 || p.y > -0.117) continue;
      const normal = new T.Vector3(p.x, 0, p.z).normalize();
      const end = p.clone().addScaledVector(normal, 0.0015 + random() * 0.0018);
      end.y -= 0.005 + random() * 0.009;
      end.x += side * (0.003 + random() * 0.003);
      points.push(p, end);
    }
    group.add(
      new T.LineSegments(
        new T.BufferGeometry().setFromPoints(points),
        new T.LineBasicMaterial({
          color: 0x5c3020,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        }),
      ),
    );
    const profiles = [
      [-1.24, 0.19, 0.18],
      [-0.86, 0.199, 0.174],
      [-0.65, 0.194, 0.176],
      [-0.44, 0.175, 0.155],
      [-0.415, 0.179, 0.161],
      [-0.39, 0.166, 0.151],
    ];
    const rings = [];
    for (let j = 1; j < profiles.length; j++)
      for (let s = 0; s < 5; s++)
        rings.push(
          profiles[j - 1].map((x, k) =>
            T.MathUtils.lerp(x, profiles[j][k], s / 5),
          ),
        );
    rings.push(profiles.at(-1));
    const sleeve = loft(rings, 52);
    const vertices = sleeve.attributes.position,
      rest = vertices.array.slice();
    group.userData.fold = (phase, wave) => {
      for (let i = 0; i < vertices.count; i++) {
        const x = rest[3 * i],
          y = rest[3 * i + 1],
          z = rest[3 * i + 2],
          a = Math.atan2(x, z);
        const t = T.MathUtils.smoothstep(-y, 0.47, 0.61);
        const f =
          1 +
          t *
            (0.022 * Math.sin(39 * y + 3 * a + 0.75 * wave) +
              0.013 * Math.cos(56 * y - 4 * a + Math.sin(phase)));
        vertices.setXYZ(i, x * f, y, z * f);
      }
      vertices.needsUpdate = true;
      sleeve.computeVertexNormals();
    };
    Object.assign(mesh(group, sleeve, 0x223449, 0, 0, 0).material, knit());
    group.userData.articulate = articulate;
    group.userData.hand = hand;

    for (const y of [-0.444, -0.466])
      mesh(
        group,
        new T.CylinderGeometry(0.177, 0.18, 0.009, 36),
        0x94cacd,
        0,
        y,
        0,
      ).scale.z = 0.91;
    if (side > 0) {
      mesh(
        group,
        new T.CylinderGeometry(0.123, 0.128, 0.048, 36),
        0x122d37,
        0,
        -0.066,
        0,
      );
      mesh(
        group,
        new T.CylinderGeometry(0.125, 0.126, 0.01, 36),
        0x37d6b3,
        0,
        -0.055,
        0,
      );
    }
    if (side < 0) {
      const strap = mesh(
        group,
        new T.CylinderGeometry(0.119, 0.127, 0.154, 36),
        0x171e25,
        0,
        -0.018,
        0,
      );

      strap.material.roughness = 0.89;
      for (const face of [-1, 1])
        for (let i = -2; i <= 2; i++) {
          const y = i * 0.027 - 0.018;
          const radius = 0.123 - i * 0.0014;
          const dot = mesh(
            group,
            new T.CylinderGeometry(0.007, 0.007, 0.003, 10).rotateZ(
              Math.PI / 2,
            ),
            0x07090b,
            face * radius,
            y,
            0,
          );
          dot.castShadow = false;
        }
      for (let i = -2; i <= 2; i++)
        mesh(
          group,
          new T.BoxGeometry(0.142, 0.007, 0.008),
          0x37404a,
          0,
          i * 0.025 - 0.018,
          0.129,
        );
    }
    return group;
  });
  const dial = new T.Group();
  arms[0].add(dial);
  dial.position.set(0, -0.018, 0.136);
  for (const [r, z, col] of [
    [0.169, 0, 0x131a20],
    [0.155, 0.021, 0x58636b],
    [0.149, 0.028, 0x11161a],
  ]) {
    mesh(
      dial,
      new T.CylinderGeometry(r, r, 0.036, 72),
      col,
      0,
      0,
      z,
    ).rotation.x = Math.PI / 2;
  }
  for (const s of [-1, 1])
    for (const y of [-0.075, 0.075])
      mesh(
        dial,
        new T.CylinderGeometry(0.018, 0.018, 0.031, 24).rotateZ(Math.PI / 2),
        s === 1 && y > 0 ? 0x148354 : 0x364049,
        s * 0.156,
        y,
        0.003,
      );
  const rim = mesh(
    dial,
    new T.TorusGeometry(0.158, 0.004, 10, 80),
    0x8c969f,
    0,
    0,
    0.037,
  );
  rim.material.metalness = 0.42;
  rim.material.roughness = 0.29;
  for (const side of [-1, 1]) {
    const lug = mesh(
      dial,
      new T.BoxGeometry(0.114, 0.041, 0.037),
      0x20262a,
      0,
      side * 0.155,
      -0.024,
    );
    lug.rotation.x = -side * 0.42;
  }
  for (let j = 0; j < 60; j++) {
    const angle = (j * Math.PI) / 30;
    const marker = mesh(
      dial,
      new T.BoxGeometry(0.002, j % 5 ? 0.004 : 0.008, 0.002),
      j % 5 ? 0x53575a : 0xcdd5d8,
      0.146 * Math.sin(angle),
      0.146 * Math.cos(angle),
      0.049,
    );
    marker.rotation.z = -angle;
  }
  const face = document.createElement("canvas");
  face.width = face.height = 512;
  const ctx = face.getContext("2d"),
    texture = new T.CanvasTexture(face);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  const screen = new T.Mesh(
    new T.CircleGeometry(0.141, 80),
    new T.MeshBasicMaterial({ map: texture }),
  );
  screen.position.z = 0.05;
  dial.add(screen);
  let last = "";
  function update(data) {
    const id = data.join(" ");
    if (id === last) return;
    last = id;
    ctx.fillStyle = "#090f14";
    ctx.fillRect(0, 0, 512, 512);
    ctx.textAlign = "center";
    function line(text, y, size, color = "#f2f9fd") {
      ctx.fillStyle = color;
      ctx.font = "bold " + size + "px Arial";
      ctx.fillText(text, 256, y);
    }
    ctx.strokeStyle = "#20ac6b";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 256, 244, -2.75, -0.4);
    ctx.stroke();
    const shine = ctx.createLinearGradient(0, 0, 350, 450);
    shine.addColorStop(0, "#e1f9ff40");
    shine.addColorStop(0.51, "#a3daff09");
    shine.addColorStop(0.52, "#00000000");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, 512, 512);
    line("GARMIN", 79, 32);
    line(data[0], 156, 65);
    line("KM", 187, 23, "#87c6d2");
    line(data[1], 278, 90, "#62eaa3");
    line("PACE  / KM", 310, 24, "#acbfcd");
    line(data[2], 386, 58);
    line("TIME", 424, 24, "#acbfcd");
    texture.needsUpdate = true;
  }
  return (aspect, phase, lift, data, sun) => {
    fill.color.copy(sun.color).lerp(new T.Color(0xcadfff), 0.62);
    fill.intensity = 1.35 + 0.15 * sun.intensity;
    key.color.copy(sun.color);
    key.intensity = 0.55 + 0.72 * sun.intensity;
    key.position.copy(sun.position).sub(sun.target.position).normalize();
    key.position.z = Math.max(-0.45, key.position.z) + 0.18;
    key.position.setLength(4);
    key.shadow.intensity = 0.25 + 0.34 * lift;
    const scale = Math.min(1, aspect * 1.6);
    camera.left = -aspect;
    camera.right = aspect;
    camera.updateProjectionMatrix();
    // Mipmaps prevent shimmer at oblique angles. Keep the lifted LCD sharp.
    const filter = lift > 0.78 ? T.LinearFilter : T.LinearMipmapLinearFilter;
    if (texture.minFilter !== filter) {
      texture.minFilter = filter;
      texture.needsUpdate = true;
    }
    update(data);
    const pose = runningPose(phase);
    arms.forEach((arm, i) => {
      const side = i ? 1 : -1,
        f = i ? 0 : lift,
        prefix = i ? "r" : "l",
        w = pose(prefix + "wrist"),
        elbow = pose(prefix + "humerus"),
        wave = T.MathUtils.clamp((w[2] - 0.21) * 6, -1, 1),
        flex = w[1] - elbow[1];
      arm.userData.fold(phase, wave);
      const grip = 0.5 + 0.5 * Math.sin(phase + side * 1.57 - 0.33);
      arm.userData.flex[0] = T.MathUtils.clamp(
        0.13 + 0.55 * grip + 0.24 * wave + 0.21 * f,
        0,
        1,
      );
      arm.userData.articulate(phase, f);
      arm.userData.hand.rotation.y =
        side *
        (0.12 * wave +
          0.054 * Math.sin(phase + 0.45) +
          0.034 * Math.sin(phase * 2 + side)) *
        (1 - f);
      arm.userData.hand.rotation.z =
        side * (0.07 * wave + 0.08 * (w[0] - elbow[0])) * (1 - f);
      arm.userData.hand.rotation.x = (flex - 0.09) * 0.46 * (1 - f);
      const x = side * (aspect * 0.56 - scale * (0.17 - Math.abs(w[0])) * 1.4);
      arm.position.set(
        x * (1 - f) - (0.015 + 0.1 * (1 - scale)) * f,
        (-0.582 + (w[1] - 1.1) * 1.12 + 0.124 * wave) * (1 - f) + 0.08 * f,
        0.04 * wave,
      );
      arm.rotation.set(
        (-0.58 + 0.79 * flex) * (1 - f),
        side * (0.61 + 0.18 * wave) * (1 - f),
        -side * (0.57 + wave * 0.17) * (1 - f) - 1.29 * f,
        "ZYX",
      );
      arm.scale.setScalar(
        scale * (0.86 + 0.115 * wave) * (1 - f) +
          Math.min(1.54, aspect * 2.64) * f,
      );
    });
    dial.rotation.z = 1.29;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(overlay, camera);
    renderer.autoClear = true;
  };
}
