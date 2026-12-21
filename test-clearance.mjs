import assert from "node:assert/strict";
import { clearance } from "./clearance.mjs";
const clear = clearance([
  ["", 21, [185, -15, 220, -15, 220, 15, 200, 15, 200, 0, 185, 0, 185, -15]],
  ["", 0, [0, 0, 160, 0, 160, 20, 0, 20]],
]);
assert(clear(10, 1, 0.35));
assert(!clear(20.1, 0.5, 0.35));
assert(!clear(19.92, 0.9, 0.22));
assert(clear(19, 0.8, 0.5));
assert(!clear(18.4, 0.1, 0.2));
assert(!clear(22.21, -0.5, 0.3));
assert(clear(22.4, -0.5, 0.3));
console.log(
  "Building edge, corner, concave polygon and road clearances passed",
);
