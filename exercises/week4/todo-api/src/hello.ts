import Fastify from "fastify";

const app = Fastify({ logger: true });

app.get("/hello", async () => {
  return { message: "Привет из Fastify" };
});

app.get("/hello/:name", async (req) => {
  const { name } = req.params as { name: string };
  return { message: `Привет, ${name}` };
});

await app.listen({ port: 3000, host: "127.0.0.1" });
