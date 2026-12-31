// Usage: node mcp-filter.ts <output dir> <server command...>
// Sits on stdio between Claude and the KiCad MCP server and applies guard.ts.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { checkRequest, filterResponse } from "./guard.ts";

const [outputDir, command, ...args] = process.argv.slice(2);
if (!outputDir || !command) throw new Error("usage: mcp-filter.ts <output dir> <server command...>");

const server = spawn(command, args, { stdio: ["pipe", "pipe", "inherit"] });
const send = (message: unknown) => process.stdout.write(`${JSON.stringify(message)}\n`);

function parse(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
}

createInterface({ input: process.stdin })
  .on("line", (line) => {
    const decision = checkRequest(parse(line), outputDir);
    // Forward what was checked, not the raw line.
    if ("forward" in decision) server.stdin.write(`${JSON.stringify(decision.forward)}\n`);
    else if ("reply" in decision) send(decision.reply);
  })
  .on("close", () => server.stdin.end());

createInterface({ input: server.stdout }).on("line", (line) => {
  const message = parse(line);
  if (message !== undefined) send(filterResponse(message));
});

server.on("error", (error) => {
  console.error(`can't start the KiCad MCP server: ${error.message}`);
  process.exit(1);
});
server.on("exit", (code) => {
  process.exitCode = code ?? 1;
  process.stdin.destroy();
});
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill(signal));
