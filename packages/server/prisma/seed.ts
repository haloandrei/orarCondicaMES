import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const initialStudents = [
  { id: "s-1001", name: "Avery Johnson", cohort: "STEM 2024", advisor: "Dr. Wells", grade: 92 },
  { id: "s-1002", name: "Noor Patel", cohort: "Humanities 2025", advisor: "Prof. Greene", grade: 84 },
  { id: "s-1003", name: "Leo Garcia", cohort: "STEM 2024", advisor: "Dr. Wells", grade: 76 },
  { id: "s-1004", name: "Mina Cho", cohort: "Business 2023", advisor: "Ms. Hart", grade: 88 },
  { id: "s-1005", name: "Elias Kim", cohort: "Business 2023", advisor: "Ms. Hart", grade: 67 },
  { id: "s-1006", name: "Harper Singh", cohort: "Arts 2024", advisor: "Mr. Daniels", grade: 59 }
];

async function main() {
  for (const student of initialStudents) {
    await prisma.student.upsert({
      where: { id: student.id },
      update: student,
      create: student
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
