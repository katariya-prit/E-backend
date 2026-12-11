import fp from "fastify-plugin";
import { PrismaClient } from "@prisma/client";
import { getDatabaseUrl } from "../config/database.ts";

declare module "fastify" {
  interface FastifyInstance {
    prisma: PrismaClient;
  }
}

export default fp(async (app) => {
  const prisma = new PrismaClient({ datasourceUrl: getDatabaseUrl() });

  await prisma.$connect();
  app.log.info("Database connected");

  app.decorate("prisma", prisma);
  app.addHook("onClose", async () => {
    await prisma.$disconnect();
  });
});