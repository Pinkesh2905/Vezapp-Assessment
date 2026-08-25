import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

const url = process.env.TURSO_DATABASE_URL || 'libsql://vezapp-db-pinkesh2905.aws-ap-south-1.turso.io';
const authToken = process.env.TURSO_AUTH_TOKEN || 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3ODc2NTU3NzEsImlkIjoiMDFhMDMzOWMtZjQwMS03NjFmLWEyZDAtZTdlNjA3ZmIwOTExIiwia2lkIjoiRnM4blY1VnpSbmdhdXNkQVpVakV5blNtdXk4M1VwNVRmcGZFeVlydDZsQSIsInJpZCI6Ijc4ZjQwNTUzLTY0ZGUtNGE1Yy05NjE0LTdjYjhjMWMzZTViMyJ9.E1FG4o3hfCM54j7X_35jipUOiVfET9jRfV0BUL97N1KvCWnxTewHA5v1941OuwZOUugsblt0tRngck4kGGWpAQ';

function getClient() {
  if (url && (url.startsWith('libsql://') || url.startsWith('https://'))) {
    console.log(`Connecting to Turso: ${url}`);
    const adapter = new PrismaLibSql({ url, authToken });
    return new PrismaClient({ adapter });
  }
  console.log('Connecting to local SQLite.');
  return new PrismaClient();
}

const prisma = getClient();

const newPracticalQuestions = [
  // ─── EASY (4 Questions) ──────────────────────────────────────────────────
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'easy',
    questionText: 'Write a SQL query to retrieve a unique (distinct) list of all cities where customers are located, ordered alphabetically in ascending order.',
    schemaReference: 'customers(customer_id, customer_name, city)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['city'],
      rows: [['Chicago'], ['New York'], ['San Francisco'], ['Seattle']],
    }),
    orderSensitive: true,
    explanation: 'SELECT DISTINCT city FROM customers ORDER BY city ASC;',
  },
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'easy',
    questionText: 'Write a SQL query to find all employees in the `Analytics` department with a salary greater than or equal to 80,000. Return `emp_id`, `emp_name`, and `salary`.',
    schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['emp_id', 'emp_name', 'salary'],
      rows: [[4, 'Diana Prince', 82000]],
    }),
    orderSensitive: false,
    explanation: "SELECT emp_id, emp_name, salary FROM employees WHERE department = 'Analytics' AND salary >= 80000;",
  },
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'easy',
    questionText: 'Write a SQL query to count how many orders were placed for each `product`. Return the `product` and the order count aliased as `order_count`, ordered by `order_count` descending.',
    schemaReference: 'orders(order_id, customer_id, product, amount, order_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['product', 'order_count'],
      rows: [
        ['Analytics Suite', 3],
        ['Data Pipeline Pro', 2],
        ['API Access License', 1],
        ['Cloud Storage Addon', 1],
        ['Enterprise Dashboard', 1],
        ['Support Package', 1],
      ],
    }),
    orderSensitive: false,
    explanation: 'SELECT product, COUNT(*) AS order_count FROM orders GROUP BY product ORDER BY order_count DESC;',
  },
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'easy',
    questionText: 'Write a SQL query to calculate the minimum, maximum, and average order `amount` across all orders. Alias the columns as `min_amount`, `max_amount`, and `avg_amount`.',
    schemaReference: 'orders(order_id, customer_id, product, amount, order_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['min_amount', 'max_amount', 'avg_amount'],
      rows: [[800, 15000, 6533.333333333333]],
    }),
    orderSensitive: false,
    explanation: 'SELECT MIN(amount) AS min_amount, MAX(amount) AS max_amount, AVG(amount) AS avg_amount FROM orders;',
  },

  // ─── MEDIUM (4 Questions) ────────────────────────────────────────────────
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'medium',
    questionText: 'Write a SQL query joining `customers` and `orders` to find the total order amount for each customer located in `Chicago` or `San Francisco`. Return `customer_name`, `city`, and `total_spent` (sum of amount), ordered by `total_spent` descending.',
    schemaReference: 'customers(customer_id, customer_name, city)\norders(order_id, customer_id, product, amount, order_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['customer_name', 'city', 'total_spent'],
      rows: [
        ['Beta Industries', 'San Francisco', 14500],
        ['Zeta Partners', 'Chicago', 12000],
        ['Gamma Ltd', 'Chicago', 4500],
      ],
    }),
    orderSensitive: true,
    explanation: "SELECT c.customer_name, c.city, SUM(o.amount) AS total_spent FROM customers c JOIN orders o ON c.customer_id = o.customer_id WHERE c.city IN ('Chicago', 'San Francisco') GROUP BY c.customer_id, c.customer_name, c.city ORDER BY total_spent DESC;",
  },
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'medium',
    questionText: 'Write a SQL query to retrieve all orders placed in February 2024 (`order_date` starting with "2024-02"). Return `order_id`, `product`, `amount`, and `order_date`, ordered by `amount` descending.',
    schemaReference: 'orders(order_id, customer_id, product, amount, order_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['order_id', 'product', 'amount', 'order_date'],
      rows: [
        [1005, 'Enterprise Dashboard', 15000, '2024-02-14'],
        [1004, 'Analytics Suite', 4500, '2024-02-10'],
        [1003, 'Cloud Storage Addon', 800, '2024-02-01'],
      ],
    }),
    orderSensitive: true,
    explanation: "SELECT order_id, product, amount, order_date FROM orders WHERE order_date LIKE '2024-02%' ORDER BY amount DESC;",
  },
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'medium',
    questionText: 'Write a SQL query to find all employees whose `salary` is strictly higher than the overall company average salary. Return `emp_name`, `department`, and `salary`, ordered by `salary` descending.',
    schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['emp_name', 'department', 'salary'],
      rows: [
        ['Hannah Abbott', 'Engineering', 98000],
        ['Bob Jones', 'Engineering', 92000],
        ['Alice Smith', 'Engineering', 85000],
        ['Diana Prince', 'Analytics', 82000],
      ],
    }),
    orderSensitive: true,
    explanation: 'SELECT emp_name, department, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees) ORDER BY salary DESC;',
  },
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'medium',
    questionText: 'Write a SQL query to find all departments that have at least 2 employees and an average salary of 75,000 or higher. Return `department`, `emp_count` (number of employees), and `avg_salary` (average salary).',
    schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['department', 'emp_count', 'avg_salary'],
      rows: [
        ['Analytics', 2, 78500],
        ['Engineering', 3, 91666.66666666667],
      ],
    }),
    orderSensitive: false,
    explanation: 'SELECT department, COUNT(*) AS emp_count, AVG(salary) AS avg_salary FROM employees GROUP BY department HAVING COUNT(*) >= 2 AND AVG(salary) >= 75000;',
  },

  // ─── HARD (2 Questions) ──────────────────────────────────────────────────
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'hard',
    questionText: 'Write a SQL query to find all customers who have placed more than 1 order with an amount of 3,000 or higher. Return `customer_id`, `customer_name`, and the count of such orders aliased as `large_order_count`.',
    schemaReference: 'customers(customer_id, customer_name, city)\norders(order_id, customer_id, product, amount, order_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['customer_id', 'customer_name', 'large_order_count'],
      rows: [[101, 'Acme Corp', 2]],
    }),
    orderSensitive: false,
    explanation: 'SELECT c.customer_id, c.customer_name, COUNT(o.order_id) AS large_order_count FROM customers c JOIN orders o ON c.customer_id = o.customer_id WHERE o.amount >= 3000 GROUP BY c.customer_id, c.customer_name HAVING COUNT(o.order_id) > 1;',
  },
  {
    category: 'mysql_practical',
    questionType: 'sql_query',
    difficulty: 'hard',
    questionText: 'Write a SQL query using the window function `AVG() OVER (PARTITION BY ...)` to calculate the difference between each employee’s salary and their department’s average salary. Return `emp_name`, `department`, `salary`, and `diff_from_dept_avg` (calculated as `salary - AVG(salary) OVER (PARTITION BY department)`). Order by `department` ASC, `salary` DESC.',
    schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
    expectedStatementType: 'select',
    expectedResultSet: JSON.stringify({
      columns: ['emp_name', 'department', 'salary', 'diff_from_dept_avg'],
      rows: [
        ['Diana Prince', 'Analytics', 82000, 3500],
        ['Charlie Brown', 'Analytics', 75000, -3500],
        ['Hannah Abbott', 'Engineering', 98000, 6333.333333333334],
        ['Bob Jones', 'Engineering', 92000, 333.33333333333337],
        ['Alice Smith', 'Engineering', 85000, -6666.666666666666],
        ['Evan Wright', 'Marketing', 68000, 0],
        ['Fiona Gallagher', 'Sales', 71000, 3000],
        ['George Clark', 'Sales', 65000, -3000],
      ],
    }),
    orderSensitive: true,
    explanation: 'SELECT emp_name, department, salary, (salary - AVG(salary) OVER (PARTITION BY department)) AS diff_from_dept_avg FROM employees ORDER BY department ASC, salary DESC;',
  },
];

async function main() {
  console.log('Seeding 10 new MySQL Practical Questions into Production Database...');

  let insertedCount = 0;
  for (const q of newPracticalQuestions) {
    // Check if question with same text already exists
    const existing = await prisma.question.findFirst({
      where: {
        questionText: q.questionText,
      },
    });

    if (existing) {
      console.log(`⚠️ Question already exists: "${q.questionText.slice(0, 50)}..."`);
      continue;
    }

    const created = await prisma.question.create({
      data: q,
    });
    insertedCount++;
    console.log(`✓ [${q.difficulty.toUpperCase()}] Added question (ID: ${created.id}): "${q.questionText.slice(0, 60)}..."`);
  }

  console.log(`\n🎉 Successfully inserted ${insertedCount} new MySQL Practical Questions!`);

  // Breakdown summary
  const summary = await prisma.question.groupBy({
    by: ['category', 'difficulty'],
    _count: true,
  });
  console.log('\nUpdated Questions Breakdown in Database:');
  console.table(summary);

  const total = await prisma.question.count();
  console.log(`Total questions in DB: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
