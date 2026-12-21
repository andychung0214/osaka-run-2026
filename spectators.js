import { athletes, cheeringBones } from "./athletes";
import { wavingPose } from "./motion";
import { footShadows } from "./anatomy";
import * as T from "three";
import { spans } from "./crossings";
export function spectators(city) {
  const nearby = athletes(city, 10);
  const shade = footShadows(city);
  const batch = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 9),
    new T.MeshStandardMaterial({ roughness: 0.83 }),
    10500,
  );
  batch.frustumCulled = false;
  batch.castShadow = true;
  batch.receiveShadow = true;
  city.add(batch);
  const obj = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0);
  const palette = [
    0x1d3249, 0xb7322a, 0xcfa16c, 0xe6e5dc, 0x147678, 0x334964, 0xff8445,
  ];
  function fill(c) {
    obj.updateMatrix();
    batch.setMatrixAt(batch.count, obj.matrix);
    batch.setColorAt(batch.count++, color.set(c));
  }
  const banners = [
    "がんばれ！",
    "大阪へようこそ",
    "ファイト！",
    "あと少し！",
  ].map((word, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 144;
    const g = canvas.getContext("2d");
    g.fillStyle = ["#e94832", "#103355", "#007664", "#cf3957"][i];
    g.fillRect(0, 0, 512, 144);
    g.font = "bold 69px sans-serif";
    g.fillStyle = "white";
    g.textAlign = "center";
    g.fillText(word, 256, 99, 481);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  });
  const phones = new T.InstancedMesh(
    new T.BoxGeometry(0.165, 0.083, 0.015),
    new T.MeshStandardMaterial({ color: 0x171f27 }),
    100,
  );
  phones.frustumCulled = false;
  city.add(phones);
  const signs = Array.from({ length: 18 }, () => {
    const sign = new T.Mesh(new T.PlaneGeometry(1.46, 0.41), banners[0]);
    city.add(sign);
    return sign;
  });
  const rand = (i) => Math.abs(Math.sin(i * 47.27) * 27361) % 1;
  return (m, t, local, end, contacts) => {
    const entries = [];
    nearby.reset();
    phones.count = batch.count = 0;
    shade.reset();
    let flags = 0,
      count = 0,
      detailedCount = 0;
    for (let i = Math.floor(m) - 9; i < m + 95; i++) {
      if (
        i < 0 ||
        i > end + 34 ||
        spans.some(([a, b]) => i > a - 4 && i < b + 4)
      )
        continue;
      for (const side of [-1, 1]) {
        const seed = i * 7 + side;
        const volunteer = i > end;
        if (volunteer && (i - Math.floor(end)) % 5 !== 0) continue;
        if (
          !volunteer &&
          (rand(seed) > (i < 90 ? 0.78 : i < 2000 ? 0.5 : 0.36) ||
            (i % 100 < 12 && i > 90))
        )
          continue;

        const lateral = volunteer
          ? side * 6.83
          : side * ((i < 48 ? 5.98 : 4.25) + rand(seed + 2) * 0.85);
        if (!volunteer && local.space && !local.space(i, lateral, 0.52))
          continue;
        const origin = local(i - m, lateral);
        const height = 0.89 + 0.18 * rand(seed + 5);

        const angle = origin[2];
        const a =
          angle -
          side * (1.15 + 0.23 * Math.tanh((m - i + 3) * 0.3)) +
          0.09 * Math.sin(t * 1.4 + seed);
        const style = volunteer ? 1 : Math.floor(rand(seed + 13) * 5),
          clap = style === 1 || style === 4,
          relaxed = style === 3;
        const flag = !volunteer && i % 13 === 0 && flags < signs.length;
        if (flag) flags++;
        const filming = !volunteer && !flag && rand(seed + 36) < 0.21,
          level = 1.545 + 0.018 * Math.sin(seed + t * 2);
        const motion = wavingPose(seed + t * (2.8 + rand(seed) * 0.9)),
          beat = seed + t * (2.6 + rand(seed + 8) * 2.1),
          sway = (filming ? 0.006 : 0.028) * Math.sin(beat),
          bounce = (relaxed || filming ? 0.004 : 0.015) * Math.cos(beat * 2),
          arms = {},
          volumes = [];
        const localPoint = (...p) => new T.Vector3(...p);
        for (const j of [-1, 1]) {
          const prefix = j === 1 ? "r" : "l",
            base = motion(prefix + "clavicle");
          function arm(name) {
            const [x, y, z] = motion(prefix + name);
            return localPoint(
              0.185 * j + x - base[0],
              1.38 + y - base[1],
              z - base[2],
            );
          }
          const elbow = filming
            ? localPoint(0.224 * j, 1.315, 0.235)
            : flag
              ? localPoint(0.31 * j, 1.63, 0.12)
              : clap
                ? localPoint(0.25 * j, 1.15, 0.19)
                : relaxed
                  ? localPoint(0.26 * j, 1.09, 0.05)
                  : arm("humerus");
          const hand = filming
            ? localPoint(0.084 * j, level, 0.36)
            : flag
              ? localPoint(j * 0.4, 1.96, 0.21)
              : clap
                ? localPoint(
                    j *
                      (0.057 +
                        0.115 *
                          Math.abs(
                            Math.sin(t * (5.1 + 1.9 * rand(seed + 9)) + seed),
                          )),
                    1.343 + 0.026 * Math.sin(seed + t * 2.8) + 0.009 * j,
                    0.36 + 0.017 * Math.cos(seed + t * 3.6),
                  )
                : relaxed
                  ? localPoint(0.21 * j, 0.89, 0.16)
                  : arm("hand");

          for (const joint of [elbow, hand]) {
            joint.x += sway;
            joint.y += bounce;
          }

          // Turn both wrists toward one another when applauding. Extrapolating
          // the elbows through the wrists would drive fingers across the other hand.
          const tip = filming
            ? hand.clone().add(localPoint(-0.008 * j, 0.056, 0.002))
            : clap && !flag
              ? hand.clone().add(localPoint(-0.023 * j, 0.084, 0.041))
              : hand.clone().lerp(elbow, -0.25);
          arms[j] = [elbow, hand, tip];
          if (i - m < 22)
            for (const p of [
              elbow,
              hand,
              tip,
              elbow.clone().lerp(hand, 0.33),
              elbow.clone().lerp(hand, 0.67),
              elbow.clone().lerp(localPoint(0.168 * j, 1.36, 0), 0.5),
            ])
              volumes.push([p.x, -p.z, 0.072, p.y - 0.074, p.y + 0.074]);
        }
        entries.push({
          i,
          side,
          seed,
          arms,
          sway,
          bounce,
          style,
          clap,
          relaxed,
          level,
          filming,
          flag,
          a,
          actor: contacts.add(
            [origin[0], origin[1], a],
            height,
            true,
            null,
            "s" + seed,
            volumes,
          ),
        });
      }
    }
    return () => {
      for (const {
        i,
        side,
        seed,
        actor,
        arms,
        sway,
        bounce,
        style,
        clap,
        relaxed,
        level,
        filming,
        flag,
        a,
      } of entries) {
        const { x, z, size: height } = actor;
        const c = Math.cos(a),
          s = Math.sin(a),
          coat =
            i > end
              ? 0x007b73
              : palette[Math.floor(rand(seed + 4) * palette.length)];

        // Turn the face and its accessories together, keeping phones and hands fixed.
        const yawError = Math.atan2(-x, z) - a;
        const glance = filming
          ? 0
          : T.MathUtils.clamp(
              Math.atan2(Math.sin(yawError), Math.cos(yawError)),
              -0.52,
              0.52,
            ) *
            (0.68 + 0.18 * Math.sin(seed + 1.65 * t));
        const cg = Math.cos(glance),
          sg = Math.sin(glance);
        const point = (u, h, v = 0, posed = false) => {
          if (!posed) {
            if (h >= 1.48 && h < 1.9 && v < 0.26)
              [u, v] = [u * cg + v * sg, -u * sg + v * cg];
            if (h >= 1.48 && h < 1.9 && v < 0.26) h -= 0.023;
            const f = T.MathUtils.smoothstep(h, 0.85, 1.36);
            u += f * sway;
            h += f * bounce;
          }
          return new T.Vector3(
            x + height * (u * c + v * s),
            h * height,
            -z + height * (-u * s + v * c),
          );
        };
        function oval(p, w, h, d, col) {
          obj.position.copy(p);
          obj.rotation.set(
            0,
            a + (p.y / height > 1.45 && p.y / height < 1.9 ? glance : 0),
            0,
          );
          obj.scale.set(w * height, h * height, d * height);
          fill(col);
        }
        function limb(a, b, r, col) {
          obj.position.lerpVectors(a, b, 0.5);
          obj.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
          obj.scale.set(r, a.distanceTo(b) * 0.59, r);
          fill(col);
        }
        const skin = [0xd69973, 0xe5b18c, 0xb97652, 0xe1a885][
          Math.floor(rand(seed + 12) * 4)
        ];
        const hair = [0x272020, 0x2c201d, 0x563326, 0x756864][
          Math.floor(rand(seed + 1) * 4)
        ];
        shade.add(x, -z, 0.8, 0.61, a);
        const near = Math.abs(i - m) < 32;
        const detailed = i - m >= 2 && i - m < 13 && detailedCount < 10;
        if (!detailed) {
          oval(point(0, 1.12), 0.2 + rand(seed) * 0.04, 0.404, 0.161, coat);
          oval(point(0, 1.61), 0.111, 0.139, 0.109, skin);
          oval(point(0, 1.56, 0.021), 0.088, 0.089, 0.091, skin);
          oval(point(0, 1.69, -0.02), 0.128, 0.106, 0.125, hair);
          oval(point(0, 1.48), 0.083, 0.087, 0.078, skin);
          if (near) {
            oval(point(0, 1.31), 0.258, 0.17, 0.149, coat);
            oval(point(0, 0.9), 0.205, 0.167, 0.148, coat);
            for (const side of [-1, 1]) {
              limb(
                point(0.065 * side, 1.64, 0.099),
                point(0.026 * side, 1.646, 0.109),
                0.006,
                hair,
              );
              limb(
                point(0.11 * side, 1.38, 0.115),
                point(0.039 * side, 1.29, 0.157),
                0.015,
                0xe9dbbd,
              );
              if (style === 3) {
                oval(
                  point(0.049 * side, 1.62, 0.11),
                  0.043,
                  0.033,
                  0.012,
                  0x302f34,
                );
              }
            }
            if (style === 3)
              limb(
                point(-0.035, 1.62, 0.11),
                point(0.035, 1.62, 0.11),
                0.006,
                0x302f34,
              );
            if (style === 0)
              for (let k = 0; k < 4; k++)
                oval(point(0, 0.95 + 0.087 * k), 0.214, 0.078, 0.164, coat);

            for (const j of [-1, 1]) {
              oval(
                point(j * 0.045, 1.626, 0.103),
                0.012,
                0.009,
                0.009,
                0x2d201b,
              );
              oval(point(j * 0.116, 1.6, 0.007), 0.019, 0.033, 0.024, skin);
              if (style === 2)
                oval(point(j * 0.1, 1.55, -0.044), 0.054, 0.159, 0.092, hair);
            }
            oval(point(0, 1.608, 0.106), 0.013, 0.036, 0.016, skin);
            oval(point(0, 1.593, 0.119), 0.016, 0.013, 0.014, skin);
            oval(point(0, 1.558, 0.105), 0.028, 0.012, 0.009, 0x783d33);
            if (style === 1)
              oval(point(0, 1.74, 0.045), 0.14, 0.079, 0.173, coat);
            if (style === 3)
              oval(point(0, 1.465, 0), 0.2, 0.056, 0.177, 0xfae1ab);
            if (style === 4)
              oval(point(0, 1.675, -0.15), 0.083, 0.095, 0.078, hair);
            limb(point(0, 0.89, 0.154), point(0, 1.37, 0.154), 0.009, 0xeee7df);
          }
        }
        if (filming) {
          obj.position.copy(point(0, level, 0.36));
          obj.rotation.set(0, a, 0);
          obj.scale.setScalar(1);
          obj.updateMatrix();
          phones.setMatrixAt(phones.count++, obj.matrix);
          oval(
            point(0.053, level + 0.017, 0.369),
            0.012,
            0.012,
            0.004,
            0x637991,
          );
        }

        for (let j of [-1, 1]) {
          if (!detailed) {
            const knee = point(j * 0.123, 0.468, 0.045);
            limb(point(0.103 * j, 0.86), knee, 0.09, 0x263343);
            limb(knee, point(0.132 * j, 0.08), 0.071, 0x263343);
            oval(point(0.132 * j, 0.055, 0.034), 0.096, 0.061, 0.125, 0x292632);
          }
          if (detailed) continue;
          const [elbow, hand] = arms[j]
            .slice(0, 2)
            .map((p) => point(p.x, p.y, p.z, true));
          limb(point(0.164 * j, 1.38), elbow, 0.077, coat);
          limb(elbow, hand, 0.064, coat);
          oval(hand, 0.043, 0.065, 0.033, skin);
          if (j === 1 && i - m < 22 && !filming && !clap && !relaxed && !flag)
            for (let n = -1; n <= 2; n++)
              oval(
                hand
                  .clone()
                  .add(
                    new T.Vector3(
                      c * (n - 0.5) * 0.018,
                      0.066,
                      -s * (n - 0.5) * 0.018,
                    ),
                  ),
                0.009,
                0.043 - 0.005 * Math.abs(n),
                0.01,
                skin,
              );
        }
        if (detailed) {
          nearby.draw(
            seed,
            x,
            -z,
            a,
            height,
            coat,
            0x263343,
            0x313539,
            cheeringBones(arms, sway, bounce, glance),
            t,
            true,
            actor,
          );
          for (const j of [-1, 1]) {
            const [elbow, hand] = arms[j];
            const at = (f) => {
              const p = elbow.clone().lerp(hand, f);
              return point(p.x, p.y, p.z, true);
            };
            // Knit cuffs stop at the wrist, including while applauding.
            limb(at(0.21), at(0.85), 0.058 * height, coat);
            limb(
              at(0.77),
              at(0.965),
              0.052 * height,
              style === 1 ? 0xeeeeea : 0x343540,
            );
          }
          oval(point(0, 1.618, -0.002), 0.098, 0.084, 0.11, hair);
          // Offset the fringe and temples to break the symmetric silhouette.
          const part = seed % 2 ? -1 : 1;
          oval(point(0.039 * part, 1.624, 0.061), 0.057, 0.035, 0.049, hair);
          for (const j of [-1, 1]) {
            oval(point(j * 0.078, 1.581, 0.032), 0.016, 0.033, 0.039, hair);
            if (style === 4)
              limb(
                point(j * 0.066, 1.564, 0.136),
                point(j * 0.087, 1.564, 0.013),
                0.003,
                0x302622,
              );
            if (style === 2)
              oval(point(j * 0.079, 1.532, -0.029), 0.033, 0.119, 0.072, hair);
            if (style === 4)
              oval(
                point(j * 0.036, 1.56, 0.136),
                0.032,
                0.022,
                0.009,
                0x28333b,
              );
          }
          const cheer = Math.max(0, Math.sin(t * 5 + seed));
          if (cheer > 0.32 && !filming && !relaxed) {
            oval(point(0, 1.501, 0.145), 0.016, 0.006 * cheer, 0.003, 0x491f20);
            oval(
              point(0, 1.504, 0.148),
              0.013,
              0.0025 * cheer,
              0.0018,
              0xe3dccc,
            );
          }
          oval(
            point(0, 1.498, 0.137),
            0.022,
            0.005 + 0.006 * Math.max(0, Math.sin(t * 5 + seed)),
            0.007,
            0x813e37,
          );
          if (style === 1) {
            oval(point(0, 1.644, 0.015), 0.108, 0.074, 0.128, coat);
            oval(point(0, 1.615, 0.119), 0.094, 0.009, 0.092, coat);
          }
          if (style === 0 || style === 2) {
            for (const j of [-1, 1]) {
              limb(
                point(j * 0.078, 1.386, 0.06),
                point(j * 0.043, 1.19, 0.147),
                0.008,
                0xeee8d1,
              );
              oval(
                point(j * 0.043, 1.186, 0.148),
                0.009,
                0.014,
                0.009,
                0x253443,
              );
            }
          }
          if (style === 3 || style === 4) {
            oval(point(0, 1.406, 0.014), 0.126, 0.048, 0.121, 0xe5cba1);
            limb(
              point(0.05, 1.402, 0.111),
              point(0.095, 1.177, 0.153),
              0.036,
              0xcaa26c,
            );
          }
          if (style === 4)
            limb(
              point(-0.014, 1.562, 0.139),
              point(0.014, 1.562, 0.139),
              0.003,
              0x2a2421,
            );
          if (style === 0 || style === 2)
            oval(point(0, 1.598, -0.086), 0.088, 0.103, 0.055, hair);
          detailedCount++;
        }
        if (flag) {
          const sign = signs[count++];
          sign.visible = true;
          sign.position.copy(point(0, 2.09, 0.21));
          sign.rotation.set(
            0.035 * Math.cos(seed + t * 4),
            a,
            0.04 * Math.sin(t * 3 + seed),
            "YXZ",
          );
          sign.material = banners[i > end - 1100 ? 3 : i % 3];
        }
      }
      for (; count < signs.length; count++) signs[count].visible = false;
      phones.instanceMatrix.needsUpdate = true;
      shade.finish();
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    };
  };
}
