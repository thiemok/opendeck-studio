# Ordering the deck PCB

Checklist for ordering the board from JLCPCB with the small parts already fitted. JLC limits were read on 2026-12-23 from their [PCB](https://jlcpcb.com/capabilities/pcb-capabilities) and [assembly](https://jlcpcb.com/capabilities/pcb-assembly-capabilities) capability pages. Names in their order form may differ from the ones here.

## 1. Before ordering

- [x] **The 16 screen connectors are fixed.** Measured on a real ScreenKey on 2026-12-28: connector contact n meets LCD pin n. The keys were also turned so the pictures are upright. Fit one screen first all the same (see below).
- [x] The rough case ([THI-91](https://linear.app/thiemos-projects/issue/THI-91)) needs no more board changes. Confirmed on 2026-12-29.
- [ ] In KiCad's PCB editor, zones are refilled and the DRC, with the schematic comparison on, shows only the 22 accepted findings: 16 × hole inside courtyard, 4 × courtyards overlap, 2 × footprint differs from library (U2001, RN101).
- [ ] `mise run pcb-check` reports nothing beyond those 22. It exits with an error because of them.
- [ ] The version and date printed on both boards are right.
- [ ] Everything is committed, so the ordered state can be found again.

## 2. The panel

The deck (300 × 76 mm) and carrier (80 × 43 mm) are two designs joined by four breakaway tabs, 300 × 121 mm in an L shape. We don't ask JLC beforehand; they check the files when we order.

- JLC recommends panels up to 250 × 250 mm for assembly. They say larger ones can be ordered at the customer's risk, because panels can bend or break at the tabs.
- The tabs are 5 mm wide with five 0.5 mm holes per row, 0.3 mm apart. For an edge of 50–100 mm, JLC suggests [three or four tabs, 3–5 mm wide](https://jlcpcb.com/blog/pcb-mouse-bites), and [at least 0.3 mm between holes](https://jlcpcb.com/blog/mouse-bite-panelization-guide).
- They charge more for a panel with different designs. Check the price before paying.
- If they refuse or it costs too much: order the deck and the carrier as two separate boards. A single board may be up to 470 × 500 mm.

## 3. Make the files

In the PCB editor, under *File → Fabrication Outputs*:

- [ ] **Gerbers (.gbr)…**: the four copper layers, and solder mask, paste and silkscreen for both sides, plus Edge.Cuts.
- [ ] **Drill Files (.drl)…**: into the same folder. Zip both together.
Position file and part list for assembly:

- [ ] Run `mise run jlc-files`. It writes `cpl.csv` (JLC's name for the position file) and `bom.csv` to `hardware/.work/jlc/`, already with JLC's column names. It should say 237 parts and 21 part numbers.

Don't upload KiCad's own position file. KiCad gives the angles of parts on the back as seen from the front, JLC wants them as seen from the back, and some of JLC's footprints are turned as well. The tool corrects both. It leaves out everything in section 6 and the parts marked "Do not populate", and stops if a part's rotation has never been checked.

- [ ] Look at the finished Gerbers once in KiCad's Gerber viewer or JLC's preview: outline with 2 mm corners, 30 LED cut-outs, 16 flex slots, 12 mounting holes, four breakaway tabs.

## 4. Board settings

| Setting | Choice | Why |
|---|---|---|
| Layers, thickness | 4 layers, 1.6 mm | As designed |
| Stackup | JLC04161H-7628 | The board was designed for it |
| Copper | 1 oz outside, 0.5 oz inside | Track widths were chosen for this |
| Colour | Green | Cheapest |
| Surface finish | ENIG (gold) | Flatter than HASL (tin), which helps the 0.5 mm pitch screen connectors. Costs more; HASL is allowed too |
| Delivery | Panel supplied by us, 2 different designs | The tabs are already in the design |
| Outline tolerance | Precision, ±0.1 mm | The LEDs have only 0.1 mm of room on each side in their cut-outs. JLC wants at least three unplated round holes of 1.5 mm or more, spread out, and our mounting holes meet that. Not available with Economic assembly |
| Confirm production file | Yes, with "Do not confirm automatically" ticked | Otherwise JLC starts after 48 hours without an answer. JLC forgets the tick after a new upload |
| X-out boards | Not accept | Every panel arrives with both boards good |
| Via filling | None | Not needed. U102 has four open vias under it, which is accepted |
| Order number on the board | Remove it, or choose a place | Otherwise JLC prints it where it likes |

## 5. Assembly settings

- [ ] **Standard** assembly, **bottom side**, 2 boards. Economic can't be combined with the ±0.1 mm outline, which the LED cut-outs need. JLC adds the edge rails and alignment marks.
- [ ] Confirm parts placement: Yes, with "Do not confirm automatically" ticked.
- [ ] Every part number is found and in stock. The scarcest on 2026-12-28: C48687643 (J103, J2001) 1640, C47023 (U101) 4155.
- [ ] **Pin 1 is right in JLC's preview for one part of each kind**: U101, U102, U104, a backlight chip (U201), a screen connector (J201), J101, J103, J2001, RN101, a dial LED (D1801) and a diode (D201, bar side). Compare with the marks on the board. On 2026-12-29 every kind was right with the angles in the position file, but JLC has changed how it turns parts on the back before. If a whole kind is wrong, correct it in `tools/kicad/jlc.ts` and upload again.
- [ ] Dial LEDs: the cut corner of the outline, the triangle and the LED's cut leg all mark **GND, pin 3**, not pin 1. JLC's triangle is at the same corner.
- [ ] Quick check for J201: seen from the back, pin 1 is at the left end and the contacts point towards the bottom edge.
- [ ] C106, R120, C107 and R121 stay empty (printed "DNP").

## 6. Buy and solder yourself

Quantities are for one deck.

| Part | Quantity | Where | Notes |
|---|---|---|---|
| Kailh Choc hotswap socket CPG135001S30 (C5333465) | 16 | SW201–SW1701, back | JLC had none in stock, and it needs Standard assembly. SW1401: solder the pad beside C102 from the far side, they are only 0.6 mm apart, and check for a bridge |
| Encoder EC11E183440C (C370986) | 3 | SW1801, SW1901, SW103, front | Solder the two wide side tabs too |
| Push button TS-1187A (C318884), or Alps SKQGABE010 from EU shops (Mouser) | 2 | SW101, SW102, front | The Alps part fits the same pads: 5.2 × 5.2 × 1.5 mm, 160 gf, leads 6.4 mm tip to tip and 3.7 mm apart, pins 1–2 and 3–4 joined across the long side (checked 2026-12-31 against both drawings) |
| Female pin header 1×20, 2.54 mm | 2 | U2001 on the carrier | The ESP32-P4-ETH plugs in here. Don't solder it flat: parts under its network jack would hit the board. A standard 8.5 mm high header is enough: under the P4 there are only R2001–R2004 (0603) and the head of the H5 screw |
| Pin header 1×6, 2.54 mm | 1 | J102, back | Optional, spare pins |
| ESP32-P4-ETH | 1 | Carrier | |
| 40-way ribbon cable, 2.54 mm, 2×20 socket at both ends | 1 | J103 to J2001 | Wired 1:1, pin 1 to pin 1. Length depends on the case |
| ScreenKey with Kailh Choc V2 switch | 16 | | |
| OLED board and STEMMA QT cable | 1 each | J101 | Adafruit #938 (1.3", SSD1306) plugs in with a plain STEMMA QT cable (e.g. Adafruit 4210, 100 mm). The HS13L03W2C01 (C7465997, SH1106) needs a STEMMA QT to female-socket cable, wired by the labels on the module. The firmware driver and the case differ between the two: #938 board 35.6 × 33 mm, holes 30.5 × 28 mm apart, Ø2.5 |
| M2.5 screws | 12 | Mounting holes | Length depends on the case. The four between the lower keys need flat heads, at most 2.1 mm high, or a pressed keycap hits them |

No M1.2 nuts at the screen flex for the first build. If the flex slips, the plan is a 3D-printed part glued in its place.

## 7. When the boards arrive

- [ ] JLC adds two rails and two empty filler pieces beside the carrier. Snap the rails off first, along the scored lines at the deck's top edge and the carrier's bottom edge, away from the parts. Then break off the fillers, held to the deck by three 4 mm tabs. Those edges are rougher than the milled ones: file them if the case is tight.
- [ ] Break the carrier off before fitting anything by hand. Hold both boards close to the tabs and bend them back and forth until all four snap. File the edges smooth if needed.
- [ ] Before connecting power, measure +5V against GND at the test pads on the back (TP101, TP102), and +3V3 against GND at J102. Neither may be a short circuit.
- [ ] Screw the carrier down before plugging in the ESP32-P4-ETH, which covers two of its holes.
- [ ] Fit one screen first and test it before connecting the other 15.
