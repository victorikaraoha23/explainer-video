#!/usr/bin/env node
/** MCP interface for the canonical production playbook and shot contract. */
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const RESOURCES = {
  production_playbook: "docs/PRODUCTION_PLAYBOOK.md",
  shot_spec_template: "docs/SHOT_SPEC_TEMPLATE.md",
  visual_style: "styles/teded-editorial-cutout/STYLE.md",
  architecture: "docs/ARCHITECTURE.md",
};
const TOOLS = [
  { name: "get_production_document", description: "Read a mandatory production document. Available: production_playbook, shot_spec_template, visual_style, architecture.", inputSchema: { type: "object", properties: { document: { type: "string", enum: Object.keys(RESOURCES) } }, required: ["document"] } },
  { name: "get_pilot_source", description: "Read the current hidden-economics pilot source for implementation work.", inputSchema: { type: "object", properties: { file: { type: "string", enum: ["pilots/hidden-economics/supermarket-paper-cutout.js", "pilots/hidden-economics/index.html"] } }, required: ["file"] } },
];

function response(id, result) { return { jsonrpc: "2.0", id, result }; }
function handle(message) {
  const { id, method, params = {} } = message;
  if (method === "initialize") return response(id, { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "storybook-paper-cut-production", version: "1.0.0" } });
  if (method === "ping") return response(id, {});
  if (method === "tools/list") return response(id, { tools: TOOLS });
  if (method === "tools/call") {
    let rel;
    if (params.name === "get_production_document") rel = RESOURCES[params.arguments?.document];
    if (params.name === "get_pilot_source") rel = params.arguments?.file;
    if (!rel) return response(id, { isError: true, content: [{ type: "text", text: "Unknown tool or document." }] });
    const absolute = path.resolve(ROOT, rel);
    if (!absolute.startsWith(ROOT + path.sep) || !fs.existsSync(absolute)) return response(id, { isError: true, content: [{ type: "text", text: "Requested file is not available." }] });
    return response(id, { content: [{ type: "text", text: fs.readFileSync(absolute, "utf8") }] });
  }
  if (id === undefined) return null;
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  if (!line.trim()) return;
  try {
    const result = handle(JSON.parse(line));
    if (result) process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: error.message } }) + "\n");
  }
});
