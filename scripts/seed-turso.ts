import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import bcrypt from 'bcryptjs';

const url = 'libsql://vezapp-db-pinkesh2905.aws-ap-south-1.turso.io';
const authToken = 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3ODc1NzIzOTgsImlkIjoiMDFhMDMzOWMtZjQwMS03NjFmLWEyZDAtZTdlNjA3ZmIwOTExIiwia2lkIjoiRnM4blY1VnpSbmdhdXNkQVpVakV5blNtdXk4M1VwNVRmcGZFeVlydDZsQSIsInJpZCI6Ijc4ZjQwNTUzLTY0ZGUtNGE1Yy05NjE0LTdjYjhjMWMzZTViMyJ9.vC8mRhKC_ZKk2vsYxhKRN_C087U1hMarN5NdUm5PZGNLHV9ExSGRfDU3m7zMTOzIlsRkkcDF-cobskmHDaKXDQ';

const adapter = new PrismaLibSql({ url, authToken });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Connecting to Turso cloud database and seeding...');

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
  console.log(`✓ Admin user initialized on Turso: ${admin.username}`);

  // Clear existing questions to re-seed cleanly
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
      explanation: 'LEFT JOIN (or LEFT OUTER JOIN) returns all records from the left table, and the matched records from the right table. The result is 0 records from the right side if there is no match.',
    },
    {
      category: 'mysql_theory',
      questionType: 'short_answer',
      difficulty: 'medium',
      questionText: 'Explain the difference between clustered and non-clustered indexes in MySQL (InnoDB).',
      options: null,
      correctAnswer: 'A clustered index determines the physical order of data in the table (by primary key in InnoDB). Leaf nodes contain actual data rows. A non-clustered index is a separate structure where leaf nodes contain pointers (the primary key value) to the data rows.',
      explanation: 'Clustered index stores data rows in the index structure itself (InnoDB uses the PK). Secondary indexes store the indexed column plus the primary key.',
    },
    {
      category: 'mysql_theory',
      questionType: 'mcq',
      difficulty: 'hard',
      questionText: 'In MySQL, what does the execution plan "Using temporary; Using filesort" in EXPLAIN output typically indicate?',
      options: JSON.stringify([
        'The query is using optimal indexes for sorting',
        'MySQL had to create an internal temporary table and perform a sort on disk/memory due to complex GROUP BY or ORDER BY without an index',
        'The query is running out of disk space',
        'The database is locked in read-only mode'
      ]),
      correctAnswer: 'MySQL had to create an internal temporary table and perform a sort on disk/memory due to complex GROUP BY or ORDER BY without an index',
      explanation: 'Using temporary and Using filesort means MySQL needs an extra pass with a temp table and external sort algorithm to satisfy ORDER BY / GROUP BY.',
    },
    {
      category: 'mysql_theory',
      questionType: 'short_answer',
      difficulty: 'hard',
      questionText: 'What are the ACID properties of database transactions, and how does InnoDB implement isolation?',
      options: null,
      correctAnswer: 'ACID stands for Atomicity, Consistency, Isolation, and Durability. InnoDB implements Isolation primarily using Multi-Version Concurrency Control (MVCC) with undo logs and next-key locking to prevent phantom reads at REPEATABLE READ isolation level.',
      explanation: 'Atomicity (all or nothing), Consistency (valid state), Isolation (independent transactions via MVCC/locks), Durability (persisted via redo logs).',
    },

    // --- MySQL Practical (6 questions) ---
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'easy',
      questionText: 'Write a SQL query to retrieve all employees from the `Engineering` department, showing `emp_id`, `emp_name`, and `salary`, ordered by `salary` descending.',
      schemaReference: 'Table: employees (emp_id INT, emp_name TEXT, department TEXT, salary REAL, join_date TEXT)',
      expectedStatementType: 'select',
      expectedResultSet: JSON.stringify({
        columns: ['emp_id', 'emp_name', 'salary'],
        rows: [
          [8, 'Hannah Abbott', 98000],
          [2, 'Bob Jones', 92000],
          [1, 'Alice Smith', 85000]
        ]
      }),
      orderSensitive: true,
      explanation: 'SELECT emp_id, emp_name, salary FROM employees WHERE department = "Engineering" ORDER BY salary DESC;',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'easy',
      questionText: 'Write a SQL query to find the total revenue (sum of `amount`) generated from all orders. Alias the result column as `total_revenue`.',
      schemaReference: 'Table: orders (order_id INT, customer_id INT, product TEXT, amount REAL, order_date TEXT)',
      expectedStatementType: 'select',
      expectedResultSet: JSON.stringify({
        columns: ['total_revenue'],
        rows: [[58800]]
      }),
      orderSensitive: false,
      explanation: 'SELECT SUM(amount) AS total_revenue FROM orders;',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'medium',
      questionText: 'Write a query to display each department and the average salary of its employees, aliasing the average as `avg_salary`. Round the average salary to 2 decimal places if applicable, and only include departments with more than 1 employee.',
      schemaReference: 'Table: employees (emp_id INT, emp_name TEXT, department TEXT, salary REAL, join_date TEXT)',
      expectedStatementType: 'select',
      expectedResultSet: JSON.stringify({
        columns: ['department', 'avg_salary'],
        rows: [
          ['Engineering', 91666.67],
          ['Marketing', 64000],
          ['Sales', 72000]
        ]
      }),
      orderSensitive: false,
      explanation: 'SELECT department, ROUND(AVG(salary), 2) AS avg_salary FROM employees GROUP BY department HAVING COUNT(*) > 1;',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'medium',
      questionText: 'Write a SQL query to list all customer names and their total spending (sum of order amounts). If a customer has made no orders, their total spending should show as 0 or NULL. Alias the spending column as `total_spent`. Order by `total_spent` descending.',
      schemaReference: 'Tables: customers (customer_id INT, customer_name TEXT, city TEXT), orders (order_id INT, customer_id INT, product TEXT, amount REAL, order_date TEXT)',
      expectedStatementType: 'select',
      expectedResultSet: JSON.stringify({
        columns: ['customer_name', 'total_spent'],
        rows: [
          ['Apex Tech', 23600],
          ['Nexus Industries', 17000],
          ['Acme Corp', 12500],
          ['Global Dynamics', 5700],
          ['Initech', null]
        ]
      }),
      orderSensitive: true,
      explanation: 'SELECT c.customer_name, SUM(o.amount) AS total_spent FROM customers c LEFT JOIN orders o ON c.customer_id = o.customer_id GROUP BY c.customer_id, c.customer_name ORDER BY total_spent DESC;',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'hard',
      questionText: 'Write a SQL query to find the 2nd highest salary from the `employees` table without using LIMIT or OFFSET. Alias the column as `second_highest_salary`.',
      schemaReference: 'Table: employees (emp_id INT, emp_name TEXT, department TEXT, salary REAL, join_date TEXT)',
      expectedStatementType: 'select',
      expectedResultSet: JSON.stringify({
        columns: ['second_highest_salary'],
        rows: [[92000]]
      }),
      orderSensitive: false,
      explanation: 'SELECT MAX(salary) AS second_highest_salary FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);',
    },
    {
      category: 'mysql_practical',
      questionType: 'sql_query',
      difficulty: 'hard',
      questionText: 'Insert a new employee into the `employees` table with `emp_id` = 10, `emp_name` = "Jessica Alba", `department` = "Data Science", `salary` = 105000, and `join_date` = "2024-01-15".',
      schemaReference: 'Table: employees (emp_id INT, emp_name TEXT, department TEXT, salary REAL, join_date TEXT)',
      expectedStatementType: 'insert',
      verificationQuery: 'SELECT emp_id, emp_name, department, salary, join_date FROM employees WHERE emp_id = 10;',
      expectedResultSet: JSON.stringify({
        columns: ['emp_id', 'emp_name', 'department', 'salary', 'join_date'],
        rows: [[10, 'Jessica Alba', 'Data Science', 105000, '2024-01-15']]
      }),
      orderSensitive: false,
      explanation: 'INSERT INTO employees (emp_id, emp_name, department, salary, join_date) VALUES (10, "Jessica Alba", "Data Science", 105000, "2024-01-15");',
    },

    // --- Excel Formulas (6 questions) ---
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'easy',
      questionText: 'Write an Excel formula to calculate the total sum of sales in column B from row 2 to row 10.',
      sampleGridData: JSON.stringify({
        headers: ['A (Rep)', 'B (Sales)'],
        rows: [
          ['John', 1200],
          ['Sarah', 1850],
          ['Mike', 950],
          ['Lisa', 2400],
          ['David', 1100],
          ['Emma', 3100],
          ['James', 1500],
          ['Olivia', 2200],
          ['Daniel', 1700],
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=SUM(B2:B10)',
        '=SUM(B2:B10)',
        'SUM(B2:B10)',
        '=SUM($B$2:$B$10)',
      ]),
      explanation: '=SUM(B2:B10) computes the total sum of the specified cell range.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'easy',
      questionText: 'Write an Excel formula to calculate the average score in column C from cell C2 to C15.',
      sampleGridData: JSON.stringify({
        headers: ['A (Student)', 'B (Grade)', 'C (Score)'],
        rows: [
          ['Alex', 'A', 88],
          ['Beth', 'B', 74],
          ['Carl', 'A', 92],
          ['Dana', 'C', 65],
          ['Evan', 'B', 81],
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=AVERAGE(C2:C15)',
        'AVERAGE(C2:C15)',
        '=AVERAGE($C$2:$C$15)',
      ]),
      explanation: '=AVERAGE(C2:C15) calculates the arithmetic mean of numbers in C2:C15.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'medium',
      questionText: 'Write an Excel formula that returns "Pass" if the score in cell D2 is greater than or equal to 50, otherwise returns "Fail".',
      sampleGridData: JSON.stringify({
        headers: ['A (ID)', 'B (Name)', 'C (Subject)', 'D (Score)', 'E (Result)'],
        rows: [
          ['101', 'Rahul', 'Math', 62, ''],
          ['102', 'Priya', 'Math', 45, ''],
          ['103', 'Amit', 'Math', 78, ''],
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=IF(D2>=50, "Pass", "Fail")',
        '=IF(D2>=50,"Pass","Fail")',
        '=IF(D2>=50, "Pass", "Fail")',
        '=IF(D2 >= 50, "Pass", "Fail")',
        '=IF($D$2>=50, "Pass", "Fail")',
        '=IF(D2>49, "Pass", "Fail")',
      ]),
      explanation: '=IF(D2>=50, "Pass", "Fail") evaluates condition D2>=50 and outputs Pass or Fail accordingly.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'medium',
      questionText: 'Write an Excel VLOOKUP formula to search for the Employee ID in cell F2 within the table range A2:D100, and return the Employee Name located in the 2nd column (exact match).',
      sampleGridData: JSON.stringify({
        headers: ['A (EmpID)', 'B (Name)', 'C (Dept)', 'D (Salary)', 'E ()', 'F (LookupID)'],
        rows: [
          ['E001', 'Ananya', 'Analytics', 75000, '', 'E003'],
          ['E002', 'Rohan', 'Finance', 68000, '', ''],
          ['E003', 'Kavita', 'Tech', 92000, '', ''],
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=VLOOKUP(F2, A2:D100, 2, FALSE)',
        '=VLOOKUP(F2, A2:D100, 2, 0)',
        '=VLOOKUP(F2,A2:D100,2,FALSE)',
        '=VLOOKUP(F2,A2:D100,2,0)',
        '=VLOOKUP($F$2, $A$2:$D$100, 2, FALSE)',
        '=VLOOKUP($F$2, $A$2:$D$100, 2, 0)',
      ]),
      explanation: '=VLOOKUP(F2, A2:D100, 2, FALSE) looks up F2 in table A2:D100 and retrieves column index 2 with exact matching.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'hard',
      questionText: 'Write a formula using IF to calculate commission in cell C2 based on sales in B2: If sales are 10,000 or more, commission is 10% of sales (B2*0.1); if sales are between 5,000 and 9,999, commission is 5% of sales (B2*0.05); otherwise 0.',
      sampleGridData: JSON.stringify({
        headers: ['A (Rep)', 'B (Sales)', 'C (Commission)'],
        rows: [
          ['Karan', 12500, ''],
          ['Simran', 7200, ''],
          ['Arjun', 3400, ''],
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=IF(B2>=10000, B2*0.1, IF(B2>=5000, B2*0.05, 0))',
        '=IF(B2>=10000,B2*0.1,IF(B2>=5000,B2*0.05,0))',
        '=IF(B2>=10000, B2*10%, IF(B2>=5000, B2*5%, 0))',
        '=IF($B$2>=10000, $B$2*0.1, IF($B$2>=5000, $B$2*0.05, 0))',
      ]),
      explanation: 'Nested IF formula evaluating tiered percentages based on thresholds.',
    },
    {
      category: 'excel_formula',
      questionType: 'formula',
      difficulty: 'hard',
      questionText: 'Write an Excel formula to count how many numerical values exist in range B2:B20.',
      sampleGridData: JSON.stringify({
        headers: ['A (Item)', 'B (Value)'],
        rows: [
          ['Alpha', 10],
          ['Beta', 'N/A'],
          ['Gamma', 25],
          ['Delta', 0],
          ['Epsilon', 'Pending'],
        ]
      }),
      acceptableFormulas: JSON.stringify([
        '=COUNT(B2:B20)',
        'COUNT(B2:B20)',
        '=COUNT($B$2:$B$20)',
      ]),
      explanation: '=COUNT(B2:B20) counts the number of cells containing numbers in the range.',
    },

    // --- Power BI / Looker Studio (6 questions) ---
    {
      category: 'powerbi_looker',
      questionType: 'mcq',
      difficulty: 'easy',
      questionText: 'In Power BI, what is the primary difference between a Calculated Column and a Measure in DAX?',
      options: JSON.stringify([
        'Calculated columns are evaluated at query time, Measures are stored in RAM during data refresh',
        'Calculated columns are calculated row-by-row and stored in the data model; Measures are calculated on the fly based on filter context',
        'Measures can only be used in tables, Calculated Columns can only be used in cards',
        'There is no performance difference between them'
      ]),
      correctAnswer: 'Calculated columns are calculated row-by-row and stored in the data model; Measures are calculated on the fly based on filter context',
      explanation: 'Calculated columns consume memory and are computed row-by-row at refresh. Measures are computed dynamically on the fly within the visual filter context.',
    },
    {
      category: 'powerbi_looker',
      questionType: 'mcq',
      difficulty: 'easy',
      questionText: 'In Google Looker Studio (formerly Data Studio), what is the function of a "Blended Data Source"?',
      options: JSON.stringify([
        'It permanently merges two SQL databases on the server',
        'It performs a left outer join across two or more data sources using a common join key dimension',
        'It exports data into Excel spreadsheets',
        'It compresses images in reports for faster loading'
      ]),
      correctAnswer: 'It performs a left outer join across two or more data sources using a common join key dimension',
      explanation: 'Data blending in Looker Studio creates a joined view across multiple data sources using join keys (defaulting to Left Outer Join).',
    },
    {
      category: 'powerbi_looker',
      questionType: 'short_answer',
      difficulty: 'medium',
      questionText: 'What is the difference between Star Schema and Snowflake Schema in Power BI dimensional modeling, and which is recommended for optimal VertiPaq performance?',
      options: null,
      correctAnswer: 'Star schema features a central fact table directly connected to denormalized dimension tables. Snowflake schema has normalized dimensions split into sub-tables. Star schema is strongly recommended for Power BI because the VertiPaq engine compresses and scans flat tables much faster with fewer join hops.',
      explanation: 'Star schema minimizes joins and enables optimum VertiPaq column compression and relationship traversal.',
    },
    {
      category: 'powerbi_looker',
      questionType: 'mcq',
      difficulty: 'medium',
      questionText: 'In DAX, which function modifies or overrides the existing filter context applied to a calculation?',
      options: JSON.stringify(['SUMX()', 'CALCULATE()', 'FILTER()', 'LOOKUPVALUE()']),
      correctAnswer: 'CALCULATE()',
      explanation: 'CALCULATE() is the primary DAX function that evaluates an expression under modified filter contexts.',
    },
    {
      category: 'powerbi_looker',
      questionType: 'mcq',
      difficulty: 'hard',
      questionText: 'What is the difference between DirectQuery mode and Import mode in Power BI?',
      options: JSON.stringify([
        'Import mode loads data into Power BI memory (VertiPaq) with fastest performance; DirectQuery queries the underlying source at visual render time with no data cached',
        'DirectQuery is always faster than Import mode',
        'Import mode only supports Excel files, DirectQuery supports all databases',
        'DirectQuery does not support row-level security (RLS)'
      ]),
      correctAnswer: 'Import mode loads data into Power BI memory (VertiPaq) with fastest performance; DirectQuery queries the underlying source at visual render time with no data cached',
      explanation: 'Import mode caches data into the high-speed in-memory engine. DirectQuery translates visuals into live SQL queries to the source.',
    },
    {
      category: 'powerbi_looker',
      questionType: 'short_answer',
      difficulty: 'hard',
      questionText: 'A business stakeholder complains that a Power BI dashboard is loading very slowly. What 4 key diagnostic and optimization steps would you take to resolve this?',
      options: null,
      correctAnswer: '1. Use Performance Analyzer to identify slow visuals/DAX queries. 2. Optimize DAX measures (avoid unnecessary CALCULATE, use variables). 3. Reduce data model size by removing unused columns/high-cardinality timestamps and using Star Schema. 4. Push transformations upstream into Power Query / SQL view and optimize relationships.',
      explanation: 'Performance Analyzer, DAX optimization, data model pruning (cardinality reduction), and ETL query folding.',
    },
  ];

  for (const q of questionsData) {
    await prisma.question.create({
      data: q as any,
    });
  }
  console.log(`✓ Seeded ${questionsData.length} questions into Turso`);

  // 3. Create Default Test Template
  const allQuestions = await prisma.question.findMany({
    orderBy: { createdAt: 'asc' },
  });

  const defaultTemplate = await prisma.testTemplate.create({
    data: {
      name: 'Standard Data Analyst Assessment (Vezapp)',
      description: 'Comprehensive candidate assessment covering MySQL Theory, MySQL Sandbox Queries, Excel Formulas, and Power BI / Looker Studio.',
      timeLimitMinutes: 60,
      mysqlTheoryCount: 6,
      mysqlPracticalCount: 6,
      excelFormulaCount: 6,
      powerbiCount: 6,
      isActive: true,
      testQuestions: {
        create: allQuestions.map((q, idx) => ({
          questionId: q.id,
          sectionOrder: idx + 1,
        })),
      },
    },
  });
  console.log(`✓ Created default Test Template on Turso: "${defaultTemplate.name}"`);

  // 4. Seed Default Candidate Session (3KhRxxLk9e)
  const defaultSession = await prisma.testSession.create({
    data: {
      accessCode: '3KhRxxLk9e',
      testTemplateId: defaultTemplate.id,
      candidateName: 'Demo Candidate',
      candidateEmail: 'candidate@example.com',
      roleAppliedFor: 'Junior Data Analyst',
      status: 'not_started',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      tabSwitchCount: 0,
      isLocked: false,
    },
  });
  console.log(`✓ Initialized Default Candidate Session: ${defaultSession.accessCode}`);

  console.log('\n🎉 ALL 24 QUESTIONS, ADMIN USER, AND TEST SESSIONS SEEDED SUCCESSFULLY TO TURSO!');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
