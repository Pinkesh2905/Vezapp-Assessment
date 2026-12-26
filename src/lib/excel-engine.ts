/**
 * Small Excel formula engine used to auto-grade formula questions.
 * Parses a formula and calculates it against the sample grid (row 1 = headers, row 2 = first data row).
 */

export class ExcelError {
  constructor(public code: string) {}
}
/** The formula is not something this engine understands: a human should look at it. */
export class UnsupportedFormula extends Error {}

type Scalar = number | string | boolean | null | ExcelError;
type Matrix = Scalar[][];
type Value = Scalar | Matrix;

const NA = new ExcelError('#N/A');
const VALUE = new ExcelError('#VALUE!');
const DIV0 = new ExcelError('#DIV/0!');
const isMatrix = (v: Value): v is Matrix => Array.isArray(v);
const isErr = (v: unknown): v is ExcelError => v instanceof ExcelError;

// ─── Dates (Excel serial numbers) ───────────────────────────────────────────
const EPOCH = Date.UTC(1899, 11, 30);
const toSerial = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m, d) - EPOCH) / 86400000);
const fromSerial = (n: number) => new Date(EPOCH + Math.floor(n) * 86400000);
const isoToSerial = (s: string): number | null => {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? toSerial(+m[1], +m[2] - 1, +m[3]) : null;
};

export interface Grid {
  headers: string[];
  rows: any[][];
}

/** Grid → matrix with the header text in row 1. ISO dates become date serials, like real Excel dates. */
export function gridToSheet(grid: Grid): Matrix {
  const header: Scalar[] = grid.headers.map((h) => {
    const m = String(h).match(/^[A-Z]+\s*\((.*)\)$/);
    return m ? m[1] : String(h);
  });
  const cell = (v: any): Scalar => {
    if (v === '' || v === null || v === undefined) return null;
    if (typeof v === 'string') return isoToSerial(v) ?? v;
    return v;
  };
  return [header, ...grid.rows.map((r) => r.map(cell))];
}

// ─── Tokenizer ──────────────────────────────────────────────────────────────
type Tok = { t: 'num' | 'str' | 'ref' | 'range' | 'name' | 'op'; v: string };

function tokenize(src: string): Tok[] {
  const s = src.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'").trim().replace(/^[=+]+/, '');
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const rest = s.slice(i);
    let m: RegExpMatchArray | null;
    if ((m = rest.match(/^\s+/))) {
      i += m[0].length;
      continue;
    }
    if ((m = rest.match(/^"((?:[^"]|"")*)"/))) out.push({ t: 'str', v: m[1].replace(/""/g, '"') });
    else if ((m = rest.match(/^'([^']*)'(?!!)/))) out.push({ t: 'str', v: m[1] });
    else if ((m = rest.match(/^\$?[A-Za-z]{1,2}\$?\d+\s*:\s*\$?[A-Za-z]{1,2}\$?\d+/)) || (m = rest.match(/^\$?[A-Za-z]{1,2}\s*:\s*\$?[A-Za-z]{1,2}(?![A-Za-z0-9(])/)))
      out.push({ t: 'range', v: m[0].replace(/[$\s]/g, '').toUpperCase() });
    else if ((m = rest.match(/^\$?[A-Za-z]{1,2}\$?\d+(?![A-Za-z0-9_(.])/))) out.push({ t: 'ref', v: m[0].replace(/\$/g, '').toUpperCase() });
    else if ((m = rest.match(/^\d*\.?\d+(?:[eE][+-]?\d+)?/))) out.push({ t: 'num', v: m[0] });
    else if ((m = rest.match(/^[A-Za-z_][A-Za-z0-9_.]*/))) out.push({ t: 'name', v: m[0].toUpperCase().replace(/^_XLFN\./, '') });
    else if ((m = rest.match(/^(<=|>=|<>|[-+*/^&=<>(),;%])/))) out.push({ t: 'op', v: m[0] === ';' ? ',' : m[0] });
    else throw new UnsupportedFormula(`Unexpected character "${rest[0]}"`);
    i += m![0].length;
  }
  return out;
}

const colNum = (letters: string) => letters.split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

// ─── Coercion ───────────────────────────────────────────────────────────────
function num(v: Scalar): number | ExcelError {
  if (isErr(v)) return v;
  if (v === null) return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') return v;
  const iso = isoToSerial(v.trim());
  if (iso !== null) return iso;
  const cleaned = v.trim().replace(/,/g, '');
  if (cleaned !== '' && !isNaN(Number(cleaned))) return Number(cleaned);
  if (/^-?[\d.]+%$/.test(cleaned)) return parseFloat(cleaned) / 100;
  return VALUE;
}
const text = (v: Scalar): string => (v === null ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : isErr(v) ? v.code : typeof v === 'number' ? String(+v.toPrecision(15)) : v);
const single = (v: Value): Scalar => (isMatrix(v) ? (v.length === 1 && v[0].length === 1 ? v[0][0] : VALUE) : v);
const truthy = (v: Scalar): boolean | ExcelError => {
  if (isErr(v)) return v;
  if (typeof v === 'string') return v.toUpperCase() === 'TRUE' ? true : v.toUpperCase() === 'FALSE' ? false : VALUE;
  return !!v;
};

function compare(a: Scalar, b: Scalar): number {
  const rank = (v: Scalar) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
  if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
  if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  if (typeof a === 'number') return Math.abs(a - (b as number)) < 1e-9 ? 0 : a - (b as number);
  const x = String(a).toLowerCase(), y = String(b).toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
}

function binary(op: string, a: Scalar, b: Scalar): Scalar {
  if (isErr(a)) return a;
  if (isErr(b)) return b;
  if (op === '&') return text(a) + text(b);
  if (['=', '<>', '<', '>', '<=', '>='].includes(op)) {
    const c = compare(a, b);
    return op === '=' ? c === 0 : op === '<>' ? c !== 0 : op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
  }
  const x = num(a), y = num(b);
  if (isErr(x)) return x;
  if (isErr(y)) return y;
  if (op === '+') return x + y;
  if (op === '-') return x - y;
  if (op === '*') return x * y;
  if (op === '/') return y === 0 ? DIV0 : x / y;
  return Math.pow(x, y);
}

function broadcast(a: Value, b: Value, fn: (x: Scalar, y: Scalar) => Scalar): Value {
  if (!isMatrix(a) && !isMatrix(b)) return fn(a, b);
  const A = isMatrix(a) ? a : [[a]];
  const B = isMatrix(b) ? b : [[b]];
  const rows = Math.max(A.length, B.length), cols = Math.max(A[0].length, B[0].length);
  const pick = (m: Matrix, r: number, c: number): Scalar => {
    const row = m.length === 1 ? m[0] : m[r];
    if (!row) return NA;
    return row.length === 1 ? row[0] : c < row.length ? row[c] : NA;
  };
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => fn(pick(A, r, c), pick(B, r, c))));
}

/** Criteria used by COUNTIF/SUMIF: "North", ">=100", "<>", "A*" */
function criteria(crit: Scalar): (v: Scalar) => boolean {
  if (typeof crit !== 'string') return (v) => !isErr(v) && v !== null && compare(v, crit) === 0;
  const m = crit.match(/^(<=|>=|<>|=|<|>)?([\s\S]*)$/)!;
  const op = m[1] || '=';
  const raw = m[2];
  const n = num(raw);
  const isNum = raw.trim() !== '' && !isErr(n);
  if (op === '=' || op === '<>') {
    let eq: (v: Scalar) => boolean;
    if (raw === '') eq = (v) => v === null || v === '';
    else if (isNum) eq = (v) => typeof v !== 'boolean' && v !== null && !isErr(v) && num(v) === n;
    else {
      const src = raw.replace(/~([*?])|([.+^${}()|[\]\\])|(\*)|(\?)/g, (_, esc, special, star) => (esc ? `\\${esc}` : special ? `\\${special}` : star ? '.*' : '.'));
      const re = new RegExp(`^${src}$`, 'i');
      eq = (v) => typeof v === 'string' && re.test(v);
    }
    return op === '=' ? eq : (v) => !eq(v);
  }
  return (v) => {
    if (v === null || isErr(v) || typeof v === 'boolean') return false;
    if (isNum ? typeof v !== 'number' : typeof v !== 'string') return false;
    const c = compare(v, isNum ? (n as number) : raw);
    return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
  };
}

const flat = (v: Value): Scalar[] => (isMatrix(v) ? v.flat() : [v]);

function numbers(args: Value[]): number[] | ExcelError {
  const out: number[] = [];
  for (const a of args) {
    if (isMatrix(a)) {
      for (const v of a.flat()) {
        if (isErr(v)) return v;
        if (typeof v === 'number') out.push(v);
      }
    } else {
      const n = num(a);
      if (isErr(n)) return n;
      if (a !== null) out.push(n);
    }
  }
  return out;
}

const aggregate = (fn: (n: number[]) => Scalar) => (args: Value[]): Scalar => {
  const n = numbers(args);
  return isErr(n) ? n : fn(n);
};
const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);
const round = (x: number, d: number, how: (n: number) => number) => {
  const f = 10 ** d;
  return (Math.sign(x) * how(+(Math.abs(x) * f).toPrecision(14))) / f;
};

/** Calls fn with plain scalars; any error argument is returned as is. Works element-wise on ranges. */
const scalarFn = (fn: (...a: Scalar[]) => Scalar) => (args: Value[]): Value => {
  const m = args.find((a) => isMatrix(a) && (a.length > 1 || a[0].length > 1)) as Matrix | undefined;
  const run = (vals: Scalar[]) => vals.find(isErr) ?? fn(...vals);
  if (!m) return run(args.map(single));
  return m.map((row, r) => row.map((_, c) => run(args.map((a) => (isMatrix(a) ? a[r]?.[c] ?? null : a)))));
};
const numFn = (fn: (...a: number[]) => Scalar) =>
  scalarFn((...a) => {
    const n = a.map(num);
    return n.find(isErr) ?? fn(...(n as number[]));
  });

function matchIndex(needle: Scalar, list: Scalar[], mode: number): number {
  if (mode === 0) {
    const test = typeof needle === 'string' ? criteria(`=${needle}`) : criteria(needle);
    return list.findIndex(test);
  }
  let best = -1;
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    if (v === null || isErr(v) || typeof v !== typeof needle) continue;
    if (mode === 1 ? compare(v, needle) <= 0 : compare(v, needle) >= 0) best = i;
    else break;
  }
  return best;
}

function multiIf(args: Value[]): boolean[] {
  const size = flat(args[0]).length;
  const keep = new Array(size).fill(true);
  for (let i = 0; i + 1 < args.length; i += 2) {
    const range = flat(args[i]);
    if (range.length !== size) throw VALUE;
    const test = criteria(single(args[i + 1]));
    range.forEach((v, k) => (keep[k] = keep[k] && test(v)));
  }
  return keep;
}
const pickNums = (range: Value, keep: boolean[]) => flat(range).filter((v, i) => keep[i] && typeof v === 'number') as number[];

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function formatText(v: Scalar, fmt: string): Scalar {
  const n = num(v);
  if (isErr(n)) return text(v);
  if (/[dmy]/i.test(fmt)) {
    const d = fromSerial(n);
    const p2 = (x: number) => String(x).padStart(2, '0');
    return fmt.replace(/d+|m+|y+/gi, (k) => {
      const c = k[0].toLowerCase();
      if (c === 'y') return k.length > 2 ? String(d.getUTCFullYear()) : String(d.getUTCFullYear()).slice(-2);
      if (c === 'm') return k.length === 1 ? String(d.getUTCMonth() + 1) : k.length === 2 ? p2(d.getUTCMonth() + 1) : k.length === 3 ? MON[d.getUTCMonth()].slice(0, 3) : MON[d.getUTCMonth()];
      return k.length === 1 ? String(d.getUTCDate()) : k.length === 2 ? p2(d.getUTCDate()) : k.length === 3 ? WD[d.getUTCDay()].slice(0, 3) : WD[d.getUTCDay()];
    });
  }
  const m = fmt.match(/^([^0#]*)([#,]*)(0*)(?:\.(0+))?(%?)([\s\S]*)$/);
  if (!m) throw new UnsupportedFormula('TEXT format');
  const val = m[5] ? n * 100 : n;
  let s = round(val, (m[4] || '').length, Math.round).toFixed((m[4] || '').length);
  let [int, dec] = s.replace('-', '').split('.');
  int = int.padStart(m[3].length, '0');
  if (m[2].includes(',')) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  s = (val < 0 ? '-' : '') + m[1] + int + (dec ? `.${dec}` : '') + m[5] + m[6];
  return s;
}

const addMonths = (serial: number, m: number, endOfMonth: boolean) => {
  const d = fromSerial(serial);
  const y = d.getUTCFullYear(), mo = d.getUTCMonth() + Math.trunc(m);
  const last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  return toSerial(y, mo, endOfMonth ? last : Math.min(d.getUTCDate(), last));
};

function lookup(args: Value[], horizontal: boolean): Scalar {
  const needle = single(args[0]);
  if (isErr(needle)) return needle;
  if (!isMatrix(args[1])) return VALUE;
  const table = horizontal ? args[1][0].map((_, c) => (args[1] as Matrix).map((r) => r[c])) : args[1];
  const idx = num(single(args[2]));
  if (isErr(idx)) return idx;
  if (idx < 1) return VALUE;
  if (idx > table[0].length) return new ExcelError('#REF!');
  const approx = args.length < 4 ? true : truthy(single(args[3]));
  if (isErr(approx)) return approx;
  const r = matchIndex(needle, table.map((row) => row[0]), approx ? 1 : 0);
  return r === -1 ? NA : table[r][Math.trunc(idx) - 1];
}

const FN: Record<string, (args: Value[]) => Value> = {
  SUM: aggregate(sum),
  AVERAGE: aggregate((n) => (n.length ? sum(n) / n.length : DIV0)),
  MAX: aggregate((n) => (n.length ? Math.max(...n) : 0)),
  MIN: aggregate((n) => (n.length ? Math.min(...n) : 0)),
  PRODUCT: aggregate((n) => (n.length ? n.reduce((a, b) => a * b, 1) : 0)),
  MEDIAN: aggregate((n) => {
    const s = [...n].sort((a, b) => a - b), k = s.length >> 1;
    return !s.length ? new ExcelError('#NUM!') : s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
  }),
  COUNT: (a) => a.reduce<number>((n, v) => n + flat(v).filter((x) => typeof x === 'number').length, 0),
  COUNTA: (a) => a.reduce<number>((n, v) => n + flat(v).filter((x) => x !== null).length, 0),
  COUNTBLANK: (a) => flat(a[0]).filter((x) => x === null || x === '').length,
  LARGE: (a) => {
    const n = numbers([a[0]]), k = num(single(a[1]));
    return isErr(n) ? n : isErr(k) ? k : [...n].sort((x, y) => y - x)[k - 1] ?? new ExcelError('#NUM!');
  },
  SMALL: (a) => {
    const n = numbers([a[0]]), k = num(single(a[1]));
    return isErr(n) ? n : isErr(k) ? k : [...n].sort((x, y) => x - y)[k - 1] ?? new ExcelError('#NUM!');
  },
  RANK: (a) => {
    const x = num(single(a[0])), n = numbers([a[1]]), asc = a[2] !== undefined && truthy(single(a[2])) === true;
    if (isErr(x)) return x;
    if (isErr(n)) return n;
    return n.includes(x) ? n.filter((v) => (asc ? v < x : v > x)).length + 1 : NA;
  },
  SUBTOTAL: (a) => {
    const code = Number(single(a[0])) % 100;
    const f = ({ 1: 'AVERAGE', 2: 'COUNT', 3: 'COUNTA', 4: 'MAX', 5: 'MIN', 9: 'SUM' } as Record<number, string>)[code];
    if (!f) throw new UnsupportedFormula('SUBTOTAL');
    return FN[f](a.slice(1));
  },
  SUMPRODUCT: (a) => {
    const lists = a.map(flat);
    if (lists.some((l) => l.length !== lists[0].length)) return VALUE;
    let total = 0;
    for (let i = 0; i < lists[0].length; i++) {
      let p = 1;
      for (const l of lists) {
        const v = l[i];
        if (isErr(v)) return v;
        p *= typeof v === 'number' ? v : 0;
      }
      total += p;
    }
    return total;
  },

  COUNTIF: (a) => multiIf(a).filter(Boolean).length,
  COUNTIFS: (a) => multiIf(a).filter(Boolean).length,
  SUMIF: (a) => sum(pickNums(a[2] ?? a[0], multiIf([a[0], a[1]]))),
  SUMIFS: (a) => sum(pickNums(a[0], multiIf(a.slice(1)))),
  AVERAGEIF: (a) => FN.AVERAGE([[pickNums(a[2] ?? a[0], multiIf([a[0], a[1]]))]]),
  AVERAGEIFS: (a) => FN.AVERAGE([[pickNums(a[0], multiIf(a.slice(1)))]]),
  MAXIFS: (a) => FN.MAX([[pickNums(a[0], multiIf(a.slice(1)))]]),
  MINIFS: (a) => FN.MIN([[pickNums(a[0], multiIf(a.slice(1)))]]),

  AND: (a) => {
    const v = a.flatMap(flat).filter((x) => x !== null).map(truthy);
    return v.find(isErr) ?? v.every(Boolean);
  },
  OR: (a) => {
    const v = a.flatMap(flat).filter((x) => x !== null).map(truthy);
    return v.find(isErr) ?? v.some(Boolean);
  },
  XOR: (a) => a.flatMap(flat).filter((x) => truthy(x) === true).length % 2 === 1,
  NOT: scalarFn((v) => {
    const t = truthy(v);
    return isErr(t) ? t : !t;
  }),
  TRUE: () => true,
  FALSE: () => false,
  NA: () => NA,
  ISBLANK: (a) => single(a[0]) === null,
  ISERROR: (a) => isErr(single(a[0])),
  ISNA: (a) => {
    const v = single(a[0]);
    return isErr(v) && v.code === '#N/A';
  },
  ISNUMBER: (a) => (isMatrix(a[0]) ? a[0].map((r) => r.map((v) => typeof v === 'number')) : typeof a[0] === 'number'),
  ISTEXT: (a) => typeof single(a[0]) === 'string',

  VLOOKUP: (a) => lookup(a, false),
  HLOOKUP: (a) => lookup(a, true),
  MATCH: (a) => {
    const needle = single(a[0]);
    if (isErr(needle)) return needle;
    const i = matchIndex(needle, flat(a[1]), a.length < 3 ? 1 : Number(single(a[2])));
    return i === -1 ? NA : i + 1;
  },
  INDEX: (a) => {
    const m: Matrix = isMatrix(a[0]) ? a[0] : [[a[0]]];
    const r = num(single(a[1])), c = a[2] === undefined ? undefined : num(single(a[2]));
    if (isErr(r)) return r;
    if (isErr(c)) return c;
    const pick = m.length === 1 && c === undefined ? m[0][r - 1] : r === 0 ? undefined : m[r - 1]?.[(c ?? 1) - 1];
    if (pick === undefined) {
      if (r === 0 || c === 0) throw new UnsupportedFormula('INDEX with 0');
      return new ExcelError('#REF!');
    }
    return pick;
  },
  XLOOKUP: (a) => {
    const needle = single(a[0]);
    if (isErr(needle)) return needle;
    if (a.length > 4 && num(single(a[4])) !== 0) throw new UnsupportedFormula('XLOOKUP match mode');
    const list = flat(a[1]);
    const i = matchIndex(needle, a.length > 5 && num(single(a[5])) === -1 ? [...list].reverse() : list, 0);
    if (i === -1) return a[3] ?? NA;
    const at = a.length > 5 && num(single(a[5])) === -1 ? list.length - 1 - i : i;
    const ret = isMatrix(a[2]) ? a[2] : [[a[2]]];
    return ret.length === list.length ? (ret[at].length === 1 ? ret[at][0] : [ret[at]]) : flat(ret)[at] ?? NA;
  },

  LEFT: scalarFn((s, n = 1) => text(s).slice(0, Number(n))),
  RIGHT: scalarFn((s, n = 1) => (Number(n) <= 0 ? '' : text(s).slice(-Number(n)))),
  MID: scalarFn((s, st, n) => (Number(st) < 1 ? VALUE : text(s).substr(Number(st) - 1, Number(n)))),
  LEN: scalarFn((s) => text(s).length),
  FIND: scalarFn((f, s, st = 1) => {
    const i = text(s).indexOf(text(f), Number(st) - 1);
    return i === -1 ? VALUE : i + 1;
  }),
  SEARCH: scalarFn((f, s, st = 1) => {
    const i = text(s).toLowerCase().indexOf(text(f).toLowerCase(), Number(st) - 1);
    return i === -1 ? VALUE : i + 1;
  }),
  SUBSTITUTE: scalarFn((s, a, b, n) => {
    if (n === undefined) return text(s).split(text(a)).join(text(b));
    const parts = text(s).split(text(a));
    const k = Number(n);
    return k >= parts.length ? text(s) : parts.slice(0, k).join(text(a)) + text(b) + parts.slice(k).join(text(a));
  }),
  REPLACE: scalarFn((s, st, n, r) => text(s).slice(0, Number(st) - 1) + text(r) + text(s).slice(Number(st) - 1 + Number(n))),
  TRIM: scalarFn((s) => text(s).trim().replace(/ +/g, ' ')),
  UPPER: scalarFn((s) => text(s).toUpperCase()),
  LOWER: scalarFn((s) => text(s).toLowerCase()),
  PROPER: scalarFn((s) => text(s).toLowerCase().replace(/(^|[^a-z])([a-z])/g, (_, a, b) => a + b.toUpperCase())),
  EXACT: scalarFn((a, b) => text(a) === text(b)),
  REPT: scalarFn((s, n) => text(s).repeat(Math.max(0, Number(n)))),
  VALUE: scalarFn((s) => num(s)),
  TEXT: scalarFn((v, f) => formatText(v, text(f))),
  CONCATENATE: (a) => a.map(single).find(isErr) ?? a.map((v) => text(single(v))).join(''),
  CONCAT: (a) => a.flatMap(flat).find(isErr) ?? a.flatMap(flat).map(text).join(''),
  TEXTJOIN: (a) => {
    const skip = truthy(single(a[1])) === true;
    const v = a.slice(2).flatMap(flat);
    return v.find(isErr) ?? v.map(text).filter((x) => !skip || x !== '').join(text(single(a[0])));
  },
  TEXTAFTER: scalarFn((s, d) => {
    const i = text(s).indexOf(text(d));
    return i === -1 ? NA : text(s).slice(i + text(d).length);
  }),
  TEXTBEFORE: scalarFn((s, d) => {
    const i = text(s).indexOf(text(d));
    return i === -1 ? NA : text(s).slice(0, i);
  }),

  ROUND: numFn((x, d = 0) => round(x, d, Math.round)),
  ROUNDUP: numFn((x, d = 0) => round(x, d, Math.ceil)),
  ROUNDDOWN: numFn((x, d = 0) => round(x, d, Math.floor)),
  TRUNC: numFn((x, d = 0) => round(x, d, Math.floor)),
  INT: numFn((x) => Math.floor(x)),
  ABS: numFn((x) => Math.abs(x)),
  MOD: numFn((a, b) => (b === 0 ? DIV0 : a - b * Math.floor(a / b))),
  QUOTIENT: numFn((a, b) => (b === 0 ? DIV0 : Math.trunc(a / b))),
  POWER: numFn((a, b) => a ** b),
  SQRT: numFn((x) => (x < 0 ? new ExcelError('#NUM!') : Math.sqrt(x))),
  CEILING: numFn((x, s = 1) => (s === 0 ? 0 : Math.ceil(+(x / s).toPrecision(14)) * s)),
  FLOOR: numFn((x, s = 1) => (s === 0 ? DIV0 : Math.floor(+(x / s).toPrecision(14)) * s)),

  DATE: numFn((y, m, d) => toSerial(y, m - 1, d)),
  YEAR: numFn((n) => fromSerial(n).getUTCFullYear()),
  MONTH: numFn((n) => fromSerial(n).getUTCMonth() + 1),
  DAY: numFn((n) => fromSerial(n).getUTCDate()),
  WEEKDAY: numFn((n, type = 1) => {
    const d = fromSerial(n).getUTCDay();
    return type === 1 ? d + 1 : type === 2 ? ((d + 6) % 7) + 1 : (d + 6) % 7;
  }),
  DAYS: numFn((a, b) => Math.floor(a) - Math.floor(b)),
  EDATE: numFn((n, m) => addMonths(n, m, false)),
  EOMONTH: numFn((n, m) => addMonths(n, m, true)),
  DATEVALUE: numFn((n) => n),
  DATEDIF: scalarFn((a, b, u) => {
    const x = num(a), y = num(b);
    if (isErr(x)) return x;
    if (isErr(y)) return y;
    if (y < x) return new ExcelError('#NUM!');
    const unit = text(u).toUpperCase();
    if (unit === 'D') return Math.floor(y) - Math.floor(x);
    const p = fromSerial(x), q = fromSerial(y);
    const m = (q.getUTCFullYear() - p.getUTCFullYear()) * 12 + q.getUTCMonth() - p.getUTCMonth() - (q.getUTCDate() < p.getUTCDate() ? 1 : 0);
    if (unit === 'M') return m;
    if (unit === 'Y') return Math.floor(m / 12);
    if (unit === 'YM') return m % 12;
    throw new UnsupportedFormula('DATEDIF unit');
  }),
  NETWORKDAYS: (a) => {
    const x = num(single(a[0])), y = num(single(a[1]));
    if (isErr(x)) return x;
    if (isErr(y)) return y;
    const off = new Set(a[2] === undefined ? [] : flat(a[2]).map(num));
    let n = 0;
    for (let d = Math.min(x, y); d <= Math.max(x, y); d++) if (![0, 6].includes(fromSerial(d).getUTCDay()) && !off.has(d)) n++;
    return y < x ? -n : n;
  },
};
FN['RANK.EQ'] = FN.RANK;

/** Functions that only calculate the branch they need */
const LAZY = new Set(['IF', 'IFS', 'IFERROR', 'IFNA', 'SWITCH', 'CHOOSE']);

type Node = () => Value;

function parse(src: string, sheet: Matrix): Node {
  const toks = tokenize(src);
  let pos = 0;
  const peek = (v?: string) => (v === undefined ? toks[pos] : toks[pos]?.t === 'op' && toks[pos].v === v);
  const cell = (r: number, c: number): Scalar => sheet[r]?.[c] ?? null;

  function range(v: string): Matrix {
    const [a, b] = v.split(':');
    const p = (s: string) => {
      const m = s.match(/^([A-Z]+)(\d*)$/)!;
      return { c: colNum(m[1]), r: m[2] ? +m[2] - 1 : -1 };
    };
    const x = p(a), y = p(b);
    const r1 = x.r === -1 ? 0 : Math.min(x.r, y.r), r2 = y.r === -1 ? sheet.length : Math.max(x.r, y.r);
    const c1 = Math.min(x.c, y.c), c2 = Math.max(x.c, y.c);
    if (r2 - r1 > 5000) throw new UnsupportedFormula('Range too large');
    return Array.from({ length: r2 - r1 + 1 }, (_, i) => Array.from({ length: c2 - c1 + 1 }, (_, j) => cell(r1 + i, c1 + j)));
  }

  const LEVELS = [['=', '<>', '<', '>', '<=', '>='], ['&'], ['+', '-'], ['*', '/'], ['^']];
  function level(n: number): Node {
    if (n === LEVELS.length) return unary();
    let left = level(n + 1);
    while (toks[pos]?.t === 'op' && LEVELS[n].includes(toks[pos].v)) {
      const op = toks[pos++].v;
      const l = left, r = level(n + 1);
      left = () => broadcast(l(), r(), (a, b) => binary(op, a, b));
    }
    return left;
  }
  function unary(): Node {
    if (peek('-')) {
      pos++;
      const v = unary();
      return () => broadcast(v(), -1, (a, b) => binary('*', a, b));
    }
    if (peek('+')) {
      pos++;
      return unary();
    }
    let v = primary();
    while (peek('%')) {
      pos++;
      const inner = v;
      v = () => broadcast(inner(), 100, (a, b) => binary('/', a, b));
    }
    return v;
  }
  function primary(): Node {
    const t = toks[pos++];
    if (!t) throw new UnsupportedFormula('Formula is incomplete');
    if (t.t === 'num') return () => Number(t.v);
    if (t.t === 'str') return () => t.v;
    if (t.t === 'range') return () => range(t.v);
    if (t.t === 'ref') {
      const m = t.v.match(/^([A-Z]+)(\d+)$/)!;
      return () => cell(+m[2] - 1, colNum(m[1]));
    }
    if (t.t === 'op' && t.v === '(') {
      const v = level(0);
      if (peek(')')) pos++;
      return v;
    }
    if (t.t === 'name') {
      if (!peek('(')) {
        if (t.v === 'TRUE' || t.v === 'FALSE') return () => t.v === 'TRUE';
        throw new UnsupportedFormula(`Unknown name ${t.v}`);
      }
      pos++;
      const args: Node[] = [];
      while (toks[pos] && !peek(')')) {
        if (peek(',')) {
          pos++;
          args.push(() => null);
          continue;
        }
        args.push(level(0));
        if (peek(',')) {
          pos++;
          if (peek(')') && LAZY.has(t.v)) args.push(() => null);
        } else if (toks[pos] && !peek(')')) throw new UnsupportedFormula('Unexpected text in formula');
      }
      pos++; // closing bracket (Excel adds a missing one at the end by itself)
      return call(t.v, args);
    }
    throw new UnsupportedFormula(`Unexpected "${t.v}"`);
  }

  function call(name: string, args: Node[]): Node {
    if (LAZY.has(name)) {
      return () => {
        if (name === 'IFERROR' || name === 'IFNA') {
          const v = args[0]();
          const s = isMatrix(v) ? v[0][0] : v;
          return isErr(s) && (name === 'IFERROR' || s.code === '#N/A') ? args[1]() : v;
        }
        if (name === 'IF') {
          const cond = args[0]();
          if (isMatrix(cond) && cond.flat().length > 1) {
            const yes = args[1](), no = args[2] ? args[2]() : false;
            return cond.map((row, r) => row.map((c, k) => {
              const t = truthy(c), src = t === true ? yes : no;
              return isErr(t) ? t : isMatrix(src) ? src[r]?.[k] ?? null : src;
            }));
          }
          const c = truthy(single(cond));
          if (isErr(c)) return c;
          return c ? args[1]() : args[2] ? args[2]() : false;
        }
        if (name === 'IFS') {
          for (let i = 0; i + 1 < args.length; i += 2) {
            const c = truthy(single(args[i]()));
            if (isErr(c)) return c;
            if (c) return args[i + 1]();
          }
          return NA;
        }
        if (name === 'CHOOSE') {
          const n = num(single(args[0]()));
          return isErr(n) ? n : args[Math.trunc(n)]?.() ?? VALUE;
        }
        const v = single(args[0]());
        if (isErr(v)) return v;
        for (let i = 1; i + 1 < args.length; i += 2) if (compare(v, single(args[i]())) === 0) return args[i + 1]();
        return args.length % 2 === 0 ? args[args.length - 1]() : NA;
      };
    }
    const fn = FN[name];
    if (!fn) throw new UnsupportedFormula(`${name}() is not auto-checked`);
    return () => fn(args.map((a) => a()));
  }

  const root = level(0);
  if (pos < toks.length) throw new UnsupportedFormula('Extra text after the formula');
  return root;
}

/** Calculates a formula. Throws UnsupportedFormula when a human must check it. */
export function calculate(formula: string, sheet: Matrix): Value {
  const node = parse(formula, sheet);
  try {
    return node();
  } catch (e) {
    if (isErr(e)) return e;
    if (e instanceof UnsupportedFormula) throw e;
    // Wrong number of arguments and similar
    return VALUE;
  }
}

export function sameValue(a: Value, b: Value): boolean {
  if (isMatrix(a) || isMatrix(b)) {
    const x = isMatrix(a) ? a.flat() : [a], y = isMatrix(b) ? b.flat() : [b];
    return x.length === y.length && x.every((v, i) => sameValue(v, y[i]));
  }
  if (isErr(a) || isErr(b)) return isErr(a) && isErr(b) && a.code === b.code;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  if (a === null || b === null) return (a === null || a === '' || a === 0) && (b === null || b === '' || b === 0);
  if (typeof a !== typeof b) return false;
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}

export function showValue(v: Value): string {
  return isMatrix(v) ? v.flat().map(text).join(', ') : v === null ? '(blank)' : text(v);
}
export const isExcelError = (v: Value): boolean => isErr(isMatrix(v) ? v[0]?.[0] : v);

/**
 * Same grid with values moved around and changed. A real formula still agrees with the model
 * answer on these; a typed-in result or a formula that only fits the sample does not.
 */
export function gridVariants(grid: Grid, count = 5): Grid[] {
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed / 2147483648);
  const variants: Grid[] = [];
  for (let v = 0; v < count; v++) {
    const rows = grid.rows.map((r) => [...r]);
    for (let c = 0; c < grid.headers.length; c++) {
      for (let r = rows.length - 1; r > 0; r--) {
        const k = Math.floor(rand() * (r + 1));
        [rows[r][c], rows[k][c]] = [rows[k][c], rows[r][c]];
      }
      if (v % 2 === 1) {
        for (const row of rows) if (typeof row[c] === 'number' && rand() < 0.5) row[c] = row[c] + 1 + Math.floor(rand() * 4);
      }
    }
    variants.push({ headers: grid.headers, rows });
  }
  return variants;
}
