import type { FastifyInstance } from "fastify";

const clampGrade = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

export default async function studentsRoutes(app: FastifyInstance) {
  app.get("/api/students", async () => {
    const students = await app.prisma.student.findMany({
      orderBy: { name: "asc" }
    });
    return { students };
  });

  app.patch<{
    Params: { id: string };
    Body: { grade?: number };
  }>("/api/students/:id", async (request, reply) => {
    const { id } = request.params;
    const { grade } = request.body ?? {};

    if (typeof grade !== "number" || Number.isNaN(grade)) {
      return reply.status(400).send({ error: "grade must be a number" });
    }

    const clamped = clampGrade(grade);

    try {
      const student = await app.prisma.student.update({
        where: { id },
        data: { grade: clamped }
      });
      return { student };
    } catch (error) {
      request.log.error({ error }, "Failed to update student grade");
      return reply.status(404).send({ error: "Student not found" });
    }
  });

  app.patch<{
    Body: {
      ids?: string[];
      mode?: "set" | "adjust";
      value?: number;
    };
  }>("/api/students/bulk", async (request, reply) => {
    const { ids, mode = "set", value } = request.body ?? {};

    if (!Array.isArray(ids) || ids.length === 0) {
      return reply.status(400).send({ error: "ids must be a non-empty array" });
    }

    if (mode !== "set" && mode !== "adjust") {
      return reply.status(400).send({ error: "mode must be 'set' or 'adjust'" });
    }

    if (typeof value !== "number" || Number.isNaN(value)) {
      return reply.status(400).send({ error: "value must be a number" });
    }

    const students = await app.prisma.student.findMany({
      where: { id: { in: ids } }
    });

    if (students.length === 0) {
      return reply.status(404).send({ error: "No matching students found" });
    }

    const updates = students.map((student) => {
      const nextGrade = mode === "set" ? value : student.grade + value;
      return {
        id: student.id,
        grade: clampGrade(nextGrade)
      };
    });

    const results = await Promise.all(
      updates.map((entry) =>
        app.prisma.student.update({
          where: { id: entry.id },
          data: { grade: entry.grade }
        })
      )
    );

    return { students: results };
  });
}
