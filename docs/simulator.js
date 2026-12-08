const states = ["STOPPED", "STARTING", "RUNNING", "STOPPING", "TRIPPED"];
const commandNames = { 1: "Start", 2: "Stop", 3: "Reset" };
const replaySteps = [
  { time: 0, flags: 6, command: 0, message: "All permissives healthy." },
  { time: 150, flags: 6, command: 1 },
  { time: 1650, flags: 6, command: 0, message: "Startup delay elapsed." },
  { time: 2300, flags: 7, command: 0, message: "E-stop pressed. Trip latched." },
  { time: 2750, flags: 7, command: 3 },
  { time: 3200, flags: 6, command: 0, message: "E-stop released. Trip stays latched." },
  { time: 3750, flags: 6, command: 3, message: "Reset accepted. A separate Start is required." },
];

const replay = document.querySelector("#replay");
const panel = document.querySelector("#panel-inputs");
const inputs = [...panel.querySelectorAll("[data-bit]")];
const motorState = document.querySelector("#motor-state");
const card = document.querySelector("#state-card");
const sequence = document.querySelector("#sequence");
const inputWord = document.querySelector("#input-word");
const message = document.querySelector("#sim-message");
const log = document.querySelector("#event-log");

function timestamp(ms) {
  return (ms / 1000).toFixed(2) + " s";
}

function record(ms, state, text, alarm) {
  message.textContent = text;
  message.dataset.level = alarm ? "alarm" : "info";
  const row = log.insertRow(0);
  row.dataset.level = message.dataset.level;
  for (const value of [timestamp(ms), state, text]) row.insertCell().textContent = value;
  if (log.rows.length > 18) log.deleteRow(18);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function startSimulator() {
  const { default: loadController } = await import("./controller.mjs");
  const controller = await loadController();
  let started = performance.now();
  let offset = 0;
  let runningReplay = false;
  let previousState;

  const currentTime = () => Math.floor(performance.now() - started + offset);
  const currentInputs = () => inputs.reduce((flags, input) => flags | (input.checked ? Number(input.dataset.bit) : 0), 0);

  function scan(time, flags, command = 0, detail) {
    const exception = controller._sim_step(time, flags, command);
    const state = states[controller._sim_register(0)];
    const word = controller._sim_register(3);
    const count = controller._sim_register(1) * 65536 + controller._sim_register(2);

    motorState.textContent = state;
    card.dataset.state = state.toLowerCase();
    sequence.textContent = String(count);
    inputWord.textContent = "0x" + word.toString(16).toUpperCase().padStart(4, "0");

    if (exception) {
      const reason = command === 3 && (word & 1) ? " while E-stop is active" : "";
      const code = exception.toString(16).toUpperCase().padStart(2, "0");
      detail = commandNames[command] + " rejected" + reason + " (FC06 exception 0x" + code + ").";
    } else if (command && !detail) {
      detail = commandNames[command] + " write accepted.";
    }
    if (detail || state !== previousState) {
      record(time, state, detail ?? "Controller changed state.", Boolean(exception) || state === "TRIPPED");
    }
    previousState = state;
  }

  panel.addEventListener("change", (event) => {
    const input = event.target;
    if (input.matches("[data-bit]")) {
      scan(currentTime(), currentInputs(), 0, input.checked ? input.dataset.set : input.dataset.clear);
    }
  });
  panel.addEventListener("click", (event) => {
    const action = event.target.dataset.action;
    if (action) scan(currentTime(), currentInputs(), Number(action));
  });

  replay.addEventListener("click", async () => {
    runningReplay = true;
    panel.disabled = true;
    replay.disabled = true;
    controller._sim_reset();
    log.replaceChildren();

    let last = 0;
    for (const step of replaySteps) {
      if (step.time > last) await sleep(step.time - last);
      for (const input of inputs) input.checked = Boolean(step.flags & Number(input.dataset.bit));
      scan(step.time, step.flags, step.command, step.message);
      last = step.time;
    }

    offset = last;
    started = performance.now();
    runningReplay = false;
    panel.disabled = false;
    replay.disabled = false;
    if (document.activeElement === document.body) replay.focus();
  });

  scan(0, currentInputs(), 0, "All permissives healthy.");
  panel.disabled = false;
  replay.disabled = false;
  setInterval(() => {
    if (!runningReplay) scan(currentTime(), currentInputs());
  }, 100);
}

startSimulator().catch((error) => {
  motorState.textContent = "Unavailable";
  message.textContent = "The simulation could not start. The terminal recording is available below.";
  console.error("Could not start WebAssembly controller", error);
});
