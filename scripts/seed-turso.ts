import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import bcrypt from 'bcryptjs';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN first. Never write them in this file: the repository can be read by others.');
}

const adapter = new PrismaLibSql({ url, authToken });
const prisma = new PrismaClient({ adapter });

async function main() {
  // This script deletes every question, test and candidate result, and resets the admin password
  const existing = await prisma.testSession.count();
  if (existing > 0 && !process.argv.includes('--wipe-candidate-results')) {
    throw new Error(
      `Stopped: this database has ${existing} candidate test(s) and this script would delete them. ` +
        'Add --wipe-candidate-results only if you really want that.'
    );
  }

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

    // --- MySQL Practical (16 questions) ---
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
