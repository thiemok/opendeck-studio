import assert from "node:assert/strict";
import { test } from "node:test";
import { checkRequest, filterResponse } from "./guard.ts";

const call = (name: string, args: object = {}) => ({
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: { name, arguments: args },
});

test("forwards an allowed tool", () => {
  assert.deepEqual(checkRequest(call("run_erc"), "/out"), { forward: call("run_erc") });
});

test("refuses tools that write, and unknown names", () => {
  for (const name of ["drc_export_rules", "pcb_add_test_point", "variant_export_bom", "RUN_ERC", "run_erc "]) {
    assert.ok("reply" in checkRequest(call(name), "/out"), name);
  }
});

test("refuses other methods", () => {
  for (const method of ["resources/read", "prompts/get", "tasks/create"]) {
    assert.ok("reply" in checkRequest({ jsonrpc: "2.0", id: 1, method }, "/out"), method);
  }
});

test("drops batches, malformed messages and calls without an id", () => {
  for (const message of [[call("drc_export_rules")], undefined, "x", { method: "tools/call", params: { name: "vcs_x" } }]) {
    assert.deepEqual(checkRequest(message, "/out"), { drop: true });
  }
});

test("pins the output directory", () => {
  assert.deepEqual(checkRequest(call("kicad_set_project", { project_dir: "p", output_dir: "p" }), "/out"), {
    forward: call("kicad_set_project", { project_dir: "p", output_dir: "/out" }),
  });
});

test("hides tools that aren't allowed", () => {
  const listed = { id: 1, result: { tools: [{ name: "run_drc" }, { name: "drc_export_rules" }] } };
  assert.deepEqual(filterResponse(listed), { id: 1, result: { tools: [{ name: "run_drc" }] } });
});
