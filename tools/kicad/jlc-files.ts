// Writes the two files JLC needs for assembly: cpl.csv (positions) and bom.csv (part list).
// Usage: node tools/kicad/jlc-files.ts [output directory]
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { jlcRotation, parseCsv } from "./jlc.ts";

const root = resolve(import.meta.dirname, "../..");
const out = resolve(process.argv[2] ?? join(root, "hardware/.work/jlc"));
const deck = join(root, "hardware/deck/deck");
const cli = (...args: string[]) => execFileSync(join(root, "tools/kicad/kicad-cli"), args, { stdio: ["ignore", "ignore", "inherit"] });
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n") + "\n";

mkdirSync(out, { recursive: true });
const rawPos = join(out, "kicad-pos.csv");
const rawBom = join(out, "kicad-bom.csv");
cli("pcb", "export", "pos", "--format", "csv", "--units", "mm", "--side", "back", "--exclude-fp-th", "--exclude-dnp", "-o", rawPos, `${deck}.kicad_pcb`);
cli("sch", "export", "bom", "--exclude-dnp", "--fields", "Reference,Value,Footprint,LCSC", "--labels", "Reference,Value,Footprint,LCSC", "-o", rawBom, `${deck}.kicad_sch`);

const parts = new Map(parseCsv(readFileSync(rawBom, "utf8")).map((p) => [p.Reference!, p]));
const positions = parseCsv(readFileSync(rawPos, "utf8"));
const groups = new Map<string, { value: string; footprint: string; refs: string[] }>();
const cpl: (string | number)[][] = [["Designator", "Mid X", "Mid Y", "Rotation", "Layer"]];
for (const p of positions) {
  const ref = p.Ref!;
  const part = parts.get(ref);
  if (!part?.LCSC) throw new Error(`${ref} has no LCSC number in the schematic`);
  const turn = jlcRotation(ref, part.LCSC, Number(p.Rot));
  cpl.push([ref, p.PosX!, p.PosY!, Number(turn.toFixed(2)), "Bottom"]);
  const group = groups.get(part.LCSC) ?? { value: part.Value!, footprint: part.Footprint!.replace(/^.*:/, ""), refs: [] };
  group.refs.push(ref);
  groups.set(part.LCSC, group);
}
writeFileSync(join(out, "cpl.csv"), csv(cpl));
writeFileSync(join(out, "bom.csv"), csv([["Comment", "Designator", "Footprint", "LCSC Part #"], ...[...groups].map(([lcsc, g]) => [g.value, g.refs.join(","), g.footprint, lcsc])]));
console.log(`${positions.length} parts, ${groups.size} part numbers, written to ${out}`);
