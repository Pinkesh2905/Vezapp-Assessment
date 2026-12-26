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


-- ── Foundry sample data (fictional) ─────────────────────────────────────────
INSERT INTO parts VALUES
('P101', 'Brake Drum', 'FG260', 12.5, 'Orbit Motors'),
('P102', 'Flywheel Housing', 'SG500', 18.0, 'Orbit Motors'),
('P103', 'Pump Casing', 'FG260', 9.2, 'Kaveri Pumps'),
('P104', 'Bearing Cap', 'SG500', 3.4, 'Nilgiri Tractors'),
('P105', 'Gear Blank', 'SG600', 6.8, 'Nilgiri Tractors'),
('P106', 'Valve Body', 'FG260', 7.5, 'Kaveri Pumps');

INSERT INTO heats VALUES
(1, 'H2601', '2026-04-01', 'A', 'F1', 'FG260', 1500, 930),
(2, 'H2602', '2026-04-01', 'B', 'F2', 'SG500', 1000, 640),
(3, 'H2603', '2026-04-02', 'A', 'F1', 'SG500', 1500, 960),
(4, 'H2604', '2026-04-02', 'B', 'F1', 'FG260', 1480, 910),
(5, 'H2605', '2026-04-03', 'A', 'F2', 'SG600', 1000, 655),
(6, 'H2606', '2026-04-03', 'C', 'F2', 'FG260', 980, 600),
(7, 'H2607', '2026-05-04', 'A', 'F1', 'SG500', 1500, 945),
(8, 'H2608', '2026-05-04', 'B', 'F2', 'FG260', 1000, NULL),
(9, 'H2609', '2026-05-05', 'A', 'F1', 'SG600', 1490, 970),
(10, 'H2610', '2026-05-06', 'C', 'F2', 'SG500', 990, 625);

INSERT INTO pouring VALUES
(1, 'H2601', 'P101', 60), (2, 'H2601', 'P103', 50), (3, 'H2602', 'P102', 30),
(4, 'H2602', 'P104', 80), (5, 'H2603', 'P102', 55), (6, 'H2604', 'P101', 70),
(7, 'H2604', 'P103', 40), (8, 'H2605', 'P105', 90), (9, 'H2606', 'P103', 65),
(10, 'H2607', 'P104', 120), (11, 'H2607', 'P102', 40), (12, 'H2608', 'P101', 45),
(13, 'H2609', 'P105', 110);

INSERT INTO rejections VALUES
(1, 'H2601', 'P101', 'Fettling', 'Sand Drop', 3),
(2, 'H2601', 'P103', 'Inspection', 'Blow Hole', 5),
(3, 'H2602', 'P102', 'Machining', 'Shrinkage', 4),
(4, 'H2602', 'P104', 'Fettling', 'Sand Drop', 2),
(5, 'H2603', 'P102', 'Inspection', 'Blow Hole', 2),
(6, 'H2604', 'P101', 'Machining', 'Blow Hole', 7),
(7, 'H2605', 'P105', 'Inspection', 'Cold Shut', 9),
(8, 'H2606', 'P103', 'Fettling', 'Sand Drop', 4),
(9, 'H2607', 'P104', 'Inspection', 'Shrinkage', 6),
(10, 'H2607', 'P104', 'Machining', 'Blow Hole', 3),
(11, 'H2609', 'P105', 'Machining', 'Shrinkage', 8),
(12, 'H2604', 'P101', 'Fettling', 'Sand Drop', 1);

INSERT INTO stock VALUES
('RM01', 'Pig Iron', 'Raw Material', 4200, 3000),
('RM02', 'MS Scrap', 'Raw Material', 1800, 2500),
('RM03', 'Silicon Carbide', 'Raw Material', 350, 200),
('CN01', 'Grinding Wheel', 'Consumable', 40, 50),
('CN02', 'Foundry Sand', 'Consumable', 9000, 5000),
('CN03', 'Welding Rod', 'Consumable', 0, 25),
('SP01', 'V-Belt', 'Spare', 12, 10),
('SP02', 'Bearing 6205', 'Spare', NULL, 8);

-- dispatch_date is TEXT in dd-mm-yyyy on purpose (typical of form exports)
INSERT INTO dispatches VALUES
(1, 'P101', '05-04-2026', 40, 1450),
(2, 'P103', '07-04-2026', 60, 980),
(3, 'P102', '12-04-2026', 50, 2100),
(4, 'P101', '28-04-2026', 65, 1450),
(5, 'P104', '02-05-2026', 70, 420),
(6, 'P105', '08-05-2026', 80, 760),
(7, 'P104', '15-05-2026', 90, 420),
(8, 'P103', '21-05-2026', 75, 980),
(9, 'P102', '03-06-2026', 45, 2100);

INSERT INTO breakdowns VALUES
(1, 'Moulding Line 1', '2026-04-01 08:30:00', '2026-04-01 10:00:00', 'Hydraulic'),
(2, 'Furnace F1', '2026-04-03 14:00:00', '2026-04-03 18:30:00', 'Electrical'),
(3, 'Moulding Line 1', '2026-04-10 09:15:00', '2026-04-10 09:45:00', 'Mechanical'),
(4, 'Shot Blast', '2026-04-18 11:00:00', NULL, 'Mechanical'),
(5, 'Furnace F1', '2026-05-06 07:00:00', '2026-05-06 09:00:00', 'Electrical'),
(6, 'Moulding Line 1', '2026-05-12 16:20:00', '2026-05-12 20:20:00', 'Hydraulic');
