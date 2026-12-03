import { timingSafeEqual } from "node:crypto";
import http from "node:http";
import { agents, findAgent, publicAgent } from "./agents.js";

const port = Number(process.env.PORT || 8080);
const MAX_BODY = 8192;
const MAX_INSTRUCTION = 2000;

function send(res, status, body, type) {
  const payload = typeof body === "string" ? body : JSON.stringify(body);
  res.writeHead(status, { "content-type": type });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error("body too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function authorized(req) {
  const expected = process.env.OMNIS_API_TOKEN ?? "";
  if (!expected) return { ok: false, status: 503, error: "api token is not configured" };
  const header = req.headers.authorization ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  const got = Buffer.from(match?.[1] ?? "");
  const want = Buffer.from(expected);
  if (got.length !== want.length || !timingSafeEqual(got, want)) {
    return { ok: false, status: 401, error: "unauthorized" };
  }
  return { ok: true };
}

function buildPlan(agent, instruction) {
  if (agent.id === "broadcast") {
    return {
      summary: instruction,
      segments: ["Open", "Main conversation", "Questions", "Close"],
      commands: [],
      done: "The rundown can be read out loud without adding anything.",
    };
  }
  if (agent.id === "editor") {
    return {
      summary: instruction,
      gaps: ["What done looks like is not stated.", "No check is named."],
      commands: [],
      done: "Every gap is either filled or explicitly left out.",
    };
  }
  return {
    summary: instruction,
    files: ["src/server.js"],
    commands: ["node --check src/server.js"],
    done: "The listed files contain the change, every command exits 0, and GET /health still returns ok.",
  };
}

const server = http.createServer(async (req, res) => {
  const path = req.url?.split("?")[0] ?? "/";

  if (req.method === "GET" && path === "/health") {
    send(res, 200, { ok: true, name: "omnis-ai" }, "application/json");
    return;
  }

  const gate = authorized(req);
  if (!gate.ok) {
    send(res, gate.status, { ok: false, error: gate.error }, "application/json");
    return;
  }

  if (req.method === "GET" && path === "/agents") {
    send(res, 200, { ok: true, agents: agents.map(publicAgent) }, "application/json");
    return;
  }

  if (path === "/task") {
    if (req.method !== "POST") {
      send(res, 405, { ok: false, error: "use POST" }, "application/json");
      return;
    }
    try {
      const raw = await readBody(req);
      const parsed = raw ? JSON.parse(raw) : {};
      const agent = findAgent(typeof parsed.agent === "string" ? parsed.agent : "builder");
      const instruction = typeof parsed.instruction === "string" ? parsed.instruction.trim() : "";
      if (!agent) {
        send(res, 400, { ok: false, error: "unknown agent" }, "application/json");
        return;
      }
      if (!instruction) {
        send(res, 400, { ok: false, error: "instruction is required" }, "application/json");
        return;
      }
      if (instruction.length > MAX_INSTRUCTION) {
        send(res, 400, { ok: false, error: "instruction is too long" }, "application/json");
        return;
      }
      send(
        res,
        200,
        { ok: true, mode: "plan", agent: publicAgent(agent), instruction, plan: buildPlan(agent, instruction) },
        "application/json",
      );
    } catch (error) {
      const status = error.status === 413 ? 413 : 400;
      const message = status === 413 ? "body too large" : "instruction must be JSON";
      send(res, status, { ok: false, error: message }, "application/json");
    }
    return;
  }

  if (req.method === "GET" && path === "/") {
    send(res, 200, { ok: true, name: "omnis-ai", agents: agents.map((agent) => agent.id) }, "application/json");
    return;
  }

  send(res, 404, { ok: false, error: "not found" }, "application/json");
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Omnis AI listening on ${port}`);
});
