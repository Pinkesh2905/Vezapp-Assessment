-- Sandbox schema for practical MySQL questions (runs on SQLite, see src/lib/mysql-compat.ts).
-- COLLATE NOCASE mirrors MySQL's default case-insensitive text comparison.
-- Keep in sync with src/config/sandbox-tables.ts
CREATE TABLE employees (
    emp_id INTEGER PRIMARY KEY,
    emp_name TEXT COLLATE NOCASE NOT NULL,
    department TEXT COLLATE NOCASE NOT NULL,
    salary REAL NOT NULL,
    join_date TEXT NOT NULL
);

CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY,
    customer_name TEXT COLLATE NOCASE NOT NULL,
    city TEXT COLLATE NOCASE NOT NULL
);

CREATE TABLE orders (
    order_id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    product TEXT COLLATE NOCASE NOT NULL,
    amount REAL NOT NULL,
    order_date TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Sample foundry (casting factory) data: fictional, for job-like questions
CREATE TABLE parts (
    part_code TEXT COLLATE NOCASE PRIMARY KEY,
    part_name TEXT COLLATE NOCASE NOT NULL,
    grade TEXT COLLATE NOCASE NOT NULL,
    unit_weight_kg REAL NOT NULL,
    customer TEXT COLLATE NOCASE NOT NULL
);

CREATE TABLE heats (
    heat_id INTEGER PRIMARY KEY,
    heat_code TEXT COLLATE NOCASE NOT NULL UNIQUE,
    melt_date TEXT NOT NULL,
    shift TEXT COLLATE NOCASE NOT NULL,
    furnace TEXT COLLATE NOCASE NOT NULL,
    grade TEXT COLLATE NOCASE NOT NULL,
    metal_kg REAL NOT NULL,
    power_units REAL
);

CREATE TABLE pouring (
    pour_id INTEGER PRIMARY KEY,
    heat_code TEXT COLLATE NOCASE NOT NULL,
    part_code TEXT COLLATE NOCASE NOT NULL,
    poured_qty INTEGER NOT NULL
);

CREATE TABLE rejections (
    rej_id INTEGER PRIMARY KEY,
    heat_code TEXT COLLATE NOCASE NOT NULL,
    part_code TEXT COLLATE NOCASE NOT NULL,
    stage TEXT COLLATE NOCASE NOT NULL,
    reason TEXT COLLATE NOCASE NOT NULL,
    rej_qty INTEGER NOT NULL
);

CREATE TABLE stock (
    item_code TEXT COLLATE NOCASE PRIMARY KEY,
    item_name TEXT COLLATE NOCASE NOT NULL,
    category TEXT COLLATE NOCASE NOT NULL,
    qty INTEGER,
    reorder_level INTEGER NOT NULL
);

CREATE TABLE dispatches (
    dispatch_id INTEGER PRIMARY KEY,
    part_code TEXT COLLATE NOCASE NOT NULL,
    dispatch_date TEXT NOT NULL,
    qty INTEGER NOT NULL,
    rate REAL NOT NULL
);

CREATE TABLE breakdowns (
    bd_id INTEGER PRIMARY KEY,
    machine TEXT COLLATE NOCASE NOT NULL,
    reported_at TEXT NOT NULL,
    fixed_at TEXT,
    reason TEXT COLLATE NOCASE NOT NULL
);
