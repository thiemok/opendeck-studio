# Ordering the deck PCB

Checklist for ordering the board from JLCPCB with the small parts already fitted. JLC limits were read on 2026-12-23 from their [PCB](https://jlcpcb.com/capabilities/pcb-capabilities) and [assembly](https://jlcpcb.com/capabilities/pcb-assembly-capabilities) capability pages. Names in their order form may differ from the ones here.

## 1. Before ordering

- [x] **The 16 screen connectors are fixed.** Measured on a real ScreenKey on 2026-12-28: connector contact n meets LCD pin n. The keys were also turned so the pictures are upright. Fit one screen first all the same (see below).
- [ ] The rough case ([THI-91](https://linear.app/thiemos-projects/issue/THI-91)) needs no more board changes, such as extra mounting holes.
- [ ] In KiCad's PCB editor, zones are refilled and the DRC, with the schematic comparison on, shows only the 22 accepted findings: 16 × hole inside courtyard, 4 × courtyards overlap, 2 × footprint differs from library (U2001, RN101).
- [ ] `mise run pcb-check` reports nothing beyond those 22. It exits with an error because of them.
- [ ] The version and date printed on both boards are right.
- [ ] Everything is committed, so the ordered state can be found again.

## 2. Ask JLC first

- [ ] **Do they assemble this panel?** The deck (300 × 76 mm) and carrier (80 × 43 mm) are two designs joined by breakaway tabs, 300 × 121 mm in an L shape. JLC recommends panels up to 250 × 250 mm for assembly. They say larger ones can be ordered at the customer's risk, because panels can bend or break at the tabs.
- [ ] **What does it cost?** They charge more for a panel with different designs.
- If they refuse or it costs too much: order the deck and the carrier as two separate boards. A single board may be up to 470 × 500 mm.

## 3. Make the files

In the PCB editor, under *File → Fabrication Outputs*:

- [ ] **Gerbers (.gbr)…**: the four copper layers, and solder mask, paste and silkscreen for both sides, plus Edge.Cuts.
- [ ] **Drill Files (.drl)…**: into the same folder. Zip both together.
- [ ] **Component Placement (.pos, .gbr)…** (JLC calls this the CPL): CSV, millimetres, **back side only**, with *Exclude all footprints with through hole pads* and *Exclude all footprints with the Do Not Populate flag set* ticked. This leaves out everything in section 6. On 2026-12-23 it gave 237 parts.

In the schematic editor:

- [ ] ***Tools → Generate Bill of Materials…***: columns Reference, Value, Footprint and LCSC, without DNP parts. Then delete the rows for SW101–SW103, SW201–SW1701, SW1801, SW1901 and U2001, which are not fitted by JLC. 21 part numbers should remain.

The same position file from the command line:

```bash
tools/kicad/kicad-cli pcb export pos --format csv --units mm --side back --exclude-fp-th --exclude-dnp \
  -o hardware/.work/cpl.csv hardware/deck/deck.kicad_pcb
```

JLC expects its own column names (Designator, Mid X, Mid Y, Rotation, Layer; and Comment, Designator, Footprint, LCSC part number). If the upload doesn't match them, rename the headings.

- [ ] Look at the finished Gerbers once in KiCad's Gerber viewer or JLC's preview: outline with 2 mm corners, 30 LED cut-outs, 16 flex slots, 8 mounting holes.

## 4. Board settings

| Setting | Choice | Why |
|---|---|---|
| Layers, thickness | 4 layers, 1.6 mm | As designed |
| Stackup | JLC04161H-7628 | The board was designed for it. Economic assembly only takes standard stackups, so check that it is offered |
| Copper | 1 oz outside, 0.5 oz inside | Track widths were chosen for this |
| Colour | Green | With ENIG, the only colour Economic assembly offers |
| Surface finish | ENIG (gold) | Flatter than HASL (tin), which helps the 0.5 mm pitch screen connectors. Costs more; HASL is allowed too |
| Delivery | Panel supplied by us, 2 different designs | The tabs are already in the design |
| Outline tolerance | Precision, ±0.1 mm | The LEDs have only 0.1 mm of room on each side in their cut-outs. JLC wants at least three holes of 1.5 mm or more in different corners for this; ask if our mounting holes count |
| Via filling | None | Not needed. U102 has four open vias under it, which is accepted |
| Order number on the board | Remove it, or choose a place | Otherwise JLC prints it where it likes |

## 5. Assembly settings

- [ ] **Economic** assembly, **bottom side**. Economic fits one side only and takes 2 to 50 boards. Standard would need rails and alignment marks, which this board doesn't have.
- [ ] Every part number is found and in stock. The scarcest on 2026-12-23: C47023 (U101) 1379, C48687643 (J103, J2001) 1644.
- [ ] No part switches the order to Standard.
- [ ] **Rotation of these 22 parts is right in JLC's preview.** JLC's footprints are turned compared with KiCad's, so expect to correct them. Compare pin 1 with the mark on the board:

| Parts | Difference |
|---|---|
| U101, RN101, RN102, J103, J2001 | 90° |
| U104, U201, U301, U401, … U1701 (17 parts) | 180° |

- [ ] Also check pin 1 or the bar on U102, a few LEDs (D18xx, D19xx) and a few diodes. Their rotation should already match, but how JLC turns parts on the bottom side wasn't tested.
- [ ] C106 and R120 stay empty (printed "DNP").

## 6. Buy and solder yourself

Quantities are for one deck.

| Part | Quantity | Where | Notes |
|---|---|---|---|
| Kailh Choc hotswap socket CPG135001S30 (C5333465) | 16 | SW201–SW1701, back | JLC had none in stock, and it needs Standard assembly |
| Encoder EC11E183440C (C370986) | 3 | SW1801, SW1901, SW103, front | Solder the two wide side tabs too |
| Push button TS-1187A (C318884) | 2 | SW101, SW102, front | |
| Female pin header 1×20, 2.54 mm | 2 | U2001 on the carrier | The ESP32-P4-ETH plugs in here. Don't solder it flat: parts under its network jack would hit the board. Height still to be chosen |
| Pin header 1×6, 2.54 mm | 1 | J102, back | Optional, spare pins |
| ESP32-P4-ETH | 1 | Carrier | |
| 40-way ribbon cable, 2.54 mm, 2×20 socket at both ends | 1 | J103 to J2001 | Wired 1:1, pin 1 to pin 1. Length depends on the case |
| ScreenKey with Kailh Choc V2 switch | 16 | | |
| OLED board and STEMMA QT cable | 1 each | J101 | |
| M2.5 screws | 8 | Mounting holes | Length depends on the case |

No M1.2 nuts at the screen flex for the first build. If the flex slips, the plan is a 3D-printed part glued in its place.

## 7. When the boards arrive

- [ ] Break the carrier off before fitting anything by hand.
- [ ] Before connecting power, measure +5V against GND at the test pads on the back (TP101, TP102), and +3V3 against GND at J102. Neither may be a short circuit.
- [ ] Screw the carrier down before plugging in the ESP32-P4-ETH, which covers two of its holes.
- [ ] Fit one screen first and test it before connecting the other 15.
