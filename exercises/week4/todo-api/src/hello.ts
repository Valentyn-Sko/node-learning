import Fastify from "fastify";

const app = Fastify({ logger: true });

app.get("/hello", async () => {
  return { message: "Привет из Fastify" };
});

app.get("/hello/:name", async (req) => {
  const { name } = req.params as { name: string };
  return { message: `Привет, ${name}` };
});

app.get("/todos", async () => {
  return { items: todos };
});

app.post("/todos", async (req, reply) => {
  const todo = create(req.body);
  return reply.code(201).header("location", `/todos/${todo.id}`).send(todo);
});

await app.listen({ port: 3000, host: "127.0.0.1" });
