# Deck PCB

The KiCad project for the deck's board ([THI-83](https://linear.app/thiemos-projects/issue/THI-83/design-the-deck-pcb-with-bare-screenkey-lcds)). It is designed by hand in KiCad, with Claude as guide and reviewer.

## Setup

1. Install KiCad 10 from Flathub (`org.kicad.KiCad`).
2. Start it once, finish the welcome wizard, and turn on *Preferences → Plugins → Enable KiCad API*.
3. Have Node 24 or later and uv's Python 3.14 (the one `cad/` uses). The MCP launcher doesn't download Python.
4. Start Claude Code in the repo and approve the `kicad` and `pcbparts` servers.
5. Install the key switch footprints: *Tools → Plugin and Content Manager → Libraries → Keyswitch Kicad Library* ([kiswitch](https://github.com/kiswitch/kiswitch), MIT / CC-BY-SA 4.0). The keys use its `SW_Hotswap_Kailh_Choc_V1V2`. KiCad projects can't declare library dependencies, so without it the board still opens (it keeps its own copy of each footprint), but the schematic's footprint links don't resolve and "Update PCB from Schematic" fails for the keys.

## What Claude can see

| What | How fresh |
|---|---|
| Schematic | As last saved. KiCad 10 has no schematic API, so save before asking |
| Board and selection | Live while the PCB editor is open, otherwise as last saved |
| Electrical and design rule checks | As last saved |

Ordering steps, JLC settings and the parts to solder by hand are in [ORDERING.md](ORDERING.md).

`mise run jlc-files` writes the position file and part list for JLC.

`mise run pcb-check [dir]` runs both checks and fails on any violation. Reports go to `hardware/.work/reports/`.

## Rules of thumb

Collected while designing this board. Values marked "from memory" are worth checking against a datasheet when they matter.

### Checking the design

- ERC only checks electrical rules. It can't see a swapped pin, a missing connection between two passive parts, or a misspelt power symbol (`+3.3V` is a different net from `+3V3`). Compare each connection with the datasheet, pin by pin, and read the netlist rather than the drawing.
- A power symbol's Value is its net name. To change a supply, swap the symbol (`+5V` for `+3V3`); never edit the Value, and never replace-all a supply name, which renames every symbol on every sheet and shorts the rails together.
- A new or changed ERC finding is a clue. For example, an extra "Input Power pin not driven" means a new supply net appeared.
- Read pin numbers off the symbol, never by position: a pin's number sits above its line, next to its neighbour's.

### Pin types

- Type each pin by what it really does, so ERC checks something true. An open-drain output is "Open collector", not "Output": then ERC requires its pull-up.
- One power output per net. A module that supplies the board: one GND pin "Power output", the others "Passive".
- `PWR_FLAG` only where power really enters the board, on that pin. A flag anywhere else hides a missing supply.
- X (no-connect) only where the datasheet allows a floating pin. On this board, X also means "don't use"; usable spare MCU pins go to a spare-pin header (J102) for rework. The TCA8418's unused rows and columns need 10k pull-ups instead.

### Drawing

- Wires inside a functional block, labels between blocks, power symbols for supplies, sheet pins for what leaves a sheet.
- In a sheet used several times, notes name roles ("input capacitor"), not references (C2), which differ per copy.
- Symbols: the connection point goes outside the body, on the 100 mil grid. Check each new symbol's pins against the datasheet twice.

### Circuits

- Every chip gets 100 nF at its supply pin, with a short path to its ground pin.
- I²C pull-ups: between a lower limit (the weakest chip must pull the line below 0.4 V, about 2.9 V ÷ 3 mA ≈ 1k at 3.3 V) and an upper limit (the 300 ns rise time at 400 kHz, about 300 ns ÷ (0.85 × bus capacitance); the I²C figures are from memory of NXP's UM10204). Start at 2.2k for 400 kHz at 3.3 V. Pull-ups on other boards add in parallel: this board has 4.7k because the ESP32-P4-ETH already has 2.2k.
- Key matrix: one diode per switch, cathode towards the column the scanner drives low.
- Mechanical encoders: pull-up at the contact, series resistor and 100 nF at the MCU pin, against contact bounce. This board uses 2.2k and 1k, because the contacts need at least 1 mA to stay clean and take at most 10 mA.
- Before using an MCU pin, check its power domain. On the ESP32-P4-ETH, GPIO46–48 run from a firmware-set regulator.

## Key map for the firmware

Key 1 is top left, key 8 top right, key 9 bottom left. The electrical rows and columns are not the visible ones.

| Keys | Screen select | Odd keys | Even keys | Columns, two keys each | Screen bus |
|---|---|---|---|---|---|
| 1–8 | CS_1–CS_8 (expander GPA0–7) | ROW_0 | ROW_1 | COL_0: 1, 2 · COL_1: 3, 4 · COL_2: 5, 6 · COL_3: 7, 8 | A |
| 9–16 | CS_9–CS_16 (expander GPB0–7) | ROW_2 | ROW_3 | COL_0: 9, 10 · COL_1: 11, 12 · COL_2: 13, 14 · COL_3: 15, 16 | B |

Other buttons: SW101 is ROW_0/COL_4, SW102 ROW_1/COL_4, the menu dial's push ROW_2/COL_4, dial 1's push ROW_0/COL_5 and dial 2's push ROW_1/COL_5.

- Start the screens at 15 MHz. The LCD's shortest allowed clock cycle is 66 ns.
- Write the expander's output registers high before switching its pins to outputs, or all screens are selected at once.

## The MCP servers

**`kicad`** is [KiCad MCP Pro](https://github.com/oaslananka/kicad-mcp-pro), started by [`tools/kicad/mcp-server`](../tools/kicad/mcp-server).

- It only offers the tools listed in [`guard.ts`](../tools/kicad/guard.ts). The server's own read-only mode is not enough: in 4.21.3 it still offers tools that write, and `drc_export_rules` can overwrite any file in the project. Before adding a tool, read what it does. `mise run kicad-tools-test` tests the filter.
- The version and the dependency date are pinned together. Don't go below 4.21.3, a security fix. After an upgrade, check that every allowed tool still only reads.

**`pcbparts`** is the [hosted parts search](https://github.com/Averyy/pcbparts-mcp) for stock, datasheets and footprints. It keeps call records for 30 days, so send it part searches only, never design files or personal details. Check footprints and pinouts from it against the datasheet.

## Flatpak traps

- `kicad-cli` isn't on PATH. Use [`tools/kicad/kicad-cli`](../tools/kicad/kicad-cli).
- The sandbox has its own `/tmp`: output written there reports "Saved" and is lost. The wrapper refuses such paths, and the server's temp folder is `hardware/.work/tmp`.
- The API socket is `~/.var/app/org.kicad.KiCad/cache/tmp/kicad/api.sock`.
- "KiCad is not ready to reply" usually means a dialog is open in KiCad.
