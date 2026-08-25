import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

const url = process.env.TURSO_DATABASE_URL || 'libsql://vezapp-db-pinkesh2905.aws-ap-south-1.turso.io';
const authToken = process.env.TURSO_AUTH_TOKEN || 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3ODc2NTU3NzEsImlkIjoiMDFhMDMzOWMtZjQwMS03NjFmLWEyZDAtZTdlNjA3ZmIwOTExIiwia2lkIjoiRnM4blY1VnpSbmdhdXNkQVpVakV5blNtdXk4M1VwNVRmcGZFeVlydDZsQSIsInJpZCI6Ijc4ZjQwNTUzLTY0ZGUtNGE1Yy05NjE0LTdjYjhjMWMzZTViMyJ9.E1FG4o3hfCM54j7X_35jipUOiVfET9jRfV0BUL97N1KvCWnxTewHA5v1941OuwZOUugsblt0tRngck4kGGWpAQ';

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
