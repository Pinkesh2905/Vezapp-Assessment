-- Seed data for employees table
INSERT INTO employees (emp_id, emp_name, department, salary, join_date) VALUES
(1, 'Alice Smith', 'Engineering', 85000.00, '2021-03-15'),
(2, 'Bob Jones', 'Engineering', 92000.00, '2020-06-01'),
(3, 'Charlie Brown', 'Analytics', 75000.00, '2022-01-10'),
(4, 'Diana Prince', 'Analytics', 82000.00, '2021-09-01'),
(5, 'Evan Wright', 'Marketing', 68000.00, '2023-02-15'),
(6, 'Fiona Gallagher', 'Sales', 71000.00, '2019-11-20'),
(7, 'George Clark', 'Sales', 65000.00, '2022-05-18'),
(8, 'Hannah Abbott', 'Engineering', 98000.00, '2018-04-12');

-- Seed data for customers table
INSERT INTO customers (customer_id, customer_name, city) VALUES
(101, 'Acme Corp', 'New York'),
(102, 'Beta Industries', 'San Francisco'),
(103, 'Gamma Ltd', 'Chicago'),
(104, 'Delta Co', 'New York'),
(105, 'Epsilon Inc', 'Seattle'),
(106, 'Zeta Partners', 'Chicago');

-- Seed data for orders table
INSERT INTO orders (order_id, customer_id, product, amount, order_date) VALUES
(1001, 101, 'Analytics Suite', 4500.00, '2024-01-15'),
(1002, 102, 'Data Pipeline Pro', 12000.00, '2024-01-18'),
(1003, 101, 'Cloud Storage Addon', 800.00, '2024-02-01'),
(1004, 103, 'Analytics Suite', 4500.00, '2024-02-10'),
(1005, 104, 'Enterprise Dashboard', 15000.00, '2024-02-14'),
(1006, 102, 'Support Package', 2500.00, '2024-03-01'),
(1007, 105, 'Analytics Suite', 4500.00, '2024-03-05'),
(1008, 101, 'API Access License', 3000.00, '2024-03-12'),
(1009, 106, 'Data Pipeline Pro', 12000.00, '2024-03-20');
