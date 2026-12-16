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
  const arms = [-1, 1].map((side) => {
    const group = new T.Group();
    overlay.add(group);
    const skin = 0xb97750;
    function flesh(x, y, z, w, h, d, col = skin) {
      const part = mesh(group, sphere, col, x, y, z);
      part.scale.set(w, h, d);
      return part;
    }
    const arm = mesh(
      group,
      new T.CylinderGeometry(0.118, 0.174, 1.24, 28),
      skin,
      0,
      -0.48,
      0,
    );
    flesh(0, 0.188, 0, 0.135, 0.182, 0.105);
    for (let j = 0; j < 4; j++) {
      const x = side * (j - 1.5) * 0.058;
      flesh(x, 0.309 - 0.011 * j, 0.015, 0.044, 0.079 - 0.006 * j, 0.081);
      flesh(x, 0.316 - 0.011 * j, -0.037, 0.039, 0.053, 0.058);
    }
    flesh(-side * 0.103, 0.227, 0.056, 0.054, 0.118, 0.059).rotation.z =
      side * 0.36;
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
      const x = side * (aspect * 0.46 + 0.075 * scale * wave);
      arm.position.set(
        x * (1 - f) - 0.025 * f,
        (-0.464 + 0.121 * wave) * (1 - f) + 0.08 * f,
        0.04 * wave,
      );
      arm.rotation.set(
        -0.35 * (1 - f),
        side * 0.38 * (1 - f),
        -side * (0.44 + wave * 0.12) * (1 - f) - 1.29 * f,
        "ZYX",
      );
      arm.scale.setScalar(
        scale * (0.76 + 0.08 * wave) * (1 - f) +
          Math.min(1.92, aspect * 3.4) * f,
      );
    });
    dial.rotation.z = -arms[0].rotation.z;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(overlay, camera);
    renderer.autoClear = true;
  };
}
