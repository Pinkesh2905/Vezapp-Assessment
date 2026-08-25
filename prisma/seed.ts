import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import bcrypt from 'bcryptjs';

function createSeedClient(): PrismaClient {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (tursoUrl && (tursoUrl.startsWith('libsql://') || tursoUrl.startsWith('https://'))) {
    console.log(`Seeding against Turso: ${tursoUrl}`);
    const adapter = new PrismaLibSql({ url: tursoUrl, authToken });
    return new PrismaClient({ adapter });
  }

  console.log('Seeding against local SQLite.');
  return new PrismaClient();
}

const prisma = createSeedClient();

async function main() {
  console.log('Seeding database...');

  // 1. Seed Admin User (username: admin, password: vezapp2026)
  const passwordHash = await bcrypt.hash('vezapp2026', 10);
  const admin = await prisma.admin.upsert({
    where: { username: 'admin' },
    update: { passwordHash },
    create: {
      username: 'admin',
      passwordHash,
    },
  });
  console.log(`Admin user initialized: ${admin.username}`);

  // Clear existing question bank to re-seed cleanly
  await prisma.candidateResponse.deleteMany();
  await prisma.testQuestion.deleteMany();
  await prisma.testSession.deleteMany();
  await prisma.testTemplate.deleteMany();
  await prisma.question.deleteMany();

  // 2. Seed Questions
  const questionsData = [
    // --- MySQL Theory (6 questions) ---
    {
      category: 'mysql_theory',
      questionType: 'mcq',
      difficulty: 'easy',
      questionText: 'Which SQL clause is used to filter the results of an aggregate function like SUM() or COUNT()?',
      options: JSON.stringify(['WHERE', 'HAVING', 'GROUP BY', 'ORDER BY']),
      correctAnswer: 'HAVING',
      explanation: 'The HAVING clause was added to SQL because the WHERE keyword could not be used with aggregate functions.',
    },
    {
      category: 'mysql_theory',
      questionType: 'mcq',
      difficulty: 'easy',
      questionText: 'What is the primary difference between UNION and UNION ALL in SQL?',
      options: JSON.stringify([
        'UNION ALL combines rows from multiple tables, UNION joins columns',
        'UNION removes duplicate rows, UNION ALL preserves duplicates',
        'UNION ALL sorts the results automatically, UNION does not',
        'There is no functional difference between them'
      ]),
      correctAnswer: 'UNION removes duplicate rows, UNION ALL preserves duplicates',
      explanation: 'UNION performs a distinct check to eliminate duplicates, while UNION ALL returns all records from both queries.',
    },
    {
      category: 'mysql_theory',
      questionType: 'mcq',
      difficulty: 'medium',
      questionText: 'Which join type returns all rows from the left table and matched rows from the right table, filling with NULL when there is no match?',
      options: JSON.stringify(['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL OUTER JOIN']),
      correctAnswer: 'LEFT JOIN',
      explanation: 'LEFT JOIN (or LEFT OUTER JOIN) returns all records from the left table, and the matched records from the right table. NULL is returned if no match is found.',
    },
    {
      category: 'mysql_theory',
      questionType: 'mcq',
      difficulty: 'medium',
      questionText: 'What does the SQL command `COALESCE(val1, val2, val3)` return?',
      options: JSON.stringify([
        'The maximum non-null value among the arguments',
        'The first non-null expression in the list',
        'A concatenated string of all non-null values',
        'True if any of the values is NULL'
      ]),
      correctAnswer: 'The first non-null expression in the list',
      explanation: 'COALESCE evaluates arguments in order and returns the current value of the first expression that initially does not evaluate to NULL.',
    },
    {
      category: 'mysql_theory',
      questionType: 'short_answer',
      difficulty: 'medium',
      questionText: 'Explain the difference between `WHERE` and `HAVING` in 2-3 sentences.',
      correctAnswer: 'WHERE filters individual rows before any grouping or aggregation takes place. HAVING filters groups of rows after aggregate functions (like SUM, COUNT, AVG) have been applied.',
      explanation: 'Subjective question evaluating clear understanding of execution order in SQL queries.',
    },
    {
      category: 'mysql_theory',
      questionType: 'short_answer',
      difficulty: 'hard',
      questionText: 'Explain what a Window Function (e.g. `ROW_NUMBER() OVER (...)`) does in SQL and how it differs from a `GROUP BY` clause.',
      correctAnswer: 'A window function performs a calculation across a set of table rows that are related to the current row, but unlike GROUP BY, it does not collapse the rows into a single summary row. Each row retains its individual identity while displaying the aggregated window calculation.',
      explanation: 'Evaluates advanced SQL concepts regarding analytical functions.',
    },

    // --- MySQL Practical (6 questions) ---
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'easy',
      questionText: 'Write a SQL query to retrieve all employees from the `Engineering` department, showing `emp_id`, `emp_name`, and `salary`, ordered by `salary` descending.',
      schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
      expectedResultSet: JSON.stringify({
        columns: ['emp_id', 'emp_name', 'salary'],
        rows: [
          [8, 'Hannah Abbott', 98000.0],
          [2, 'Bob Jones', 92000.0],
          [1, 'Alice Smith', 85000.0]
        ]
      }),
      orderSensitive: true,
      explanation: 'Query filters by department = "Engineering", selects 3 columns, and orders by salary DESC.',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'easy',
      questionText: 'Write a SQL query to find the total revenue (sum of `amount`) generated from all orders. Alias the result column as `total_revenue`.',
      schemaReference: 'orders(order_id, customer_id, product, amount, order_date)',
      expectedResultSet: JSON.stringify({
        columns: ['total_revenue'],
        rows: [[59100.0]]
      }),
      orderSensitive: false,
      explanation: 'Uses aggregate SUM(amount) AS total_revenue.',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'medium',
      questionText: 'Write a SQL query to count the number of orders and calculate total spend for each customer. Return `customer_id`, `order_count`, and `total_spend`. Order by `total_spend` descending.',
      schemaReference: 'orders(order_id, customer_id, product, amount, order_date)',
      expectedResultSet: JSON.stringify({
        columns: ['customer_id', 'order_count', 'total_spend'],
        rows: [
          [102, 2, 14500.0],
          [104, 1, 15000.0],
          [106, 1, 12000.0],
          [101, 3, 8300.0],
          [103, 1, 4500.0],
          [105, 1, 4500.0]
        ]
      }),
      orderSensitive: false,
      explanation: 'GROUP BY customer_id with COUNT(order_id) AS order_count, SUM(amount) AS total_spend.',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'medium',
      questionText: 'Write a SQL query joining `orders` and `customers` to return `customer_name`, `product`, and `amount` for all orders placed by customers located in `New York`.',
      schemaReference: 'customers(customer_id, customer_name, city)\norders(order_id, customer_id, product, amount, order_date)',
      expectedResultSet: JSON.stringify({
        columns: ['customer_name', 'product', 'amount'],
        rows: [
          ['Acme Corp', 'Analytics Suite', 4500.0],
          ['Acme Corp', 'Cloud Storage Addon', 800.0],
          ['Delta Co', 'Enterprise Dashboard', 15000.0],
          ['Acme Corp', 'API Access License', 3000.0]
        ]
      }),
      orderSensitive: false,
      explanation: 'JOIN orders ON customer_id WHERE city = "New York".',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'hard',
      questionText: 'Write a SQL query to find the department with the highest average employee salary. Return `department` and `avg_salary` (rounded or raw value).',
      schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
      expectedResultSet: JSON.stringify({
        columns: ['department', 'avg_salary'],
        rows: [['Engineering', 91666.66666666667]]
      }),
      orderSensitive: false,
      explanation: 'GROUP BY department ORDER BY AVG(salary) DESC LIMIT 1.',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'hard',
      questionText: 'Write a SQL query to find all customers who have placed orders with a total amount greater than 10,000. Return `customer_name` and `total_amount`.',
      schemaReference: 'customers(customer_id, customer_name, city)\norders(order_id, customer_id, product, amount, order_date)',
      expectedResultSet: JSON.stringify({
        columns: ['customer_name', 'total_amount'],
        rows: [
          ['Beta Industries', 14500.0],
          ['Delta Co', 15000.0],
          ['Zeta Partners', 12000.0]
        ]
      }),
      orderSensitive: false,
      explanation: 'JOIN with GROUP BY customer_name HAVING SUM(amount) > 10000.',
    },

    // --- Excel Formula (6 questions) ---
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'easy',
      questionText: 'Write an Excel formula to calculate the total sum of cells in range B2 through B10.',
      sampleGridData: JSON.stringify({
        headers: ['A (Region)', 'B (Sales)', 'C (Target)'],
        rows: [
          ['North', 1500, 1200],
          ['South', 2300, 2000],
          ['East', 1800, 1500],
          ['West', 3100, 3000],
          ['Central', 2100, 2000]
        ]
      }),
      acceptableFormulas: JSON.stringify(['=SUM(B2:B10)', 'SUM(B2:B10)', '=SUM(B2:B6)', 'SUM(B2:B6)']),
      explanation: 'Evaluates standard range summation using SUM function.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'easy',
      questionText: 'Write an Excel formula to check if the value in cell B2 is greater than or equal to C2. If true return "Met", otherwise return "Missed".',
      sampleGridData: JSON.stringify({
        headers: ['A (Rep)', 'B (Actual)', 'C (Quota)'],
        rows: [
          ['John', 45000, 40000],
          ['Sarah', 38000, 40000]
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=IF(B2>=C2, "Met", "Missed")',
        'IF(B2>=C2, "Met", "Missed")',
        '=IF(B2>=C2,"Met","Missed")',
        'IF(B2>=C2,"Met","Missed")'
      ]),
      explanation: 'Evaluates conditional IF statements with text output.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'medium',
      questionText: 'Write an Excel formula to sum all sales in column B (range B2:B20) where the region in column A (range A2:A20) is equal to "North".',
      sampleGridData: JSON.stringify({
        headers: ['A (Region)', 'B (Sales)'],
        rows: [
          ['North', 500],
          ['South', 750],
          ['North', 620],
          ['West', 900]
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=SUMIF(A2:A20, "North", B2:B20)',
        'SUMIF(A2:A20, "North", B2:B20)',
        '=SUMIF(A2:A20,"North",B2:B20)',
        'SUMIF(A2:A20,"North",B2:B20)',
        '=SUMIFS(B2:B20, A2:A20, "North")',
        'SUMIFS(B2:B20, A2:A20, "North")'
      ]),
      explanation: 'Evaluates single-condition range summation using SUMIF or SUMIFS.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'medium',
      questionText: 'Write a VLOOKUP formula to find the Salary of Employee ID "E103" from a table in range A2:D50, where Salary is in column 4 (exact match required). Employee ID is in cell F2.',
      sampleGridData: JSON.stringify({
        headers: ['A (Emp ID)', 'B (Name)', 'C (Dept)', 'D (Salary)'],
        rows: [
          ['E101', 'Alice', 'Engineering', 85000],
          ['E102', 'Bob', 'HR', 62000],
          ['E103', 'Carol', 'Analytics', 78000]
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=VLOOKUP(F2, A2:D50, 4, FALSE)',
        'VLOOKUP(F2, A2:D50, 4, FALSE)',
        '=VLOOKUP(F2, A2:D50, 4, 0)',
        'VLOOKUP(F2, A2:D50, 4, 0)',
        '=XLOOKUP(F2, A2:A50, D2:D50)',
        'XLOOKUP(F2, A2:A50, D2:D50)',
        '=INDEX(D2:D50, MATCH(F2, A2:A50, 0))',
        'INDEX(D2:D50, MATCH(F2, A2:A50, 0))'
      ]),
      explanation: 'Evaluates lookup functions (VLOOKUP, XLOOKUP, or INDEX/MATCH).',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'hard',
      questionText: 'Write a formula to calculate the average sales (range B2:B50) for reps who belong to "East" region (range A2:A50) AND have experience > 3 years (range C2:C50).',
      sampleGridData: JSON.stringify({
        headers: ['A (Region)', 'B (Sales)', 'C (Yrs Exp)'],
        rows: [
          ['East', 45000, 5],
          ['East', 32000, 2],
          ['West', 50000, 4],
          ['East', 48000, 4]
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=AVERAGEIFS(B2:B50, A2:A50, "East", C2:C50, ">3")',
        'AVERAGEIFS(B2:B50, A2:A50, "East", C2:C50, ">3")',
        '=AVERAGEIFS(B2:B50,A2:A50,"East",C2:C50,">3")',
        'AVERAGEIFS(B2:B50,A2:A50,"East",C2:C50,">3")'
      ]),
      explanation: 'Evaluates multi-condition averaging using AVERAGEIFS.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'hard',
      questionText: 'Write a formula to extract the domain name from an email address in cell A2 (e.g., if A2 is "user@company.com", return "company.com").',
      sampleGridData: JSON.stringify({
        headers: ['A (Email)', 'B (Domain)'],
        rows: [
          ['john.doe@vezapp.com', 'vezapp.com'],
          ['sarah@analytics.io', 'analytics.io']
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=MID(A2, FIND("@", A2) + 1, LEN(A2))',
        'MID(A2, FIND("@", A2) + 1, LEN(A2))',
        '=RIGHT(A2, LEN(A2) - FIND("@", A2))',
        'RIGHT(A2, LEN(A2) - FIND("@", A2))',
        '=TEXTAFTER(A2, "@")',
        'TEXTAFTER(A2, "@")'
      ]),
      explanation: 'Evaluates string manipulation formulas (MID/FIND, RIGHT/LEN, or TEXTAFTER).',
    },

    // --- Power BI / Looker Studio (6 questions) ---
    {
      category: 'powerbi_looker',
      questionType: 'mcq',
      difficulty: 'easy',
      questionText: 'In Power BI, what is the primary difference between a Calculated Column and a Measure?',
      options: JSON.stringify([
        'Calculated Columns evaluate during data refresh and consume RAM; Measures evaluate on the fly based on filter context',
        'Measures can only be created using M code in Power Query; Calculated Columns are created in DAX',
        'Calculated Columns compress data better than Measures in all situations',
        'Measures can be visualized in cards, but Calculated Columns cannot be added to visuals'
      ]),
      correctAnswer: 'Calculated Columns evaluate during data refresh and consume RAM; Measures evaluate on the fly based on filter context',
      explanation: 'Calculated columns are evaluated row-by-row at refresh and stored in memory, while measures are calculated dynamically per visual interaction/filter context.',
    },
    {
      category: 'powerbi_looker',
      questionType: 'mcq',
      difficulty: 'easy',
      questionText: 'In DAX, which function is used to override or modify the current filter context during calculation?',
      options: JSON.stringify(['FILTER', 'CALCULATE', 'SUMX', 'ALLSELECTED']),
      correctAnswer: 'CALCULATE',
      explanation: 'CALCULATE is the most important DAX function. It evaluates an expression in a modified filter context.',
    },
    {
      category: 'powerbi_looker',
      questionType: 'mcq',
      difficulty: 'medium',
      questionText: 'In Looker Studio (formerly Google Data Studio), what is a "Blended Data Source"?',
      options: JSON.stringify([
        'A join of up to 5 data sources on common join keys, created directly within the report',
        'A feature that converts CSV files automatically into BigQuery tables',
        'A tool for automatically generating AI insights from single tables',
        'A method of sharing dashboard permissions across multiple organization domains'
      ]),
      correctAnswer: 'A join of up to 5 data sources on common join keys, created directly within the report',
      explanation: 'Data blending in Looker Studio lets you join records from multiple data sources based on matching dimension fields (join keys).',
    },
    {
      category: 'powerbi_looker',
      questionType: 'mcq',
      difficulty: 'medium',
      questionText: 'Which schema layout is considered the best practice standard for dimensional modeling in BI tools like Power BI?',
      options: JSON.stringify(['Normalized 3NF Schema', 'Star Schema', 'Flat Wide Table Schema', 'Graph Schema']),
      correctAnswer: 'Star Schema',
      explanation: 'Star Schema with centralized Fact tables surrounded by Dimension tables is the optimal model for Power BI VertiPaq engine performance and simplicity.',
    },
    {
      category: 'powerbi_looker',
      questionType: 'short_answer',
      difficulty: 'medium',
      questionText: 'Explain the concept of "Filter Context" vs "Row Context" in Power BI DAX.',
      correctAnswer: 'Row Context refers to the current row being evaluated during calculated column creation or iterator functions (like SUMX). Filter Context refers to the set of active filters applied to the data model through slicers, report filters, and visual interactions before calculation occurs.',
      explanation: 'Subjective question evaluating foundational DAX context concepts.',
    },
    {
      category: 'powerbi_looker',
      questionType: 'short_answer',
      difficulty: 'hard',
      questionText: 'Scenario: Your dashboard is loading slowly because a report page contains 15 visual cards each querying a large 10M row table. What 3 performance optimization steps would you recommend?',
      correctAnswer: '1. Group or consolidate visual cards into combined visual elements or metrics. 2. Ensure Star Schema with lean data types and push transformations upstream to SQL engine or Power Query. 3. Use Performance Analyzer in Power BI to identify bottleneck DAX measures and optimize CALCULATE/SUMX expressions or create aggregation tables.',
      explanation: 'Scenario-based question assessing practical dashboard performance tuning experience.',
    },
  ];

  for (const q of questionsData) {
    await prisma.question.create({ data: q });
  }
  console.log(`Seeded ${questionsData.length} questions across 4 categories.`);

  // 3. Seed Standard Test Template
  const questions = await prisma.question.findMany();
  const testTemplate = await prisma.testTemplate.create({
    data: {
      name: 'Standard Data Analyst Assessment',
      description: 'Comprehensive test covering MySQL Theory, Practical SQL, Excel Formulas, and Power BI / Looker Studio concepts.',
      timeLimitMinutes: 60,
      mysqlTheoryCount: 6,
      mysqlPracticalCount: 6,
      excelFormulaCount: 6,
      powerbiCount: 6,
      isActive: true,
      testQuestions: {
        create: questions.map((q: any, idx: number) => ({
          questionId: q.id,
          sectionOrder: idx + 1,
        })),
      },
    },
  });
  console.log(`Seeded default Test Template: "${testTemplate.name}" with ${questions.length} questions.`);

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
