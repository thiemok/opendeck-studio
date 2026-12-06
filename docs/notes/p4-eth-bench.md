# ESP32-P4-ETH bench (THI-84)

Does the PoC deck run on the Waveshare ESP32-P4-ETH over wired Ethernet, powered over PoE? And does the board fit under the side section, for THI-83? This note holds the runbook, the numbers and the recommendation. The plan is [2026-11-27-1330-feat-esp32-p4-eth-port-plan.md](../plans/2026-11-27-1330-feat-esp32-p4-eth-port-plan.md), and the wiring is in [deck-wiring.md](deck-wiring.md) (ESP32-P4-ETH column).

> **Status:** waves 1 and 2 run on 2026-11-27, waves 3 and 4 on 2026-12-06 (PR #11). Steps 1 to 3 and 5 to 9 pass, step 2 after two firmware fixes recorded below. Step 4 passes in part, after a bench wiring fix: keys, OLED and the encoder's count and direction work, but the button and round-trip checks and the fast spin while paging are still to run on the P4-ETH.

## What the desk research settled

- esp-hal 1.2.2, the version the Feather already pins, supports the ESP32-P4 (silicon v3.0 and later) and its Ethernet MAC. Both boards stay on the same esp-rs versions, so the Feather needed no upgrade (R3, plan KTD2).
- Ethernet uses esp-hal's own EMAC driver with its generic PHY driver. The community `esp-p4-eth` crate is a fallback only (R4, KTD8).
- esp-hal has no pulse-counter (PCNT) driver for the ESP32-P4, so the P4-ETH decodes the encoder in the GPIO interrupt (KTD13).

## Runbook

Build and flash with `mise exec -- cargo p4` in `firmware/` (see `firmware/README.md`). Wire the bench as in the ESP32-P4-ETH column of [deck-wiring.md](deck-wiring.md).

1. **Silicon.** Run `espflash board-info` with the board on USB-C. esp-hal needs chip revision v3.0 or later. Below that, stop: the firmware can't run, and the THI-84 plan's bench redirect applies.
2. **Ethernet and Companion (R1).** With the board on USB-C power and the Ethernet cable plugged in, boot and check the log for `Ethernet link up` and `DHCP address …`. Set the host with `host <companion-ip>`. The displays must go from "No Ethernet" to "Connecting" to Companion's images. Unplug the cable: the log says `Ethernet link down` and the deck reconnects when it comes back. Check that the host survives a reboot and a reflash (R7).
3. **A/B boot (R2, AE1).** Flash normally, so the image is in `ota_0`. Write the same build into `ota_1` as well, using espflash's target-app-partition option. Type `slot`: it prints the booted slot, the next-boot selection and the image's build time. Type `slot next`; after the restart, `slot` must report `ota_1` with the same build time. A second `slot next` must bring back `ota_0`. If the board falls back to `ota_0` while `ota_1` holds an image, A/B boot fails: record it, keep flashing over USB-C, and file the OTA-on-ESP32-P4 follow-up from THI-75. A fallback while `ota_1` is empty is not a result.
4. **Keys, OLED, encoder, buttons (R5).** During the 3 s test pattern, both keys and the OLED must show their patterns as on the Feather. Then repeat the button and round-trip checks from [io-expander-bench.md](io-expander-bench.md#runbook), steps 3 to 5. Turn the encoder one detent clockwise: the log must say `encoder +1`. If it says `-1`, flip `CLOCKWISE_SIGN` in `firmware/src/board/p4_eth/mod.rs`. Spin it fast while paging, and check that no detents are lost or doubled.
5. **PoE only (R6).** Unplug USB-C and power the board only through the PoE module, from a PoE switch or injector. Repeat steps 2 and 4.
6. **PoE power (R17, AE5).** Measure the board's draw with the full bench at its busiest, while paging with `bench 16 draw`, using a USB power meter on USB-C, or the switch's per-port PoE reading. Read the PoE module's rating off the module or its datasheet, and record both.
7. **Feather retest (R12, AE2).** Flash the Feather from the same commit (`mise exec -- cargo run --release`). It must join Wi-Fi, connect to Companion, and keys, OLED, encoder and buttons must work as before.
8. **Page change (R16).** Run the [page-change bench](satellite-protocol-firmware-notes.md#bench-runbook) with `bench 16 draw` on the P4-ETH. Copy the `press to last key median … ms, max … ms` line, and compare it with the Feather's 1,056 / 1,379 ms (THI-76, `png`, draw).
9. **Fit (R18).** Measure the board with its PoE module fitted, including the height, against the 71.2 × 80 mm side section. Check whether the RJ45 jack can reach the end edge.

## Results

### Wave 1: USB-C only (2026-11-27)

| Step | Result |
|---|---|
| 1. Silicon | **Pass.** `espflash board-info`: `esp32p4 (revision v3.2)`, 32 MB flash, 40 MHz crystal. |
| 2. Ethernet and Companion | **Partly run.** With no cable, the firmware starts the EMAC and the IP101 PHY without the panic a missing PHY would cause, and embassy-net reports `IPv4: DOWN`. The host survives a reboot and a full reflash: `host 192.168.201.99` was still `saved host 192.168.201.99:16622` after both (R7, cleared afterwards). DHCP, the Companion link and cable unplug/replug wait for a cable. |
| 3. A/B boot | **Pass.** After writing the same build into `ota_1` with `--target-app-partition ota_1`, `slot next` restarted into `ota_1` (bootloader: `Loaded app from partition at offset 0x310000`; `slot`: `booted ota_1`, `next boot Ota1 (Valid)`), which survived a power-on reset. A second `slot next` brought back `ota_0` (`0x10000`). The reply line after `slot next` is cut off by the restart. |
| 4–9 | Not run yet: they need the PoC bench, PoE or the Feather. |

### Wave 2: Ethernet to the switch, Companion on the laptop (2026-11-27)

Companion 5.1.3 ran in `tools/fake-deck` on a laptop on the same subnet, over Wi-Fi.

| Step | Result |
|---|---|
| 2. Ethernet and Companion | **Pass, after two fixes.** The link comes up about 5 s after boot and DHCP gives `192.168.201.78/24`. The deck registers as `opendeck-80f1b2dae508` (the factory MAC), switches to `png`, and decodes all three key images. After unplugging and replugging the cable, Companion logged the disconnect and the deck re-registered 10 s later, within the firmware's socket timeout and reconnect back-off. |
| 5. PoE only | **Pass (bare board).** With USB-C unplugged, the board ran on the PoE module alone: Companion logged no disconnect, so the deck stayed registered through the unplug and the replug. |
| 6. PoE draw | **Bare board only: 0.7 W**, with the switch (UniFi) reporting the port as PoE++ (802.3bt). No ScreenKeys, backlights, OLED or expander were wired, so the full-bench draw and its comparison with the module's rating are still to do. |

Two firmware bugs showed up and are fixed:

- **Lost transmit frames.** The deck connected, received `BEGIN` and `CAPS`, and retransmitted its 540-byte `ADD-DEVICE` until Companion hung up after 5 s with no surface. Frame logging in the driver showed every frame arriving and leaving, so the frames left with bad checksums. esp-hal's driver asks the MAC to insert IP and TCP checksums, but the P4's transmit FIFO is smaller than a full frame and the MAC cannot insert a checksum in a frame larger than its FIFO. Small frames (ACKs) worked; DHCP worked because a zero UDP checksum means none. The P4 board module now has smoltcp compute transmit checksums.
- **Floating encoder phases.** With no encoder module plugged in, the two phase pins floated, and since the P4 interrupts on every edge, the firmware stalled after a second or two of boot. They now have internal pull-ups.

Bench caveat: holding the serial port open with DTR and RTS at different levels disturbs the board, because the CH343's auto-reset circuit also drives GPIO35, which is the PHY's TXD1. `espflash monitor` is fine. A script that opens the port must keep DTR and RTS equal (both asserted works).

The boot log on a bare board, as expected without the PoC parts: `opendeck booting: chip "ESP32-P4" rev v3.2, free heap 163840 B`, `deckcfg found at 0x610000, 64 KB`, then warnings that the MCP23017 and the OLED did not answer on I²C.

Opening the serial port resets the board through the CH343's DTR/RTS lines, as on the Feather.

### Wave 3: Feather retest (2026-12-06)

The Feather ESP32 V2 PoC bench, flashed from the merged board-layer firmware (`cargo run --release`, default `board-feather`), against Companion 5.1.3 from `tools/fake-deck` with the hardware deck page. Inputs were checked from Companion's side, through the page's custom variables.

| Step | Result |
|---|---|
| 7. Feather retest | **Pass.** It joins Wi-Fi, registers as `opendeck-e89f6d325784` with `png` images, and the MCP23017 and OLED answer at boot. The keys and the OLED show the test page and update with input. Key A three times and key B twice left `presses` at 1 (A adds, B subtracts), so both keys work through the expander. Pushing the encoder reset `count`, and three detents clockwise then read `count` 3: turns count, in the right direction. BACK and CONFIRM are only logged on the deck, never sent to Companion, so they were not checked here; nothing looked wrong. |

### Wave 4: PoC bench on the P4-ETH (2026-12-06)

The PoC bench was rewired from the Feather to the P4-ETH as in [deck-wiring-p4-eth.svg](deck-wiring-p4-eth.svg), against the same Companion setup as wave 3. The header positions in the diagram match the board's silkscreen.

| Step | Result |
|---|---|
| 4. Keys, OLED, encoder, buttons | **Partial pass, after a wiring fix.** The MCP23017 and the OLED answer at boot, and both keys show the test pattern and Companion's images. Key A three times and key B once moved `presses` from 1 to 3, so both keys work through the expander, and four detents clockwise moved `count` from 3 to 7: right direction, `CLOCKWISE_SIGN = -1` stays. Not run on the P4-ETH yet: the button and round-trip checks from io-expander-bench.md steps 3 to 5, and spinning the encoder fast while paging. |
| 5. PoE only | **Pass (full bench).** With USB-C unplugged, the board cold-booted on PoE alone after a cable replug: both keys and the OLED showed the test pattern and then Companion's images, and the deck re-registered 46 s after the replug. Key A twice and key B once moved `presses` from 3 to 4, and two detents clockwise moved `count` from 7 to 9. |
| 6. PoE draw | **Pass: 1.0 W at most, full bench.** On PoE alone (UniFi USW Flex 2.5G 8 PoE, port 7), with both ScreenKeys and their backlights, the OLED, the MCP23017 and the encoder: 0.91–0.97 W at idle and while paging the `bench 16 draw` surface (each page change redraws 16 PNG keys, 77,286 B), and a port peak of 1.00 W. The switch refreshes its readings only every 30 s or so, so the peak is the reliable figure. The PoC parts add about 0.3 W to the bare board's 0.7 W. The PoE module carries no markings, and Waveshare's readable pages and the board schematic give no rating; the switch classifies it as Class 0 (no class announced), which allows up to 12.95 W at the device under 802.3af, so the budget is more than 10 times the draw. The module's own 5 V output limit is still unknown. |
| 8. Page change | **Pass: about twice as fast as the Feather.** `bench 16 draw` with `png` images, over Ethernet, key A and key B pressed alternately about every 3 s: `page changes over the last 64: press to last key median 509 ms, max 513 ms; free heap 119164 B`, against the Feather's 1,056 / 1,379 ms over Wi-Fi (THI-76). A typical line: `page change 16/16 keys png draw: press to last 510 ms, first to last 494 ms, 16 images 89430 B, receive sum 0 max 0 ms, decode sum 476 max 30 ms`. Decode including the SPI write is about 30 ms per key (Feather: 50), and receiving costs no measurable time; the first image arrives 10–20 ms after the press. |

At first both keys stayed black with the backlight on while the OLED and inputs worked. The cause was on the bench: key B's CS and RST wires were swapped. Selecting key B therefore pulled the shared RST line low, which reset key A after its init, and key B was never selected. Neither drive strength nor SPI clock had anything to do with it. What found it was reading the panels' registers back over the 3-wire data line (RDDPM `0x0A`, RDDCOLMOD `0x0C`, bit-banged): key A took every write, at every speed, until key B was selected, and then read back its reset defaults. Static meter checks can't show this, so for the next bench, read the panel state back first.

## Fit (R18)

**Fits.** Measured on the bench on 2026-12-06 (step 9), against the 71.2 × 80 mm side section:

| | Measured | Against the side section |
|---|---|---|
| Board | 78 × 21 mm, as Waveshare's outline drawing says | 21 mm across the 71.2 mm side leaves plenty of room |
| RJ45 jack | Faces the end opposite USB-C and sticks out about 0.8 mm past the board edge | 78.8 mm along the 80 mm side leaves about 1.2 mm, so the jack can sit flush with the end edge and take the cable from outside |
| USB-C | At the other end | About 1.2 mm from the opposite end edge when the jack sits at its edge |
| PoE module | Sits within the board outline | No overhang |
| Stack height | About 24 mm, including the parts under the P4-ETH | Rough: measured in the breadboard, on the breadboard version with header pins pointing down, so a board without those pins comes out lower. The plan sets no height budget for the side section; THI-83's case design has to check it |

## Recommendation for THI-83

**Mount the stock P4-ETH, with its PoE module, as a daughter board under the side section for the next deck board. Leave copying its circuit for a later revision.** Three conditions below still need checking.

Why a daughter board:

- **Almost everything on it is proven on the bench.** On the unmodified board, Ethernet and Companion, A/B boot, the keys, the OLED, the encoder's count and direction, PoE-only operation and page changes (509 ms, half the Feather's time) all pass. The expander's other buttons, the round-trip check and a fast encoder spin while paging are still to run (step 4); they use the same expander and decoder paths the passing checks already exercise. A/B boot works on the P4 (step 3), so the plan's open question about OTA support on the P4 is settled for the bootloader side.
- **Copying is the risky part.** The P4-ETH's value is its Ethernet: the IP101 PHY, the RMII wiring, the magnetics and the PoE power stage. Those are the parts of the board that are hardest to lay out right. The PoE module also has no published design to copy (see step 6), so copying would mean designing a powered-device stage from scratch.
- **It fits.** The board with its module is 78.8 × 21 mm including the jack, against the 71.2 × 80 mm side section, and the RJ45 jack can sit flush with the end edge.

Conditions on this pick, none of them measured yet:

1. **Power for the full deck.** The 1.0 W in step 6 is the PoC bench: two ScreenKeys, the OLED and the expander. `bench 16 draw` sends 16 images, but only two panels exist, so a deck with a panel per key is not measured. A rough upper bound: the PoC parts add 0.3 W to the bare board's 0.7 W, so at most about 0.15 W per key with its backlight, and 16 keys come to about 0.7 + 16 × 0.15 ≈ 3 W. That is well inside the 12.95 W that Class 0 allows at the device, but the PoE module's own 5 V output limit is unknown. Measure a deck with all its panels, or get the module's rating from Waveshare, before committing.
2. **Height and margins in the case.** The stack is about 24 mm, measured with breadboard pins pointing down, and a board-to-board connector adds to it. The 1.2 mm left along the 80 mm side comes before case walls, tolerances and mounting. The case design has to check both.
3. **Pins.** A daughter board offers only the header pins the P4-ETH brings out, minus those the bench map uses (KTD14). Count what is left in [deck-wiring.md](deck-wiring.md) against the deck's full pin list before the board design.

What the daughter board brings along, either way:

- **Serial reset coupling.** The CH343's DTR and RTS lines drive EN and GPIO35, which is the PHY's TXD1, so a host holding DTR and RTS at different levels disturbs Ethernet (wave 2). That's harmless in the deck, where nothing sits on USB, but it matters on the bench.
- **Firmware.** Ethernet is an unstable module in esp-hal. The transmit-checksum workaround stays until an esp-hal release includes #6192. The encoder is decoded in a GPIO interrupt, because esp-hal has no pulse-counter driver for the P4.

A later revision can copy the circuit once the deck board is otherwise settled. It then needs its own PoE stage, and the Ethernet layout work above.
