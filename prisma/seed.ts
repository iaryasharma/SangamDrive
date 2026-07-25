/**
 * Dev-only seed — never run against production.
 * Creates a placeholder User row for local Prisma exploration.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const demoUserId = "00000000-0000-4000-8000-000000000001";

  await prisma.user.upsert({
    where: { id: demoUserId },
    update: { email: "demo@sangamdrive.local" },
    create: {
      id: demoUserId,
      email: "demo@sangamdrive.local",
    },
  });

  console.log("Seeded demo user:", demoUserId);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
