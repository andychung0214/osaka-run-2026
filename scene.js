import { crowdMotion } from "./contacts.mjs";
import { canopy } from "./trees";
import { startZone } from "./start";
import { wrist } from "./wrist";
import { spectators } from "./spectators";
import { views, junctions } from "./survey";
import streetData from "./streets.json";
import { runners } from "./runners";
import { buildCity } from "./plateau";
import * as T from "three";
export function scene(el, route, value, refresh) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true }),
    city = new T.Scene(),
    camera = new T.PerspectiveCamera(69, 1, 0.08, 300);
  el.append(renderer.domElement);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const hemi = new T.HemisphereLight(0xfffaff, 0xd9c2b0, 1.65),
    sun = new T.DirectionalLight(0xfff1cd, 2);
  sun.position.set(-50, 70, -25);
  city.add(hemi, sun);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 1.4;
  sun.target.position.set(0, 0, -18);
  city.add(sun.target);
  Object.assign(sun.shadow.camera, {
    left: -39,
    right: 39,
    top: 39,
    bottom: -39,
    near: 0.5,
    far: 240,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.022;
  const people = runners(city),
    motionFrame = crowdMotion();
  const cube = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshLambertMaterial(),
      9000,
    ),
    leaf = canopy();
  for (const batch of [cube, leaf]) {
    batch.frustumCulled = false;
    batch.castShadow = batch.receiveShadow = true;
    city.add(batch);
  }
  const obj = new T.Object3D(),
    color = new T.Color();
  function box(x, y, z, w, h, d, c, a = 0, b = cube) {
    obj.position.set(x, y, -z);
    obj.scale.set(w, h, d);
    obj.rotation.x = a;
    obj.updateMatrix();
    b.setMatrixAt(b.count, obj.matrix);
    b.setColorAt(b.count++, color.set(c));
  }
  const start = startZone(city);
  const banner = document.createElement("canvas");
  banner.width = 1024;
  banner.height = 128;
  const ctx = banner.getContext("2d");
  ctx.fillStyle = "#ed402c";
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = "white";
  ctx.font = "italic 900 82px Arial";
  ctx.textAlign = "center";
  ctx.fillText("OSAKA   RUN   2026", 512, 94);
  const sign = new T.Mesh(
    new T.PlaneGeometry(14, 1.75),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(banner),
      side: T.DoubleSide,
    }),
  );
  city.add(sign);
  const rand = (n) => Math.abs(Math.sin(n * 713.618) * 34952) % 1;
  const locate = buildCity(city, route, value, refresh),
    crowd = spectators(city),
    arms = wrist(renderer);
  const sky = document.createElement("canvas");
  sky.width = 1024;
  sky.height = 512;
  const ctxSky = sky.getContext("2d");
  const noise = new Float32Array(1024 * 512);
  for (let layer = 0; layer < 7; layer++) {
    const d = 2 ** (7 - layer);
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 1024; x++) {
        const a = x / d,
          b = (y * 2) / d,
          i = Math.floor(a),
          j = Math.floor(b),
          u = a - i,
          v = b - j;
        const n = i + j * 1741 + layer * 12345;
        noise[y * 1024 + x] +=
          ((rand(n) * (1 - u) + rand(n + 1) * u) * (1 - v) +
            (rand(n + 1741) * (1 - u) + rand(n + 1742) * u) * v -
            0.5) *
          0.67 ** layer;
      }
  }
  const pixels = ctxSky.createImageData(1024, 512);
  for (let i = 0; i < noise.length; i++)
    pixels.data.set(
      [255, 252, 245, Math.min(190, Math.max(0, noise[i] * 390 + 34))],
      4 * i,
    );
  ctxSky.putImageData(pixels, 0, 0);
  const clouds =
    "url(" + sky.toDataURL() + ") center top / 100% 58% no-repeat,";
  let lastWeather = -1;
  let width, height;
  return (
    m,
    t,
    high,
    weather,
    yaw,
    stable,
    lift,
    metrics,
    phase,
    shopView,
    inspected,
  ) => {
    // Supersample isolated buildings, keeping a nine-megapixel budget.
    const scale =
      inspected != null
        ? Math.min(
            3.5,
            Math.sqrt(9000000 / Math.max(1, el.clientWidth * el.clientHeight)),
          )
        : Math.min(devicePixelRatio, 1.5);
    if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale);
    if (width !== el.clientWidth || height !== el.clientHeight) {
      width = el.clientWidth;
      height = el.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    if (lastWeather !== weather)
      el.style.background =
        clouds +
        [
          "linear-gradient(#479ce8,#fff6e2 52%)",
          "linear-gradient(#788ba2,#eef1f4 52%)",
          "linear-gradient(#55558c,#ff9972 44%,#ffedba 55%)",
        ][weather];
    lastWeather = weather;
    city.fog = new T.Fog([0xfff5e6, 0xd3dbe4, 0xffb790][weather], 60, 285);
    sun.intensity = [2.35, 0.46, 1.64][weather];
    hemi.intensity = [1.49, 1.8, 1.15][weather];
    hemi.color.set([0xe1eeff, 0xddeaff, 0xffd9ce][weather]);
    sun.color.set([0xffefcf, 0xf8ffff, 0xffa368][weather]);
    // Approximate February sun vector in east / north / up coordinates.
    const rad = Math.PI / 180,
      lat = 34.69 * rad,
      decl = -10.6 * rad;
    const hour = ((weather === 2 ? 16.85 : 9.9 + t / 3600) - 12.19) * 15 * rad;
    const sunEast = -Math.cos(decl) * Math.sin(hour);
    const sunNorth =
      Math.cos(lat) * Math.sin(decl) -
      Math.sin(lat) * Math.cos(decl) * Math.cos(hour);
    const up =
      Math.sin(lat) * Math.sin(decl) +
      Math.cos(lat) * Math.cos(decl) * Math.cos(hour);
    const bearingHere = locate.bearing(m);
    sun.position
      .set(sunEast * 108, up * 108, -sunNorth * 108)
      .applyAxisAngle(new T.Vector3(0, 1, 0), bearingHere)
      .add(sun.target.position);
    const elevation = T.MathUtils.smoothstep(up, 0.08, 0.68);
    if (weather === 0) {
      sun.color.set(0xffc08b).lerp(new T.Color(0xfff5df), elevation);
      sun.intensity *= 0.64 + 0.43 * elevation;
      hemi.intensity *= 0.88 + 0.15 * elevation;
    }
    sun.shadow.radius = [1.5, 3, 2.2][weather] + 0.65 * (1 - elevation);
    sun.shadow.intensity = [0.91, 0.36, 0.78][weather];
    // Cool diffuse fill from the sky and low, warm light reflected off the road.
    hemi.groundColor.set([0xbfa997, 0xb8b5b2, 0xb18776][weather]);
    city.fog.color.lerp(hemi.color, 0.2 + 0.16 * (1 - elevation));
    city.fog.near = [60, 42, 48][weather];
    city.fog.far = [285, 222, 252][weather];
    hemi.groundColor.lerp(
      new T.Color(0xd2b093),
      weather === 0 ? 0.22 * elevation : 0.04,
    );
    sun.shadow.normalBias = 0.012 + 0.012 * (1 - elevation);
    leaf.userData.wind.value = phase / 9;
    leaf.material.color.set([0xfff8da, 0xcde1d6, 0xffcf88][weather]);
    cube.count = leaf.count = 0;

    const end = route.at(-1)[0],
      local = locate(m);
    locate.water(t);
    function placed(z, side, y, w, h, d, c) {
      const [x, f, r] = local(z, side);
      obj.rotation.y = r;
      box(x, y, f, w, h, d, c);
      obj.rotation.y = 0;
    }
    for (let j = Math.floor(m / 3) - 7; j < m / 3 + 52; j++) {
      let z = j * 3 - m;
      if (j * 3 < 0 || j * 3 > end) continue;
      placed(z, 0, -0.036, 6, 0.052, 3.6, 0x606978);
      for (const side of [-1, 1]) {
        if (j * 3 >= 714 && j * 3 < 1170) {
          if ((j - (side < 0 ? 4 : 0)) % 11 === 0) {
            placed(z, side * 8.35, 4, 0.16, 8, 0.16, 0x454951);
            placed(z, side * 7.48, 7.95, 1.9, 0.13, 0.16, 0x454951);
            placed(z, side * 6.55, 7.94, 1.04, 0.23, 0.43, 0x555961);
            placed(z, side * 6.55, 7.81, 0.9, 0.04, 0.37, 0xf4e5c4);
          }
          placed(z, side * 0.68, 0.019, 0.12, 0.02, 3.08, 0xfefdf4);
          placed(z, side * 6.8, 0.019, 0.12, 0.02, 3.08, 0xfefdf4);
          if (j % 2 === 0)
            placed(z, side * 3.75, 0.019, 0.115, 0.02, 3, 0xffffff);
          if (side === 1) {
            const [x, f, r] = local(z, 0);
            obj.rotation.y = r + 0.81;
            box(x, 0.02, f, 0.13, 0.02, 1.83, 0xfefdf4);
            obj.rotation.y = 0;
          }
        } else {
          placed(
            z,
            side * (j * 3 < 48 ? 4.9 : 2.85),
            0.012,
            0.085,
            0.02,
            3.1,
            0xfce8c0,
          );
          if (j % 2 === 0)
            placed(
              z,
              side * (j * 3 < 48 ? 1.8 : 1.35),
              0.014,
              0.08,
              0.02,
              2,
              0xfffdf2,
            );
        }
        if (j * 3 >= 48 && j % 4 === 0) {
          placed(
            z,
            side * 3.25,
            0.43,
            0.12,
            0.86,
            2.5,
            j % 8 ? 0xe74a37 : 0x1d3954,
          );
          placed(z, side * 3.25, 0.88, 0.14, 0.055, 2.5, 0xffffff);
        }
      }
    }
    if (Math.abs(m - 714) < 115) {
      placed(714 - m, 3.72, 0.038, 6.13, 0.027, 0.36, 0xfaf7ec);
      placed(714 - m, -3.72, 0.038, 6.13, 0.027, 0.36, 0xfaf7ec);
    }
    const [east, north, bearing] = locate.origin;
    const cs = Math.cos(bearing),
      sn = Math.sin(bearing);
    for (const [u, v] of streetData[0]) {
      if (
        (u > 100 && u < 348 && v > 1213 && v < 1306) ||
        (u > 34 && u < 151 && v > 496 && v < 591)
      )
        continue;
      const dx = u - east,
        dy = v - north;
      if (dx * dx + dy * dy > 185 ** 2 || leaf.count > 490) continue;
      const x = dx * cs - dy * sn,
        f = dx * sn + dy * cs;
      if (m < 58 && v < 52 && v > 0) continue;
      const trunk = 0.18 + 0.12 * rand(u);
      box(x, 2, f, trunk, 4, trunk, 0x534237);
      for (const branch of [-1, 1]) {
        obj.rotation.x = 0;
        box(
          x,
          3.84,
          f + branch * 0.55,
          0.083,
          2,
          0.08,
          0x514336,
          branch * 0.61,
        );
      }
      box(x, 0.28, f, trunk * 1.34, 0.56, trunk * 1.34, 0x43352b);
      for (const side of [-1, 1]) {
        obj.rotation.z = side * 0.56;
        box(x - side * 0.44, 3.28, f, 0.127, 1.95, 0.14, 0x54483d);
        obj.rotation.z = side * 0.93;
        box(x - side * 0.93, 4.08, f, 0.077, 1.37, 0.086, 0x473930);
        obj.rotation.z = 0;
      }
      for (let k = -1; k <= 1; k++)
        box(
          x + k,
          4.42 + 1.6 * rand(u + k),
          f + k * 0.8,
          1.62,
          2.1,
          1.62,
          [0xb1c889, 0x94ba8f, 0xe1d692][k + 1],
          0,
          leaf,
        );
    }
    // GSI seamlessphoto Z18. Each pair marks the first and last stripe centre.
    for (const [station, tileY, u, v, U, V, tileX = 229759] of [
      [6569, 104109, 142, 101, 172, 101, 229748],
      [6569, 104109, 119, 116, 119, 148, 229748],
      [6569, 104109, 190, 125, 189, 147, 229748],
      [6569, 104109, 141, 179, 166, 180, 229748],
      [7085, 104108, 223, 82, 248, 84, 229744],
      [7085, 104108, 223, 157, 248, 162, 229744],
      [7622, 104107, 175, 59, 223, 63, 229740],
      [7622, 104107, 136, 100, 135, 128, 229740],
      [7622, 104107, 170, 166, 216, 166, 229740],
      [7711, 104106, 194, 178, 236, 182, 229740],
      [7711, 104106, 186, 175, 184, 205, 229740],
      [7711, 104106, 183, 229, 224, 233, 229740],
      [7802, 104106, 201, 21, 246, 25, 229740],
      [4042, 104091, 146, 178, 139, 210, 229749],
      [4042, 104091, 188, 193, 179, 229, 229749],
      [4223, 104091, 20, 61, 22, 104, 229748],
      [4223, 104091, 75, 54, 75, 77, 229748],
      [5744, 104103, 13, 65, 46, 65, 229748],
      [5744, 104103, 57, 12, 56, 48, 229748],
      [6106, 104105, 20, 241, 54, 240, 229748],
      [6237, 104106, 147, 194, 177, 181, 229748],
      [6313, 104107, 163, 94, 193, 96, 229748],
      [6313, 104107, 160, 147, 194, 150, 229748],
      [6313, 104107, 153, 104, 150, 134, 229748],
      [6313, 104107, 199, 111, 197, 133, 229748],
      [52, 104112, 239, 154, 261, 147, 229754],
      [230, 104111, 175, 96, 204, 103, 229754],
      [230, 104111, 169, 41, 168, 60, 229754],
      [495, 104109, 222, 79, 255, 65, 229754],
      [3800, 104092, 96, 90, 155, 112, 229751],
      [3800, 104092, 101, 154, 159, 175, 229751],
      [3800, 104092, 79, 94, 76, 136, 229751],
      [3800, 104092, 165, 132, 169, 171, 229751],
      [1359, 104105, 148, 81, 181, 76],
      [1359, 104105, 170, 201, 203, 194],
      [1359, 104105, 134, 47, 146, 75],
      [1777, 104103, 201, 14, 198, 38, 229757],
      [2360, 104103, 31, 69, 75, 74, 229753],
      [2360, 104103, 24, 162, 78, 168, 229753],
      [2650, 104101, 69, 44, 105, 46, 229753],
      [2650, 104101, 67, 82, 92, 84, 229753],
      [1200, 104106, 183, 139, 193, 161],
      [1200, 104106, 202, 116, 239, 103],
      [1607, 104103, 49, 94, 84, 88],
      [1607, 104103, 10, 23, 13, 68],
    ]) {
      if (Math.abs(m - station) > 130) continue;
      const len = Math.hypot(U - u, V - v) * 0.491,
        count = Math.round(len / 0.86);
      obj.rotation.y = bearing + Math.atan2(v - V, U - u);
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count;
        const lon = ((tileX + (u + (U - u) * t) / 256) * 360) / 262144 - 180;
        const lat =
          (Math.atan(
            Math.sinh(
              Math.PI * (1 - (tileY + (v + (V - v) * t) / 256) / 131072),
            ),
          ) *
            180) /
          Math.PI;
        const dx = (lon - route[0][2]) * 91400 - east,
          dy = (lat - route[0][1]) * 111200 - north;
        box(
          dx * cs - dy * sn,
          0.034,
          dx * sn + dy * cs,
          0.44,
          0.023,
          4,
          0xfffef1,
        );
      }
      obj.rotation.y = 0;
    }
    for (const [at] of junctions)
      if (Math.abs(at - m) < 135)
        for (let stop of at === 692 ? [672, 710] : [at - 10])
          if (Math.abs(stop - m) < 125) {
            if (
              ![
                52, 230, 495, 1200, 1359, 1607, 1777, 3800, 4042, 4223, 5744,
                6106, 6237, 6313, 6569, 7085, 7622, 7711, 7802,
              ].includes(at)
            )
              for (let j = -6; j <= 6; j++)
                placed(stop - m, j * 0.85, 0.031, 0.48, 0.025, 3.8, 0xfff9e4);
            if (stop === 710) continue;
            placed(stop - m + 6, -5, 3, 0.17, 6, 0.17, 0x4a545f);
            placed(stop - m + 6, -2.5, 5.85, 5, 0.12, 0.12, 0x4a545f);
            placed(stop - m + 6, 0, 5.55, 1.6, 0.55, 0.3, 0x27323c);
            for (let lamp = -1; lamp <= 1; lamp++) {
              placed(
                stop - m + 5.71,
                lamp * 0.48,
                5.755,
                0.41,
                0.035,
                0.31,
                0x192231,
              );
              placed(
                stop - m + 5.81,
                lamp * 0.48,
                5.55,
                0.397,
                0.397,
                0.058,
                0x101827,
              );
            }
            placed(stop - m + 6, -5, 1.2, 0.24, 0.45, 0.26, 0x696b62);
            for (let j = -1; j <= 1; j++)
              placed(
                stop - m + 5.8,
                j * 0.48,
                5.55,
                0.32,
                0.32,
                0.1,
                j === -1 ? 0x43eeaa : 0x56616c,
              );
          }
    start(m, local);
    let arch = end + 1;
    sign.visible = arch - m < 145 && arch >= m - 3;
    if (sign.visible) {
      let z = arch - m,
        [x, f, r] = local(z);
      sign.position.set(x, 5.45, -f);
      sign.rotation.y = r;
      for (let s of [-1, 1]) placed(z, s * 6.7, 2.7, 0.66, 5.4, 0.7, 0xe33826);
    }
    const contacts = motionFrame(t, m);
    const runnersReady = people(m, t, local, end, phase, contacts),
      spectatorsReady = crowd(m, phase / 8.8, local, end, contacts);
    contacts.solve();
    runnersReady();
    spectatorsReady();
    contacts.dress();
    for (const b of [cube, leaf]) {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    }
    document
      .querySelector("main")
      .classList.toggle("studying", views.get(m)?.yaw === yaw && !high);
    const front = m === 0 && yaw === 1.38;
    const pov = !high && !front && Math.abs(yaw) < 0.45;
    const motion = pov && !stable ? 1 - lift : 0;
    const turn = locate.bearing(m + 8) - locate.bearing(m);
    const bank = Math.atan2(Math.sin(turn), Math.cos(turn));
    camera.fov = front ? 82 : pov && !stable ? 78 : 69;
    if (pov && m < 42) {
      const f = Math.min(1, Math.max(0, (m - 8) / 34));
      camera.fov = T.MathUtils.lerp(
        camera.aspect < 1 ? 85 : 56,
        camera.fov,
        f * f * (3 - 2 * f),
      );
    }
    camera.updateProjectionMatrix();
    camera.position.set(
      motion * 0.033 * Math.sin(phase),
      front
        ? 15
        : high
          ? 18
          : shopView
            ? 2.8
            : 1.68 + motion * 0.026 * Math.sin(phase * 2),
      high ? 7 : 0,
    );
    camera.rotation.set(
      front
        ? 0.02
        : high
          ? -0.55
          : shopView
            ? m === 729
              ? 0.42
              : -0.03
            : m === 1381 && yaw === 0.866
              ? 0.12
              : m === 612 && yaw === -1.74
                ? 0.47
                : Math.abs(yaw) > 0.8
                  ? 0.29
                  : -0.015 + motion * 0.006 * Math.sin(phase * 2) - 0.1 * lift,
      yaw + motion * (0.008 * Math.sin(phase) - bank * 0.11),
      motion * (0.013 * Math.cos(phase) - 0.046 * bank),
      "YXZ",
    );
    if (inspected != null && !high) {
      locate.inspect(inspected, renderer, camera.aspect, bearing - yaw);
      return;
    }
    const view = views.get(m);
    if (view && view.yaw === yaw && !high) {
      view.render(renderer, camera);
      return;
    }
    renderer.render(city, camera);
    if (pov && ((m > 2 && !stable) || lift > 0))
      arms(camera.aspect, phase, lift, metrics, sun);
  };
}
