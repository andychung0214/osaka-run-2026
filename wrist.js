import { loft } from "./anatomy";
import * as T from "three";
export function wrist(renderer) {
  const overlay = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.z = 4;
  const key = new T.DirectionalLight(0xffefdd, 2.2);
  key.position.set(-3, 6, 5);
  overlay.add(key, new T.HemisphereLight(0xf1f6ff, 0xc69974, 1.75));
  const sphere = new T.SphereGeometry(1, 24, 16);
  function mesh(group, geo, color, x, y, z) {
    const part = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color, roughness: 0.62 }),
    );
    part.position.set(x, y, z);
    group.add(part);
    return part;
  }
  const armGeo = loft(
    [
      [-1.23, 0.182, 0.17],
      [-0.86, 0.191, 0.164],
      [-0.65, 0.185, 0.166],
      [-0.42, 0.161, 0.145],
      [-0.21, 0.126, 0.114],
      [-0.1, 0.112, 0.101],
      [0.021, 0.116, 0.097],
      [0.09, 0.124, 0.099],
      [0.15, 0.13, 0.095],
      [0.235, 0.126, 0.086],
      [0.283, 0.104, 0.06],
      [0.307, 0.07, 0.042],
    ],
    36,
  );
  const arms = [-1, 1].map((side) => {
    const group = new T.Group();
    overlay.add(group);
    const skin = 0xb97750;
    function flesh(x, y, z, w, h, d, col = skin) {
      const part = mesh(group, sphere, col, x, y, z);
      part.scale.set(w, h, d);
      return part;
    }
    const arm = mesh(group, armGeo, skin, 0, 0, 0);
    arm.material.roughness = 0.73;
    const seam = (a, b, r, color) => {
      const start = new T.Vector3(...a),
        end = new T.Vector3(...b),
        mid = start.clone().lerp(end, 0.5);
      const part = flesh(
        mid.x,
        mid.y,
        mid.z,
        r,
        start.distanceTo(end) * 0.56,
        r,
        color,
      );
      part.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        end.sub(start).normalize(),
      );
    };
    for (let j = 0; j < 4; j++) {
      const x = side * (j - 1.5) * 0.058,
        y = 0.294 - [0.006, 0, 0.014, 0.038][j];
      const finger = flesh(x, y, 0.01, 0.033, 0.046, 0.069);
      finger.rotation.x = -0.37;
      flesh(x, y + 0.022, -0.056, 0.032, 0.033, 0.057, 0xb16c49).rotation.x =
        -0.65;
      flesh(x, y - 0.021, -0.094, 0.03, 0.047, 0.034, 0xa96644);
      seam(
        [x - 0.016, y + 0.016, 0.072],
        [x + 0.012, y + 0.016, 0.072],
        0.0017,
        0xab6d49,
      );
    }
    seam(
      [-side * 0.092, 0.127, 0.032],
      [-side * 0.143, 0.229, 0.023],
      0.047,
      skin,
    );
    seam(
      [-side * 0.143, 0.226, 0.027],
      [-side * 0.112, 0.304, -0.025],
      0.039,
      skin,
    );
    flesh(-side * 0.135, 0.279, 0.007, 0.016, 0.024, 0.019, 0xdfa47e);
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
        new T.CylinderGeometry(0.133, 0.137, 0.154, 36),
        0x171e25,
        0,
        -0.018,
        0,
      );
      for (let i = -2; i <= 2; i++)
        mesh(
          group,
          new T.BoxGeometry(0.24, 0.007, 0.01),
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
        new T.BoxGeometry(0.031, 0.05, 0.033),
        s === 1 && y > 0 ? 0xff603d : 0x364049,
        s * 0.156,
        y,
        0.003,
      );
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
    ctx.strokeStyle = "#ff693b";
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
    line(data[1], 278, 94, "#b7ff5f");
    line("PACE  / KM", 310, 24, "#acbfcd");
    line(data[2], 386, 58);
    line("TIME", 424, 24, "#acbfcd");
    texture.needsUpdate = true;
  }
  return (aspect, phase, lift, data) => {
    const scale = Math.min(1, aspect * 1.6);
    camera.left = -aspect;
    camera.right = aspect;
    camera.updateProjectionMatrix();
    update(data);
    arms.forEach((arm, i) => {
      const side = i ? 1 : -1,
        f = i ? 0 : lift,
        wave = Math.sin(phase + Math.PI * i);
      const x = side * (aspect * 0.52 - 0.075 * scale * wave);
      arm.position.set(
        x * (1 - f) - 0.025 * f,
        (-0.575 + 0.19 * wave) * (1 - f) + 0.08 * f,
        0.04 * wave,
      );
      arm.rotation.set(
        (-0.47 + 0.13 * Math.cos(phase + Math.PI * i)) * (1 - f),
        side * 0.63 * (1 - f),
        -side * (0.44 + wave * 0.12) * (1 - f) - 1.29 * f,
        "ZYX",
      );
      arm.scale.setScalar(
        scale * (0.76 + 0.08 * wave) * (1 - f) +
          Math.min(1.65, aspect * 3.1) * f,
      );
    });
    dial.rotation.z = -arms[0].rotation.z;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(overlay, camera);
    renderer.autoClear = true;
  };
}
