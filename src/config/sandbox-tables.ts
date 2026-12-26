/** Tables available in the SQL sandbox (keep in sync with sandbox/schema.sql). */
export interface SandboxTable {
  name: string;
  columns: { name: string; type: string; isPk?: boolean }[];
}

const col = (name: string, type = 'TEXT', isPk = false) => ({ name, type, isPk });

export const SANDBOX_TABLES: SandboxTable[] = [
  { name: 'employees', columns: [col('emp_id', 'INT', true), col('emp_name'), col('department'), col('salary', 'DECIMAL'), col('join_date', 'DATE')] },
  { name: 'customers', columns: [col('customer_id', 'INT', true), col('customer_name'), col('city')] },
  { name: 'orders', columns: [col('order_id', 'INT', true), col('customer_id', 'INT'), col('product'), col('amount', 'DECIMAL'), col('order_date', 'DATE')] },
  { name: 'parts', columns: [col('part_code', 'VARCHAR', true), col('part_name'), col('grade'), col('unit_weight_kg', 'DECIMAL'), col('customer')] },
  { name: 'heats', columns: [col('heat_id', 'INT', true), col('heat_code', 'VARCHAR'), col('melt_date', 'DATE'), col('shift'), col('furnace'), col('grade'), col('metal_kg', 'DECIMAL'), col('power_units', 'DECIMAL')] },
  { name: 'pouring', columns: [col('pour_id', 'INT', true), col('heat_code', 'VARCHAR'), col('part_code', 'VARCHAR'), col('poured_qty', 'INT')] },
  { name: 'rejections', columns: [col('rej_id', 'INT', true), col('heat_code', 'VARCHAR'), col('part_code', 'VARCHAR'), col('stage'), col('reason'), col('rej_qty', 'INT')] },
  { name: 'stock', columns: [col('item_code', 'VARCHAR', true), col('item_name'), col('category'), col('qty', 'INT'), col('reorder_level', 'INT')] },
  { name: 'dispatches', columns: [col('dispatch_id', 'INT', true), col('part_code', 'VARCHAR'), col('dispatch_date', "TEXT 'dd-mm-yyyy'"), col('qty', 'INT'), col('rate', 'DECIMAL')] },
  { name: 'breakdowns', columns: [col('bd_id', 'INT', true), col('machine'), col('reported_at', 'DATETIME'), col('fixed_at', 'DATETIME NULL'), col('reason')] },
];

/** Tables named in a question's schema reference, e.g. "orders(order_id, ...)". */
export function tablesForQuestion(schemaReference?: string | null): SandboxTable[] {
  const named = SANDBOX_TABLES.filter((t) => new RegExp(`\\b${t.name}\\s*\\(`, 'i').test(schemaReference || ''));
  return named.length > 0 ? named : SANDBOX_TABLES;
}
