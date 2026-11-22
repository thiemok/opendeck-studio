# Deck PCB

The KiCad project for the deck's board ([THI-83](https://linear.app/thiemos-projects/issue/THI-83/design-the-deck-pcb-with-bare-screenkey-lcds)). It is designed by hand in KiCad, with Claude as guide and reviewer.

## Setup

1. Install KiCad 10 from Flathub (`org.kicad.KiCad`).
2. Start it once, finish the welcome wizard, and turn on *Preferences → Plugins → Enable KiCad API*.
3. Have Node 24 or later and uv's Python 3.14 (the one `cad/` uses). The MCP launcher doesn't download Python.
4. Start Claude Code in the repo and approve the `kicad` and `pcbparts` servers.

## What Claude can see

| What | How fresh |
|---|---|
| Schematic | As last saved. KiCad 10 has no schematic API, so save before asking |
| Board and selection | Live while the PCB editor is open, otherwise as last saved |
| Electrical and design rule checks | As last saved |

`mise run pcb-check [dir]` runs both checks and fails on any violation. Reports go to `hardware/.work/reports/`.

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
