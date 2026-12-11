import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { getDatabaseUrl } from "../src/config/database.ts";

const prisma = new PrismaClient({ datasourceUrl: getDatabaseUrl() });

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@example.com";
  const password = process.env.ADMIN_PASSWORD ?? "Admin@12345";

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: "Admin",
      email,
      password: await argon2.hash(password),
      role: "ADMIN",
    },
  });

  console.log(`Admin taiyar: ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());