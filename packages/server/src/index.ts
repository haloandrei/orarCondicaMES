import { join, dirname } from "path";
import { fileURLToPath } from "url";
import Fastify from "fastify";
import cors from "@fastify/cors";
import dotenv from "dotenv";
import prismaPlugin from "./plugins/prisma";
import studentsRoutes from "./routes/students";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, "..", ".env") });

const app = Fastify({ logger: true });
await app.register(cors, { origin: true });
await app.register(prismaPlugin);
await app.register(studentsRoutes);

/** GET /api/health — simple service liveness */
app.get("/api/health", async () => ({ ok: true, service: "fastify", ts: Date.now() }));

/** GET /api/ping — returns {pong:true} and a random value */
app.get("/api/ping", async () => ({ pong: true, rnd: Math.random(), ts: Date.now() }));

/** GET /api/echo?msg=hi — echoes a query message */
app.get("/api/echo", async (req) => {
  const { msg = "" } = (req.query ?? {}) as { msg?: string };
  return { echo: String(msg), via: "query" };
});

/** POST /api/echo — echoes JSON {msg} */
app.post("/api/echo", async (req, res) => {
  const { msg } = (req.body ?? {}) as { msg?: string };
  if (typeof msg !== "string") return res.code(400).send({ error: "msg must be a string" });
  return { echo: msg, via: "body" };
});

/** GET /api/time/stream — server-sent events stream (optional but nice) */
app.get("/api/time/stream", async (req, reply) => {
  reply
    .raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*"
    });
  const timer = setInterval(() => {
    reply.raw.write(`data: ${JSON.stringify({ now: Date.now() })}\n\n`);
  }, 1000);
  req.raw.on("close", () => clearInterval(timer));
  return reply; // keep connection open
});

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "0.0.0.0";

app.listen({ port, host }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
