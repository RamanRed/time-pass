import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const doctor = await prisma.user.upsert({
    where: { aadhaarNumber: "111111111111" },
    update: {},
    create: {
      name: "Dr. Arun Sharma",
      role: "DOCTOR",
      aadhaarNumber: "111111111111",
    },
  });

  const nurse = await prisma.user.upsert({
    where: { aadhaarNumber: "000000000000" },
    update: {},
    create: {
      name: "Nurse Priya Patel",
      role: "NURSE",
      aadhaarNumber: "000000000000",
    },
  });

  console.log("Seeded users:");
  console.log(`  Doctor: ${doctor.name} (${doctor.aadhaarNumber})`);
  console.log(`  Nurse:  ${nurse.name} (${nurse.aadhaarNumber})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
