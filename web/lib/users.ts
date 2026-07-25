import { prisma } from "@/lib/prisma";

export async function ensureAppUser(user: {
  id: string;
  email?: string | null;
}) {
  return prisma.user.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      email: user.email ?? null,
    },
    update: {
      email: user.email ?? undefined,
    },
  });
}
