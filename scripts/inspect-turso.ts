import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN first.');

const adapter = new PrismaLibSql({ url, authToken });
const prisma = new PrismaClient({ adapter });

async function check() {
  const counts = await prisma.question.groupBy({
    by: ['category', 'difficulty'],
    _count: true,
  });
  console.log('Current Turso Questions Breakdown:');
  console.table(counts);

  const practicals = await prisma.question.findMany({
    where: { category: 'mysql_practical' },
    select: { id: true, difficulty: true, questionText: true },
  });
  console.log('Current Practical Questions:');
  console.log(practicals);

  const total = await prisma.question.count();
  console.log(`Total questions in DB: ${total}`);

  await prisma.$disconnect();
}

check().catch(console.error);
