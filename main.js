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
  const landmark = $("landmark");
  const sound = ambience($("sound"));
  for (const [a, b, name] of spans)
    landmark.add(
      new Option(
        name || (a / 1000).toFixed(2) + " km 橋面",
        Math.max(0, a - 22),
      ),
    );
  const directions = new Map();
  for (const [at, name, angle] of streetData[1]) {
    if (directions.has(at)) continue;
    directions.set(at, angle);
    landmark.add(new Option((at / 1000).toFixed(2) + " · " + name, at));
  }
  landmark.add(new Option("銀橋 · 鋼拱近景", 1860));
  const options = [...landmark.options]
    .slice(1)
    .sort((a, b) => +a.value - +b.value);
  for (const opt of options) landmark.append(opt);
  for (const o of [...landmark.options])
    if (o.value !== "" && (+o.value < lo || +o.value >= hi)) o.remove();
  landmark.hidden = landmark.options.length < 2;
  const clamp = (m) => Math.max(lo, Math.min(hi, m)),
    idx = (m) => Math.min(route.length - 2, Math.floor(m / 50));
  function value(m, k) {
    let i = idx(m),
      a = route[i],
      b = route[i + 1];
    return a[k] + ((b[k] - a[k]) * (m - a[0])) / (b[0] - a[0]);
  }
  const seconds = (m) => value(m, 6),
    fmt = (s) => new Date(Math.round(s) * 1000).toISOString().slice(11, 19),
    km = (m) => (m / 1000).toFixed(3);
  let m = lo,
    playing = false,
    then = 0,
    high = false,
    weather = 0,
    yaw = 0,
    drag;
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
    '"/><polyline id="trail" fill="none" stroke="#ff6044" stroke-width="145"/><circle id="dot" r="260" fill="#ff543e" stroke="white" stroke-width="92"/>';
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
  let draw;
  try {
    draw = scene(world, route, value);
  } catch (e) {
    console.warn(e);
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
        .slice(0, i + 1)
        .concat([pos])
        .join(" "),
    );
    seek.value = m;
    section.value = Math.floor((m === hi ? m - 0.01 : m) / 2000) * 2000;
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
    $("done").hidden = m !== hi;
    globalThis.RaceSegment?.sync(m === hi ? $("done") : null);
    sound(playing, m, weather, 1000 / pace);
    draw?.(m, seconds(m), high, weather, yaw);
  }
  function jump(x) {
    m = clamp(x);
    then = performance.now();
    if (m === hi) playing = false;
    render();
  }
  function tick(now) {
    if (playing && now > then) {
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
    }
    then = now;
    requestAnimationFrame(tick);
  }
  landmark.onchange = () => {
    if (landmark.value === "") return;
    playing = false;
    const target = +landmark.value;
    yaw = directions.has(target)
      ? directions.get(target)
      : target < 400
        ? 1.38
        : target === 1480
          ? -1.18
          : 0;
    jump(target);
    landmark.selectedIndex = 0;
  };
  $("play").onclick = () => {
    yaw = 0;
    playing = !playing;
    jump(m === hi ? lo : m);
  };
  seek.oninput = () => (
    (yaw = 0),
    jump(hi - seek.value < 0.02 ? hi : +seek.value)
  );
  section.onchange = () => {
    yaw = 0;
    jump(+section.value);
  };
  $("prev").onclick = () => jump(m - 50);
  $("next").onclick = () => jump(m + 50);
  $("eye").onclick = () => {
    high = !high;
    $("eye").textContent = high ? "回跑者視角" : "切換俯視";
    render();
  };
  $("sky").onclick = () => {
    weather = (weather + 1) % 3;
    $("sky").textContent = ["☀ 晴天", "☁ 陰天", "☾ 夕暮"][weather];
    render();
  };
  $("full").onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.();
  $("info").onclick = () => {
    playing = false;
    render();
    $("street").href =
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" +
      value(m, 1) +
      "," +
      value(m, 2) +
      "&heading=" +
      route[idx(m)][3];
    document.querySelector("dialog").showModal();
  };
  $("closeInfo").onclick = () => document.querySelector("dialog").close();
  world.onpointerdown = (e) => {
    drag = e.clientX;
    world.setPointerCapture(e.pointerId);
  };
  world.onpointermove = (e) => {
    if (drag != null) {
      yaw = (drag - e.clientX) * 0.005;
      render();
    }
  };
  world.onpointerup = world.onpointercancel = () => {
    drag = null;
    yaw = 0;
    render();
  };
  document.onvisibilitychange = () => {
    if (document.hidden) {
      playing = false;
      render();
    }
  };
  document.onkeydown = (e) => {
    if (
      e.code === "Space" &&
      !e.target.closest("button,select,input,dialog") &&
      !document.querySelector("dialog").open
    ) {
      e.preventDefault();
      $("play").click();
    }
  };
  window.onresize = render;
  render();
  requestAnimationFrame(tick);
}
