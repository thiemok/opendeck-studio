// How JLC's own footprints are turned compared with KiCad's, in degrees, per LCSC part number.
// Checked on 2026-12-28 by laying JLC's (EasyEDA) pads over the board's pads, pin by pin.
// 0 is listed too: a part that is missing here has not been checked, so the export stops.
export const JLC_TURN: Readonly<Record<string, number>> = {
  C19270548: 0, // screen FPC connector
  C160404: 0, // I2C connector
  C48687643: 270, // ribbon headers
  C47023: 270, // MCP23017
  C138713: 0, // TCA8418
  C29718: 270, // 4x 10k array
  C71463: 180, // PAM2804
  C7484: 180, // 74AHCT1G125
  C5378731: 0, // dial LEDs
  C81598: 0, // 1N4148W
};

/** Parts without a pin 1: turned by 180 degrees they are the same. */
const SYMMETRIC = /^[RCL]\d+$/;

/**
 * KiCad gives the angle of a part on the back as seen through the board from the front.
 * JLC wants it as seen from the back.
 */
export function jlcRotation(ref: string, lcsc: string, kicadAngle: number): number {
  const turn = JLC_TURN[lcsc] ?? (SYMMETRIC.test(ref) ? 0 : undefined);
  if (turn === undefined) throw new Error(`${ref} (${lcsc || "no LCSC number"}): rotation not checked, add it to JLC_TURN`);
  return (((180 - kicadAngle + turn) % 360) + 360) % 360;
}

/** Reads the simple CSV that kicad-cli writes: quoted fields, no line breaks inside them. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows = text.trim().split(/\r?\n/).map((line) =>
    [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] ?? m[2] ?? "").replaceAll('""', '"')),
  );
  const [head = [], ...body] = rows;
  return body.map((row) => Object.fromEntries(head.map((name, i) => [name, row[i] ?? ""])));
}
