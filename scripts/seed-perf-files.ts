/**
 * Seeds many File metadata rows for Phase 7 pagination / list performance checks.
 * Does not create Google Drive objects — local DB only.
 *
 * Usage:
 *   npx tsx scripts/seed-perf-files.ts <connectedAccountId> [count=2000]
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const accountId = process.argv[2];
  const count = Math.min(
    Math.max(Number(process.argv[3] ?? "2000") || 2000, 1),
    10_000,
  );

  if (!accountId) {
    console.error(
      "Usage: npx tsx scripts/seed-perf-files.ts <connectedAccountId> [count]",
    );
    process.exit(1);
  }

  const account = await prisma.connectedAccount.findUnique({
    where: { id: accountId },
    select: { id: true, googleEmail: true },
  });
  if (!account) {
    console.error("Connected account not found:", accountId);
    process.exit(1);
  }

  console.log(
    `Seeding ${count} files for ${account.googleEmail} (${account.id})…`,
  );

  const batchSize = 100;
  let created = 0;
  for (let offset = 0; offset < count; offset += batchSize) {
    const size = Math.min(batchSize, count - offset);
    const data = Array.from({ length: size }, (_, i) => {
      const n = offset + i + 1;
      const padded = String(n).padStart(5, "0");
      return {
        connectedAccountId: account.id,
        googleFileId: `perf-seed-${account.id}-${padded}`,
        name: `Perf Seed File ${padded}.txt`,
        mimeType: "text/plain",
        sizeBytes: BigInt(1024 * (n % 500)),
        webViewLink: null,
        thumbnailUrl: null,
        googleParentId: "root",
        isFolder: false,
        ownedByMe: true,
      };
    });

    await prisma.file.createMany({
      data,
      skipDuplicates: true,
    });
    created += size;
    process.stdout.write(`\r  ${created}/${count}`);
  }

  console.log("\nDone. Open /files and use Load more to exercise pagination.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
