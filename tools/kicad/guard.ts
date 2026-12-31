// The rules the MCP filter enforces. The server's own read-only mode still offers tools that
// write (drc_export_rules can overwrite any file in the project), so this is an allowlist.
export const ALLOWED_TOOLS: ReadonlySet<string> = new Set([
  // project
  "kicad_set_project",
  "kicad_get_project_info",
  "kicad_get_version",
  // schematic, as saved
  "sch_get_symbols",
  "sch_get_wires",
  "sch_get_labels",
  "sch_get_net_names",
  "sch_get_population_status",
  "sch_get_connectivity_graph",
  "sch_trace_net",
  "sch_list_sheets",
  "sch_get_sheet_info",
  "sch_list_sheet_pins",
  "sch_visual_qa",
  // board, live while the PCB editor is open
  "pcb_get_board_summary",
  "pcb_get_selection",
  "pcb_get_board_as_string",
  "pcb_get_footprints",
  "pcb_get_footprint_layers",
  "pcb_get_tracks",
  "pcb_get_vias",
  "pcb_get_nets",
  "pcb_get_layers",
  "pcb_get_stackup",
  "pcb_get_design_rules",
  "pcb_get_ratsnest",
  "pcb_visual_qa",
  // checks
  "run_erc",
  "run_drc",
  "validate_design",
  "validate_footprints_vs_schematic",
  "get_unconnected_nets",
  "get_courtyard_violations",
  "get_silk_to_pad_violations",
]);

// No resources, prompts or other methods: tools are all we use.
const ALLOWED_METHODS: ReadonlySet<string> = new Set([
  "initialize",
  "ping",
  "tools/list",
  "tools/call",
  "notifications/initialized",
  "notifications/cancelled",
]);

type Json = Record<string, unknown>;
export type Decision = { forward: Json } | { reply: Json } | { drop: true };

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Decides what happens to a message from Claude to the server. */
export function checkRequest(message: unknown, outputDir: string): Decision {
  // Batches and malformed messages could smuggle a call past the check.
  if (!isObject(message)) return { drop: true };

  const { method, id } = message;
  // An answer to a request from the server.
  if (method === undefined) return { forward: message };

  const refuse = (what: string): Decision =>
    id === undefined
      ? { drop: true }
      : { reply: { jsonrpc: "2.0", id, error: { code: -32601, message: `${what} is blocked by tools/kicad/guard.ts` } } };

  if (typeof method !== "string" || !ALLOWED_METHODS.has(method)) return refuse(String(method));
  if (method !== "tools/call") return { forward: message };

  const params = message.params;
  if (!isObject(params) || typeof params.name !== "string" || !ALLOWED_TOOLS.has(params.name)) {
    return refuse(isObject(params) ? String(params.name) : method);
  }
  if (params.name !== "kicad_set_project") return { forward: message };

  // Keep reports out of the design folder, whatever the caller asks for.
  const args = isObject(params.arguments) ? params.arguments : {};
  return { forward: { ...message, params: { ...params, arguments: { ...args, output_dir: outputDir } } } };
}

/** Hides tools that aren't allowed from the server's tool list. */
export function filterResponse(message: unknown): unknown {
  if (!isObject(message) || !isObject(message.result) || !Array.isArray(message.result.tools)) return message;
  const tools = message.result.tools.filter(
    (tool: unknown) => isObject(tool) && typeof tool.name === "string" && ALLOWED_TOOLS.has(tool.name),
  );
  return { ...message, result: { ...message.result, tools } };
}
