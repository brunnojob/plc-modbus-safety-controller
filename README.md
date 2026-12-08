# PLC Modbus Safety Controller | Motor interlock simulator

![An oily-water transfer pump starts through permissives, trips on emergency stop, rejects an unsafe reset and recovers after the input clears.](assets/demo.gif)

[![Build](https://github.com/brunnojob/plc-modbus-safety-controller/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/brunnojob/plc-modbus-safety-controller/actions/workflows/release.yml) [![Release](https://img.shields.io/github/v/release/brunnojob/plc-modbus-safety-controller)](https://github.com/brunnojob/plc-modbus-safety-controller/releases/latest) [![License](https://img.shields.io/github/license/brunnojob/plc-modbus-safety-controller)](LICENSE) [![Language](https://img.shields.io/github/languages/top/brunnojob/plc-modbus-safety-controller?label=language)](https://github.com/brunnojob/plc-modbus-safety-controller)

Replay motor permissives, trips and reset decisions with a C++ motor state machine and an in-memory Modbus TCP gateway. [Run the interactive simulator](https://brunnojob.github.io/plc-modbus-safety-controller/)

## Quick Start (Zero Install — 1 Command)

**Linux / macOS (x64 or arm64)**

```sh
curl -fsSL https://raw.githubusercontent.com/brunnojob/plc-modbus-safety-controller/main/run.sh | sh
```

**Windows (x64 PowerShell)**

```powershell
irm https://raw.githubusercontent.com/brunnojob/plc-modbus-safety-controller/main/run.ps1 | iex
```

Each launcher downloads the platform archive and its SHA-256 checksum, executes in a temporary directory and removes the directory on exit. Linux builds are static. Windows builds statically link the compiler runtime and use Windows system DLLs. macOS builds use the system libraries shipped with macOS.

## Offshore and E&I use cases

- Exercise motor startup, emergency stop and reset permissives in a controlled commissioning scenario.
- Show operators how state and permissive bits appear in the Modbus register map.

The replay uses synthetic records and illustrative thresholds for training and diagnostics.

The browser simulator reproduces a commissioning check for a transfer pump. Replay the emergency-stop sequence to see an unsafe reset rejected, a trip stay latched when the input clears, and a successful reset return the pump to STOPPED. A separate Start command begins the next run. The site compiles the repository's C++ motor and Modbus processor to WebAssembly and exchanges frames locally.

To build the site with Emscripten 4.0.23 active, run `bash scripts/build-pages.sh`, then `node tests/web-simulator.mjs` and `python -m http.server --directory _site`.

## CLI reference

| Argument | Behavior |
| --- | --- |
| --demo | Replay the built-in offshore scenario with timed, color-coded terminal output. |
| --demo --fast | Run the same scenario without replay delays. |
| --help | Print command usage. |
| No flags | Run the built-in scenario. |

The CLI replays the built-in scenario. For custom input sequences use the MotorController and ModbusProcessor interfaces or the native test harness.

## Architecture

The C++20 MotorController owns transition and timing logic. ModbusProcessor maps function 3 register reads and restricted function 6 commands to the controller. The CLI exchanges in-memory frames. The plc/ directory contains Structured Text references.

## Build from source

```sh
cmake -S . -B build
cmake --build build
ctest --test-dir build --output-on-failure
```

## Behavior

Function 3 reads registers; function 6 restricts writes to the authorized command. Invalid MBAP frames are rejected, and the controller state limits when start and reset are accepted. Validate the logic on the PLC and its physical interlocks before controlling equipment.

## Optional report archive

Use the [native C operations archive client](https://github.com/brunnojob/vercel-home-telemetry-api/tree/main/clients/c) to queue `result.json` under project `plc-modbus-safety-controller`. The client uses `BRUNNODEV_ACCESS_TOKEN` and retains unacknowledged reports locally.

## License

Original source and documentation are MIT licensed; see [LICENSE](LICENSE). Third-party dependencies and media retain their respective terms. Maintained by [Brunno Dev](https://brunnodev.store).

## Implementation update

The C++ motor controller uses wrap-safe elapsed time across 32-bit clock rollover and rebases regressing clocks during transitions. Native tests verify rollover and stop timing. The Structured Text implementation remains available for PLC toolchains.

Contribution trailer: `Co-authored-by: nyctophile <33561761+ineedfoundmyway@users.noreply.github.com>`.

## Execution proof

[![Executable proof](https://github.com/brunnojob/plc-modbus-safety-controller/actions/workflows/proof.yml/badge.svg)](https://github.com/brunnojob/plc-modbus-safety-controller/actions/workflows/proof.yml)

![Recorded program execution](docs/proof/execution.svg)

[Verified run](https://github.com/brunnojob/plc-modbus-safety-controller/actions/runs/38017950668) · [Execution report](docs/proof/evidence.json)

Run `python .proof/record.py` after installing the prerequisites above. The scenarios execute repository code and verify exit codes and expected output. CI publishes `execution-proof` with the transcript, input fingerprints and source commit. The downloadable report identifies the exact tested version; the workflow badge tracks the latest run.
