import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const path = pathToFileURL(resolve(process.argv[2] ?? "_site/controller.mjs"));
const { default: loadController } = await import(path.href);
const { _sim_reset: reset, _sim_step: step, _sim_register: register } = await loadController();

reset();
const states = (state, sequence, inputs) => {
  assert.deepEqual([0, 1, 2, 3].map(register), [state, 0, sequence, inputs]);
};
assert.equal(step(0, 6, 1), 0);
states(1, 1, 6);
step(1499, 6, 0);
states(1, 1, 6);
step(1500, 6, 0);
states(2, 2, 6);
step(2350, 7, 0);
states(4, 3, 7);
assert.equal(step(2600, 7, 3), 4);
states(4, 3, 7);
step(2900, 6, 0);
states(4, 3, 6);
assert.equal(step(3300, 6, 3), 0);
states(0, 4, 6);
step(5000, 6, 0);
states(0, 4, 6);
assert.equal(step(5200, 6, 1), 0);
step(6700, 6, 0);
states(2, 6, 6);
assert.equal(step(6800, 6, 2), 0);
states(3, 7, 6);
step(7600, 6, 0);
states(0, 8, 6);
console.log("Wasm motor states, Modbus registers and reset interlocks verified.");
