import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("Updating COMPLETED patients to WAITING temporarily...");
    await prisma.$executeRaw`UPDATE "Patient" SET status = 'WAITING' WHERE status = 'COMPLETED'`;
    console.log("Done.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
