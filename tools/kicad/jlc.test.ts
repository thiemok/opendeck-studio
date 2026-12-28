import assert from "node:assert/strict";
import { test } from "node:test";
import { jlcRotation, parseCsv } from "./jlc.ts";

test("screen connector turns by 180 degrees", () => assert.equal(jlcRotation("J201", "C19270548", 0), 180));
test("backlight chip keeps KiCad's angle", () => assert.equal(jlcRotation("U201", "C71463", 180), 180));
test("dial LED angle is mirrored", () => assert.equal(jlcRotation("D1801", "C5378731", 67), 113));
test("results stay between 0 and 360", () => assert.equal(jlcRotation("U101", "C47023", 270), 180));
test("an unchecked part with a pin 1 stops the export", () => assert.throws(() => jlcRotation("U999", "C1", 0), /not checked/));
test("resistors need no entry", () => assert.equal(jlcRotation("R101", "C1", 90), 90));
test("CSV fields may contain commas and quotes", () =>
  assert.deepEqual(parseCsv('Ref,Val\n"U1","a, ""b"""\nR1,10k'), [{ Ref: "U1", Val: 'a, "b"' }, { Ref: "R1", Val: "10k" }]));
