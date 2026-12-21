import { DefaultLoadingManager } from "three";
import water from "./water.json";
import blocks from "./city.json";
import roofs from "./roofs.json";
import models from "./lod2.json";
import places from "./places.json";
import { registerPhotos, views } from "./survey";
import shops from "./shops.json";
import streetData from "./streets.json";
import { ambience } from "./audio";
import { spans } from "./crossings";
import "@angular/compiler";
import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { MatButtonModule } from "@angular/material/button";
import route from "./route.json";
import { scene } from "./scene";
import template from "./player.html";
class Player {
  ngAfterViewInit() {
    start();
  }
}
Component({
  selector: "race-app",
  standalone: true,
  imports: [MatButtonModule],
  template,
})(Player);
if (!globalThis.__raceProbe) bootstrapApplication(Player);
function start() {
  const $ = (id) => document.getElementById(id),
    last = route.at(-1)[0],
    lo = globalThis.segmentStart || 0,
    hi = Math.min(last, lo ? lo + 2000 : globalThis.segmentEnd || last);
  const clamp = (m) => Math.max(lo, Math.min(hi, m)),
    idx = (m) => Math.min(route.length - 2, Math.floor(m / 50));
  function value(m, k) {
    let i = idx(m),
      a = route[i],
      b = route[i + 1];
    return a[k] + ((b[k] - a[k]) * (m - a[0])) / (b[0] - a[0]);
  }
  const landmark = $("landmark");
  if (hi < last) $("done").textContent = "已完成本賽段";
  const sound = ambience($("sound"));
  for (const [a, b, name] of spans)
    landmark.add(
      new Option(
        name || (a / 1000).toFixed(2) + " km 橋面",
        Math.max(0, a - 22),
      ),
    );
  const directions = new Map([
    [642, 0],
    [612, -1.74],
    [1381, 0.866],
  ]);
  landmark.add(new Option("寝屋川橋東詰 · 天橋", 642));
  for (const [at, name, angle] of streetData[1]) {
    if (directions.has(at)) continue;
    directions.set(at, angle);
    landmark.add(new Option((at / 1000).toFixed(2) + " · " + name, at));
  }
  landmark.add(new Option("都島消防署東野田出張所", 1381));
  landmark.add(new Option("日本経済新聞社 · 河岸", 612));
  landmark.add(new Option("片町 · 實景外牆", 716));
  landmark.add(new Option("銀橋 · 鋼拱近景", 1860));
  landmark.add(new Option("片町 · 歷史招牌（約 775 m）", 729));
  const shopViews = new Map([
    [729, 0.54],
    [1151, 1.47],
    [1651, -1.43],
    [716, -1.45],
    [765, 1.35],
    [792, 1.47],
  ]);
  for (const i of [27, 28, 37, 40, 59, 61]) {
    const [at, x, y] = shops[i];
    const az = Math.atan2(
      (value(at + 10, 2) - value(at - 7, 2)) * 91400,
      (value(at + 10, 1) - value(at - 7, 1)) * 111200,
    );
    shopViews.set(
      at,
      az -
        Math.atan2(
          x - (value(at, 2) - route[0][2]) * 91400,
          y - (value(at, 1) - route[0][1]) * 111200,
        ),
    );
    landmark.add(
      new Option(
        (at / 1000).toFixed(3) +
          " · " +
          (i === 37 ? "メゾン天満橋" : places[0][i][2]),
        at,
      ),
    );
  }
  for (let start = 0; start < last; start += 2000) {
    const site = shops.find(([m, u, v], id) => {
      if (!places[0][id]) return false;
      if (
        m <= start + 20 ||
        m >= start + 1980 ||
        m === 765 ||
        m === 792 ||
        directions.has(m)
      )
        return false;
      const d = Math.hypot(
        u - (value(m, 2) - route[0][2]) * 91400,
        v - (value(m, 1) - route[0][1]) * 111200,
      );
      return d > 5 && d < 22;
    });
    if (!site) continue;
    const [m, u, v] = site,
      dx = u - (value(m, 2) - route[0][2]) * 91400,
      dy = v - (value(m, 1) - route[0][1]) * 111200;
    const az = Math.atan2(
      (value(m + 10, 2) - value(m - 7, 2)) * 91400,
      (value(m + 10, 1) - value(m - 7, 1)) * 111200,
    );
    shopViews.set(m, az - Math.atan2(dx, dy));
    landmark.add(new Option((m / 1000).toFixed(2) + " · 日文招牌", m));
  }
  if (location.protocol === "file:")
    $("inventory").href =
      "https://andychung0214.github.io/osaka-run-2026/survey.csv";
  registerPhotos(landmark, lo, hi, (at) => {
    landmark.value = at;
    landmark.onchange();
  });
  const options = [...landmark.options]
    .slice(1)
    .sort((a, b) => +a.value - +b.value);
  for (const opt of options) landmark.append(opt);
  for (const o of [...landmark.options])
    if (o.value !== "" && (+o.value < lo || +o.value >= hi)) o.remove();
  const seen = new Set();
  for (const o of [...landmark.options]) {
    if (seen.has(o.value)) o.remove();
    seen.add(o.value);
  }
  landmark.hidden = landmark.options.length < 2;
  const seconds = (m) => value(m, 6),
    fmt = (s) => new Date(Math.round(s) * 1000).toISOString().slice(11, 19),
    km = (m) => (m / 1000).toFixed(3);
  let m = lo,
    playing = false,
    then = 0,
    high = false,
    weather = 0,
    yaw = 0,
    drag,
    scrubbing;
  const seek = $("seek"),
    rate = $("rate"),
    section = $("section"),
    world = $("world");
  seek.min = lo;
  seek.max = hi;
  for (let n of [1, 2, 4, 8, 16, 32, 64, 128])
    rate.add(new Option(n + "×", n, false, n === 4));
  for (let x = 0; x < last; x += 2000) {
    let y = Math.min(last, x + 2000),
      label = x / 1000 + " – " + (y === last ? km(y) : y / 1000) + " km";
    if (x >= lo && x < hi) section.add(new Option(label, x));
    $("splits").innerHTML +=
      "<div>" + label.padEnd(17) + fmt(seconds(y) - seconds(x)) + "</div>";
  }
  const xs = route.map((r) => r[2] * 91400),
    ys = route.map((r) => -r[1] * 111200),
    minX = Math.min(...xs),
    minY = Math.min(...ys),
    points = route.map((r, i) => [xs[i] - minX, ys[i] - minY]);
  $("map").setAttribute(
    "viewBox",
    [
      -450,
      -450,
      Math.max(...xs) - minX + 900,
      Math.max(...ys) - minY + 900,
    ].join(" "),
  );
  $("map").innerHTML =
    '<polyline fill="none" stroke="#effaff" stroke-width="125" points="' +
    points.join(" ") +
    '"/><polyline id="trail" fill="none" stroke="#39bd81" stroke-width="145"/><circle id="dot" r="260" fill="#1d9962" stroke="white" stroke-width="92"/>';
  const map = $("map"),
    fullBox = map.getAttribute("viewBox");
  const pathFor = (ring) =>
    "M" +
    ring
      .map(
        ([u, v]) =>
          Math.round(points[0][0] + u) + "," + Math.round(points[0][1] - v),
      )
      .join("L") +
    "Z";
  map.insertAdjacentHTML(
    "afterbegin",
    '<path fill="#225371" d="' +
      water.map(pathFor).join("") +
      '"/><path id="blocks" fill="#607388" opacity=".38"/>',
  );
  let detailed = true,
    lastSegment;
  function updateMap() {
    const start = +section.value;
    if (lastSegment === start) return;
    lastSegment = start;
    const slice = points.slice(start / 50, start / 50 + 41);
    const xx = slice.map((p) => p[0]),
      yy = slice.map((p) => p[1]);
    const x = Math.min(...xx),
      y = Math.min(...yy),
      w = Math.max(...xx) - x,
      h = Math.max(...yy) - y;
    const scale = Math.max(w, h, 500);
    const paths = [];
    if (detailed)
      for (const [, height, p] of blocks) {
        const u = points[0][0] + p[0] / 10,
          v = points[0][1] - p[1] / 10;
        if (
          !height ||
          u < x - 400 ||
          u > x + w + 400 ||
          v < y - 400 ||
          v > y + h + 400
        )
          continue;
        const ring = [];
        for (let k = 0; k < p.length; k += 2)
          ring.push([p[k] / 10, p[k + 1] / 10]);
        paths.push(pathFor(ring));
      }
    $("blocks").setAttribute("d", paths.join(""));
    map
      .querySelector("polyline")
      .setAttribute("points", (detailed ? slice : points).join(" "));
    map.setAttribute(
      "viewBox",
      detailed
        ? [
            x - scale * 0.12,
            y - scale * 0.12,
            w + scale * 0.24,
            h + scale * 0.24,
          ].join(" ")
        : fullBox,
    );
    map
      .querySelector("polyline")
      .setAttribute("stroke-width", detailed ? scale * 0.015 : 125);
    $("trail").setAttribute("stroke-width", detailed ? scale * 0.023 : 145);
    $("dot").setAttribute("r", detailed ? scale * 0.041 : 260);
    $("dot").setAttribute("stroke-width", detailed ? scale * 0.012 : 92);
    $("mapMode").textContent = (detailed ? "賽段" : "全程") + " · N ↑";
    $("mapMode").setAttribute("aria-pressed", String(detailed));
  }
  $("mapMode").onclick = () => {
    detailed = !detailed;
    lastSegment = null;
    render();
  };
  const elev = route.map((r) => r[4]),
    base = Math.min(...elev);
  $("profile").innerHTML =
    '<polygon fill="#abbfd45c" points="0,40 ' +
    route
      .filter((r) => r[0] >= lo && r[0] <= hi)
      .map((r) => [
        (1000 * (r[0] - lo)) / (hi - lo),
        39 - (37 * (r[4] - base)) / (Math.max(...elev) - base),
      ])
      .join(" ") +
    ' 1000,40"/>';
  let inspection, dragYaw;
  let stable = matchMedia("(prefers-reduced-motion: reduce)").matches,
    watch = false,
    lift = 0,
    phase = 0,
    draw;
  function controls() {
    $("watch").textContent = watch ? "放下" : "看錶";
    $("steady").textContent = stable ? "穩定" : "廣角";
    $("watch").setAttribute("aria-pressed", String(watch));
    $("steady").setAttribute("aria-pressed", String(stable));
  }
  controls();
  $("watch").onclick = () => {
    inspection = null;
    $("reference").hidden = true;
    watch = !watch;
    high = false;
    yaw = 0;
    $("eye").textContent = "切換俯視";
    if (stable) lift = Number(watch);
    controls();
    render();
  };
  $("steady").onclick = () => {
    stable = !stable;
    if (stable) lift = Number(watch);
    controls();
    render();
  };
  function resetWatch() {
    watch = false;
    lift = 0;
    controls();
  }

  let initial = true;
  DefaultLoadingManager.onProgress = (_, loaded, total) => {
    if (initial)
      $("loading").textContent = "載入 3D 材質 " + loaded + " / " + total;
  };
  DefaultLoadingManager.onLoad = () => {
    if (!initial || !draw) return;
    initial = false;
    $("loading").textContent = "啟動 WebGL 3D 繪圖…";
    requestAnimationFrame(() => {
      render();
      requestAnimationFrame(() => {
        $("loading").hidden = true;
      });
    });
  };
  try {
    draw = scene(world, route, value, render);
  } catch (e) {
    console.warn(e);
    $("loading").textContent = "WebGL 無法啟動，顯示路線圖";
    world.style.background = "#28394c";
    world.append($("map"));
    $("map").style.height = "72%";
    document.querySelector("aside").hidden = true;
  }
  function render() {
    let i = idx(m),
      pos = [value(m, 2) * 91400 - minX, -value(m, 1) * 111200 - minY];
    $("dot").setAttribute("cx", pos[0]);
    $("dot").setAttribute("cy", pos[1]);
    $("trail").setAttribute(
      "points",
      points
        .slice(
          detailed ? Math.floor(Math.min(m, hi - 0.01) / 2000) * 40 : 0,
          i + 1,
        )
        .concat([pos])
        .join(" "),
    );
    seek.value = m;
    section.value = Math.floor((m === hi ? m - 0.01 : m) / 2000) * 2000;
    if (landmark.value !== "" && Math.abs(+landmark.value - m) > 0.005)
      landmark.value = "";
    $("progress").style.width = ((m - lo) / (hi - lo)) * 100 + "%";
    seek.setAttribute(
      "aria-valuetext",
      km(m) + " km · " + fmt(seconds(m) - seconds(lo)),
    );
    updateMap();
    let pace =
      (1000 * (route[i + 1][6] - route[i][6])) /
      (route[i + 1][0] - route[i][0]);
    $("km").innerHTML = km(m) + "<span> km</span>";
    $("pace").innerHTML =
      Math.floor(Math.round(pace) / 60) +
      ":" +
      String(Math.round(pace) % 60).padStart(2, "0") +
      "<span> /km</span>";
    $("alt").innerHTML = value(m, 4).toFixed(1) + "<span> m</span>";
    $("grade").textContent = value(m, 5).toFixed(1) + "%";
    $("time").textContent = fmt(seconds(m) - seconds(lo));
    $("end").textContent = km(hi) + " km　/　" + fmt(seconds(hi) - seconds(lo));
    $("play").textContent = playing
      ? "Ⅱ　暫停"
      : m === hi
        ? "↻　重新播放"
        : "▶　開始回放";
    $("play").setAttribute("aria-pressed", String(playing));
    const atEnd = m === hi && scrubbing === undefined;
    $("done").classList.toggle("finish", atEnd && hi === last);
    $("done").hidden = !atEnd;
    globalThis.RaceSegment?.sync(atEnd && hi < last ? $("done") : null);
    sound(playing && scrubbing === undefined, m, weather, 1000 / pace);
    draw?.(
      m,
      seconds(m),
      high,
      weather,
      yaw,
      stable,
      lift,
      [km(m), $("pace").firstChild.textContent, $("time").textContent],
      phase,
      shopViews.has(m) && yaw !== 0,
      inspection?.at === m && inspection.yaw === yaw ? inspection.index : null,
    );
  }
  function jump(x) {
    if (m !== clamp(x)) $("reference").hidden = true;
    m = clamp(x);
    then = performance.now();
    if (m === hi && scrubbing === undefined) playing = false;
    render();
  }
  function tick(now) {
    const dt = Math.max(0, Math.min(0.1, (now - then) / 1000));
    const moving = lift !== Number(watch);
    if (moving)
      lift = watch
        ? Math.min(1, lift + dt * 3.1)
        : Math.max(0, lift - dt * 3.1);
    if (playing && scrubbing === undefined && now > then) {
      phase += dt * (8.5 + Math.min(2, Math.log2(+rate.value) * 0.5));
      let t = seconds(m) + ((now - then) * rate.value) / 1000;
      let i = idx(m);
      while (i < route.length - 2 && route[i + 1][6] < t) i++;
      let a = route[i],
        b = route[i + 1];
      m =
        t >= seconds(hi)
          ? hi
          : a[0] + ((b[0] - a[0]) * (t - a[6])) / (b[6] - a[6]);
      if (m === hi) playing = false;
      render();
    } else if (moving) render();
    then = now;
    requestAnimationFrame(tick);
  }
  const roofList = $("roofList");
  for (const [i, b] of roofs.entries())
    if (b.at >= lo && b.at < hi)
      roofList.add(new Option((b.at / 1000).toFixed(3) + " km · " + b.name, i));
  $("roofPanel").hidden = !roofList.length;
  roofList.onchange = () => {
    $("roofLink").href = roofs[roofList.value].street;
  };
  if (roofList.length) roofList.onchange();
  $("roofRoad").onclick = $("roofView").onclick = (event) => {
    const { at, heading } = roofs[roofList.value];
    const az = Math.atan2(
      (value(at + 10, 2) - value(at - 7, 2)) * 91400,
      (value(at + 10, 1) - value(at - 7, 1)) * 111200,
    );
    yaw = az - (heading * Math.PI) / 180;
    inspection =
      event.currentTarget.id === "roofView"
        ? { at, yaw, index: -1 - Number(roofList.value) }
        : null;
    landmark.value = "";
    playing = high = false;
    resetWatch();
    $("eye").textContent = "切換俯視";
    $("reference").hidden = true;
    $("compare").close();
    jump(at);
  };
  const list = $("building");
  for (const [i, b] of models.entries())
    if (b.at >= lo && b.at < hi)
      list.add(
        new Option(
          (b.at / 1000).toFixed(3) +
            " km · " +
            b.label +
            " · " +
            Math.round(b.match * 100) +
            "%",
          i,
        ),
      );
  $("aerial").hidden = !list.length;
  list.onchange = () => {
    $("streetLink").href = models[list.value].street;
  };
  if (list.length) list.onchange();
  $("inspect").onclick = $("isolate").onclick = (event) => {
    const {
      at,
      center: [x, y],
    } = models[list.value];
    const az = Math.atan2(
      (value(at + 10, 2) - value(at - 7, 2)) * 91400,
      (value(at + 10, 1) - value(at - 7, 1)) * 111200,
    );
    yaw =
      az -
      Math.atan2(
        x - (value(at, 2) - route[0][2]) * 91400,
        y - (value(at, 1) - route[0][1]) * 111200,
      );
    inspection =
      event.currentTarget.id === "isolate"
        ? { at, yaw, index: +list.value }
        : null;
    landmark.value = "";
    playing = high = false;
    resetWatch();
    $("eye").textContent = "切換俯視";
    $("reference").hidden = true;
    $("compare").close();
    jump(at);
  };
  landmark.onchange = () => {
    inspection = null;
    if (landmark.value === "") {
      yaw = 0;
      $("reference").hidden = true;
      render();
      return;
    }
    playing = false;
    resetWatch();
    high = false;
    $("eye").textContent = "切換俯視";
    $("reference").hidden = true;
    const target = +landmark.value;
    yaw = views.has(target)
      ? views.get(target).yaw
      : shopViews.has(target)
        ? shopViews.get(target)
        : directions.has(target)
          ? directions.get(target)
          : target < 400
            ? 1.38
            : target === 1480
              ? -1.18
              : 0;
    jump(target);
  };
  $("play").onclick = () => {
    inspection = null;
    $("reference").hidden = true;
    yaw = 0;
    playing = !playing;
    jump(m === hi ? lo : m);
  };
  function navigate(target) {
    inspection = null;
    yaw = 0;
    $("reference").hidden = true;
    landmark.value = "";
    jump(target);
  }
  // Leave the native slider in charge of its thumb during pointer input.
  // Keep the play state, but don't advance the simulation under the finger.
  seek.onpointerdown = (event) => {
    if (event.isPrimary && event.button === 0) scrubbing = event.pointerId;
  };
  function finishSeek(event) {
    if (
      scrubbing === undefined ||
      (event.pointerId !== undefined && event.pointerId !== scrubbing)
    )
      return;
    scrubbing = undefined;
    then = performance.now();
    if (m === hi) playing = false;
    render();
  }
  window.addEventListener("pointerup", finishSeek, true);
  window.addEventListener("pointercancel", finishSeek, true);
  window.addEventListener("blur", finishSeek);
  seek.oninput = () => navigate(hi - seek.value < 0.02 ? hi : +seek.value);
  section.onchange = () => {
    playing = false;
    navigate(+section.value);
  };
  $("prev").onclick = () => navigate(m - 50);
  $("next").onclick = () => navigate(m + 50);
  $("eye").onclick = () => {
    inspection = null;
    $("reference").hidden = true;
    resetWatch();
    yaw = 0;
    high = !high;
    $("eye").textContent = high ? "回跑者視角" : "切換俯視";
    render();
  };
  $("sky").onclick = () => {
    weather = (weather + 1) % 3;
    $("sky").textContent = ["☀ 晴天", "☁ 陰天", "☾ 夕暮"][weather];
    render();
  };

  $("full").hidden = !document.fullscreenEnabled;
  $("full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $("full").title = "目前無法切換全螢幕";
    }
  };
  $("info").onclick = () => {
    playing = false;
    render();
    $("street").href =
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" +
      value(m, 1) +
      "," +
      value(m, 2) +
      "&heading=" +
      ((route[idx(m)][3] - (yaw * 180) / Math.PI + 720) % 360);
    document.querySelector("dialog").showModal();
  };
  $("closeInfo").onclick = () => document.querySelector("dialog").close();
  world.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    $("reference").hidden = true;
    resetWatch();
    dragYaw = yaw;
    drag = e.clientX;
    world.setPointerCapture(e.pointerId);
  };
  world.onpointermove = (e) => {
    if (e.isPrimary && drag != null) {
      if (inspection?.index < 0) return;
      yaw = dragYaw + (drag - e.clientX) * 0.005;
      if (inspection) inspection.yaw = yaw;
      render();
    }
  };
  world.onpointerup =
    world.onpointercancel =
    world.onlostpointercapture =
      (e) => {
        if (!e.isPrimary || drag == null) return;
        drag = null;
        if (!inspection) yaw = dragYaw;
        render();
      };
  document.onvisibilitychange = () => {
    if (document.hidden) {
      scrubbing = undefined;
      playing = false;
      render();
    }
  };
  document.onkeydown = (e) => {
    if (
      !e.repeat &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !document.querySelector("dialog[open]") &&
      !e.target.closest("select")
    ) {
      if (e.code === "KeyW") $("watch").click();
      if (e.code === "KeyB") $("steady").click();
    }
    if (
      e.code === "Space" &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.target.closest("button,select,input,dialog") &&
      !document.querySelector("dialog[open]")
    ) {
      e.preventDefault();
      if (!e.repeat) $("play").click();
    }
  };
  $("photos").addEventListener("click", () => {
    playing = false;
    render();
  });
  document.onfullscreenchange = () => {
    $("full").setAttribute(
      "aria-label",
      document.fullscreenElement ? "離開全螢幕" : "全螢幕",
    );
    $("full").textContent = document.fullscreenElement ? "↙" : "⛶";
    render();
  };
  window.onresize = render;
  render();
  requestAnimationFrame(tick);
}
