import { executeInEphemeralSandbox } from '../src/lib/sandbox';
import { scoreSqlQuery } from '../src/lib/scoring';

async function testQuestions() {
  console.log('Testing 10 candidate SQL questions against Sandbox WASM SQLite engine...\n');

  const testCases = [
    // --- EASY 1 ---
    {
      title: 'Easy 1: Distinct Cities',
      category: 'mysql_practical',
      difficulty: 'easy',
      questionText: 'Write a SQL query to retrieve a unique (distinct) list of all cities where customers are located, ordered alphabetically in ascending order.',
      schemaReference: 'customers(customer_id, customer_name, city)',
      query: 'SELECT DISTINCT city FROM customers ORDER BY city ASC;',
      orderSensitive: true,
    },
    // --- EASY 2 ---
    {
      title: 'Easy 2: Filter Analytics Salary',
      category: 'mysql_practical',
      difficulty: 'easy',
      questionText: 'Write a SQL query to find all employees in the `Analytics` department with a salary greater than or equal to 80,000. Return `emp_id`, `emp_name`, and `salary`.',
      schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
      query: "SELECT emp_id, emp_name, salary FROM employees WHERE department = 'Analytics' AND salary >= 80000;",
      orderSensitive: false,
    },
    // --- EASY 3 ---
    {
      title: 'Easy 3: Count Orders per Product',
      category: 'mysql_practical',
      difficulty: 'easy',
      questionText: 'Write a SQL query to count how many orders were placed for each `product`. Return the `product` and the order count aliased as `order_count`, ordered by `order_count` descending.',
      schemaReference: 'orders(order_id, customer_id, product, amount, order_date)',
      query: 'SELECT product, COUNT(*) AS order_count FROM orders GROUP BY product ORDER BY order_count DESC;',
      orderSensitive: false,
    },
    // --- EASY 4 ---
    {
      title: 'Easy 4: Min, Max, Avg Order Amount',
      category: 'mysql_practical',
      difficulty: 'easy',
      questionText: 'Write a SQL query to calculate the minimum, maximum, and average order `amount` across all orders. Alias the columns as `min_amount`, `max_amount`, and `avg_amount`.',
      schemaReference: 'orders(order_id, customer_id, product, amount, order_date)',
      query: 'SELECT MIN(amount) AS min_amount, MAX(amount) AS max_amount, AVG(amount) AS avg_amount FROM orders;',
      orderSensitive: false,
    },
    // --- MEDIUM 1 ---
    {
      title: 'Medium 1: Total Spending for Chicago and San Francisco',
      category: 'mysql_practical',
      difficulty: 'medium',
      questionText: 'Write a SQL query joining `customers` and `orders` to find the total order amount for each customer located in `Chicago` or `San Francisco`. Return `customer_name`, `city`, and `total_spent` (sum of amount), ordered by `total_spent` descending.',
      schemaReference: 'customers(customer_id, customer_name, city)\norders(order_id, customer_id, product, amount, order_date)',
      query: "SELECT c.customer_name, c.city, SUM(o.amount) AS total_spent FROM customers c JOIN orders o ON c.customer_id = o.customer_id WHERE c.city IN ('Chicago', 'San Francisco') GROUP BY c.customer_id, c.customer_name, c.city ORDER BY total_spent DESC;",
      orderSensitive: true,
    },
    // --- MEDIUM 2 ---
    {
      title: 'Medium 2: Orders in February 2024',
      category: 'mysql_practical',
      difficulty: 'medium',
      questionText: 'Write a SQL query to retrieve all orders placed in February 2024 (`order_date` starting with "2024-02"). Return `order_id`, `product`, `amount`, and `order_date`, ordered by `amount` descending.',
      schemaReference: 'orders(order_id, customer_id, product, amount, order_date)',
      query: "SELECT order_id, product, amount, order_date FROM orders WHERE order_date LIKE '2024-02%' ORDER BY amount DESC;",
      orderSensitive: true,
    },
    // --- MEDIUM 3 ---
    {
      title: 'Medium 3: Employees Earning Above Company Average Salary',
      category: 'mysql_practical',
      difficulty: 'medium',
      questionText: 'Write a SQL query to find all employees whose `salary` is strictly higher than the overall company average salary. Return `emp_name`, `department`, and `salary`, ordered by `salary` descending.',
      schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
      query: 'SELECT emp_name, department, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees) ORDER BY salary DESC;',
      orderSensitive: true,
    },
    // --- MEDIUM 4 ---
    {
      title: 'Medium 4: Departments with >= 2 Emps and Avg Salary >= 75k',
      category: 'mysql_practical',
      difficulty: 'medium',
      questionText: 'Write a SQL query to find all departments that have at least 2 employees and an average salary of 75,000 or higher. Return `department`, `emp_count` (number of employees), and `avg_salary` (average salary).',
      schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
      query: 'SELECT department, COUNT(*) AS emp_count, AVG(salary) AS avg_salary FROM employees GROUP BY department HAVING COUNT(*) >= 2 AND AVG(salary) >= 75000;',
      orderSensitive: false,
    },
    // --- HARD 1 ---
    {
      title: 'Hard 1: Customers with Multiple Orders >= 3000',
      category: 'mysql_practical',
      difficulty: 'hard',
      questionText: 'Write a SQL query to find all customers who have placed more than 1 order with an amount of 3,000 or higher. Return `customer_id`, `customer_name`, and the count of such orders aliased as `large_order_count`.',
      schemaReference: 'customers(customer_id, customer_name, city)\norders(order_id, customer_id, product, amount, order_date)',
      query: 'SELECT c.customer_id, c.customer_name, COUNT(o.order_id) AS large_order_count FROM customers c JOIN orders o ON c.customer_id = o.customer_id WHERE o.amount >= 3000 GROUP BY c.customer_id, c.customer_name HAVING COUNT(o.order_id) > 1;',
      orderSensitive: false,
    },
    // --- HARD 2 ---
    {
      title: 'Hard 2: Window Function Salary Difference from Department Average',
      category: 'mysql_practical',
      difficulty: 'hard',
      questionText: 'Write a SQL query using the window function `AVG() OVER (PARTITION BY ...)` to calculate the difference between each employee’s salary and their department’s average salary. Return `emp_name`, `department`, `salary`, and `diff_from_dept_avg` (calculated as `salary - AVG(salary) OVER (PARTITION BY department)`). Order by `department` ASC, `salary` DESC.',
      schemaReference: 'employees(emp_id, emp_name, department, salary, join_date)',
      query: 'SELECT emp_name, department, salary, (salary - AVG(salary) OVER (PARTITION BY department)) AS diff_from_dept_avg FROM employees ORDER BY department ASC, salary DESC;',
      orderSensitive: true,
    },
  ];

  const processedQuestions = [];

  for (const tc of testCases) {
    const res = await executeInEphemeralSandbox(tc.query);
    if (!res.success) {
      console.error(`❌ FAILED query execution for ${tc.title}:`, res.error);
      continue;
    }

    const expectedResultSet = JSON.stringify({
      columns: res.columns,
      rows: res.rows,
    });

    console.log(`✅ [${tc.difficulty.toUpperCase()}] ${tc.title}`);
    console.log(`   Columns:`, res.columns);
    console.log(`   Rows count:`, res.rows?.length);
    console.log(`   Sample row:`, res.rows?.[0]);

    // Test scoring
    const scoreRes = await scoreSqlQuery(tc.query, {
      expectedResultSet,
      orderSensitive: tc.orderSensitive,
    });

    if (scoreRes.score !== 'pass') {
      console.error(`❌ Scoring mismatch for ${tc.title}:`, scoreRes);
    } else {
      console.log(`   ✓ Scoring validation PASSED\n`);
    }

    processedQuestions.push({
      category: tc.category,
      questionType: 'sql_query',
      difficulty: tc.difficulty,
      questionText: tc.questionText,
      schemaReference: tc.schemaReference,
      expectedStatementType: 'select',
      expectedResultSet,
      orderSensitive: tc.orderSensitive,
      explanation: tc.query,
    });
  }

  console.log(`Successfully validated all ${processedQuestions.length} questions!`);
}

testQuestions().catch(console.error);
