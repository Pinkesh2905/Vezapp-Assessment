/**
 * MySQL compatibility layer for the SQLite (sql.js) sandbox.
 *
 * Candidates are asked to write MySQL, but the sandbox engine is SQLite. This file
 *  1. rewrites common MySQL-only syntax into SQLite syntax (token based, so text
 *     inside quotes and comments is never touched), and
 *  2. registers MySQL functions that SQLite does not have.
 */

type TokenType = 'word' | 'str' | 'ident' | 'num' | 'op' | 'ws';
interface Token {
  t: TokenType;
  v: string;
}

export function tokenizeSql(sql: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const c = sql[i];
    // Comments become a single space
    if ((c === '-' && sql[i + 1] === '-') || c === '#') {
      while (i < n && sql[i] !== '\n') i++;
      out.push({ t: 'ws', v: ' ' });
      continue;
    }
    if (c === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      out.push({ t: 'ws', v: ' ' });
      continue;
    }
    if (/\s/.test(c)) {
      let j = i;
      while (j < n && /\s/.test(sql[j])) j++;
      out.push({ t: 'ws', v: sql.slice(i, j) });
      i = j;
      continue;
    }
    // MySQL strings: 'x' or "x", with '' / "" / backslash escapes
    if (c === "'" || c === '"') {
      let j = i + 1;
      let text = '';
      let closed = false;
      while (j < n) {
        if (sql[j] === '\\' && j + 1 < n) {
          const next = sql[j + 1];
          text += next === 'n' ? '\n' : next === 't' ? '\t' : next === '%' || next === '_' ? `\\${next}` : next;
          j += 2;
        } else if (sql[j] === c) {
          if (sql[j + 1] === c) {
            text += c;
            j += 2;
          } else {
            closed = true;
            j++;
            break;
          }
        } else {
          text += sql[j++];
        }
      }
      const escaped = text.replace(/'/g, "''");
      out.push({ t: 'str', v: closed ? `'${escaped}'` : `'${escaped}` });
      i = j;
      continue;
    }
    if (c === '`') {
      const end = sql.indexOf('`', i + 1);
      const j = end === -1 ? n : end + 1;
      out.push({ t: 'ident', v: sql.slice(i, j) });
      i = j;
      continue;
    }
    if (/[A-Za-z_@$]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_@$]/.test(sql[j])) j++;
      out.push({ t: 'word', v: sql.slice(i, j) });
      i = j;
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(sql[i + 1] || ''))) {
      let j = i;
      while (j < n && /[0-9.]/.test(sql[j])) j++;
      out.push({ t: 'num', v: sql.slice(i, j) });
      i = j;
      continue;
    }
    const three = sql.slice(i, i + 3);
    const two = sql.slice(i, i + 2);
    const op = three === '<=>' ? three : ['<=', '>=', '<>', '!=', '||', '&&'].includes(two) ? two : c;
    out.push({ t: 'op', v: op });
    i += op.length;
  }
  return out;
}

const up = (t?: Token) => (t && t.t === 'word' ? t.v.toUpperCase() : '');
const isOp = (t: Token | undefined, v: string) => !!t && t.t === 'op' && t.v === v;
const word = (v: string): Token => ({ t: 'word', v });
const op = (v: string): Token => ({ t: 'op', v });

/** Splits on top-level semicolons, ignoring empty pieces. */
export function splitStatements(sql: string): string[] {
  const parts: string[] = [];
  let cur = '';
  for (const tok of tokenizeSql(sql)) {
    if (isOp(tok, ';')) {
      if (cur.trim()) parts.push(cur.trim());
      cur = '';
    } else cur += tok.v;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

export function detectStatementType(sql: string): string {
  const toks = tokenizeSql(sql).filter((t) => t.t !== 'ws');
  let i = 0;
  while (isOp(toks[i], '(')) i++;
  const first = up(toks[i]);
  const second = up(toks[i + 1]);
  if (first === 'WITH') {
    let depth = 0;
    for (const t of toks) {
      if (isOp(t, '(')) depth++;
      else if (isOp(t, ')')) depth--;
      else if (depth === 0 && ['SELECT', 'INSERT', 'UPDATE', 'DELETE'].includes(up(t))) return up(t).toLowerCase();
    }
    return 'select';
  }
  if (['SELECT', 'SHOW', 'DESCRIBE', 'DESC', 'VALUES', 'EXPLAIN'].includes(first)) return 'select';
  if (first === 'INSERT' || first === 'REPLACE') return 'insert';
  if (first === 'UPDATE') return 'update';
  if (first === 'DELETE' || first === 'TRUNCATE') return 'delete';
  if (first === 'CREATE' && (second === 'TABLE' || second === 'TEMPORARY')) return 'create';
  if (first === 'ALTER' && second === 'TABLE') return 'alter';
  if (first === 'DROP' && second === 'TABLE') return 'drop';
  return 'other';
}

/** True when a CTE refers to itself. Recursive CTEs could run forever, so they are blocked. */
export function hasRecursiveCte(sql: string): boolean {
  const toks = tokenizeSql(sql).filter((t) => t.t !== 'ws');
  if (!toks.some((t) => up(t) === 'WITH')) return false;
  for (let i = 0; i < toks.length - 2; i++) {
    if (up(toks[i + 1]) !== 'AS' || !isOp(toks[i + 2], '(')) continue;
    const name = toks[i].v.replace(/`/g, '').toUpperCase();
    let depth = 0;
    for (let j = i + 2; j < toks.length; j++) {
      if (isOp(toks[j], '(')) depth++;
      else if (isOp(toks[j], ')')) {
        if (--depth === 0) break;
      } else if (['FROM', 'JOIN'].includes(up(toks[j])) && (toks[j + 1]?.v || '').replace(/`/g, '').toUpperCase() === name) {
        return true;
      }
    }
  }
  return toks.some((t) => up(t) === 'RECURSIVE');
}

const UNITS = ['MICROSECOND', 'SECOND', 'MINUTE', 'HOUR', 'DAY', 'WEEK', 'MONTH', 'QUARTER', 'YEAR'];

function closeIndex(toks: Token[], open: number): number {
  let depth = 0;
  for (let i = open; i < toks.length; i++) {
    if (isOp(toks[i], '(')) depth++;
    else if (isOp(toks[i], ')') && --depth === 0) return i;
  }
  return toks.length;
}

/** Index of a top-level keyword between two positions, or -1 */
function findAtDepth(toks: Token[], from: number, to: number, kw: string): number {
  let depth = 0;
  for (let i = from; i < to; i++) {
    if (isOp(toks[i], '(')) depth++;
    else if (isOp(toks[i], ')')) depth--;
    else if (depth === 0 && up(toks[i]) === kw) return i;
  }
  return -1;
}

/** SQLite does not allow brackets around a whole SELECT: (SELECT ...) UNION (SELECT ...) */
function unwrapSelects(toks: Token[]): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < toks.length; i++) {
    const startsQuery = i === 0 || ['UNION', 'ALL', 'EXCEPT', 'INTERSECT'].includes(up(toks[i - 1]));
    if (startsQuery && isOp(toks[i], '(') && ['SELECT', 'WITH'].includes(up(toks[i + 1]))) {
      const end = closeIndex(toks, i);
      const inner = toks.slice(i + 1, end);
      const wrap = findAtDepth(toks, i + 1, end, 'ORDER') !== -1 || findAtDepth(toks, i + 1, end, 'LIMIT') !== -1;
      out.push(...(wrap ? [word('SELECT'), op('*'), word('FROM'), op('('), ...inner, op(')')] : inner));
      i = end;
    } else out.push(toks[i]);
  }
  return out;
}

export function translateMySql(sql: string): string {
  // Work without whitespace, then join with spaces. Keeps the look-ahead logic simple.
  let toks = tokenizeSql(sql).filter((t) => t.t !== 'ws');
  while (toks.length && isOp(toks[toks.length - 1], ';')) toks.pop();
  toks = unwrapSelects(toks);
  const first = up(toks[0]);

  // ── Whole-statement helpers ────────────────────────────────────────────
  if (first === 'SHOW' && up(toks[1]) === 'TABLES') {
    return "SELECT name AS Tables_in_sandbox FROM sqlite_master WHERE type = 'table' ORDER BY name";
  }
  const describeTarget =
    (first === 'DESCRIBE' || first === 'DESC') && toks.length === 2
      ? toks[1]
      : first === 'SHOW' && up(toks[1]) === 'COLUMNS' && up(toks[2]) === 'FROM'
      ? toks[3]
      : undefined;
  if (describeTarget) {
    const t = describeTarget.v.replace(/[`']/g, '');
    return `SELECT name AS Field, type AS Type, CASE WHEN "notnull" = 1 THEN 'NO' ELSE 'YES' END AS "Null", CASE WHEN pk > 0 THEN 'PRI' ELSE '' END AS "Key" FROM pragma_table_info('${t}')`;
  }
  if (first === 'TRUNCATE') {
    const target = up(toks[1]) === 'TABLE' ? toks[2] : toks[1];
    return `DELETE FROM ${target?.v ?? ''}`;
  }
  if (first === 'INSERT' && up(toks[1]) === 'IGNORE') toks.splice(1, 1, word('OR'), word('IGNORE'));

  // ── INSERT ... ON DUPLICATE KEY UPDATE → SQLite upsert ─────────────────
  if (first === 'INSERT') {
    for (let i = 0; i < toks.length - 3; i++) {
      if (up(toks[i]) === 'ON' && up(toks[i + 1]) === 'DUPLICATE' && up(toks[i + 2]) === 'KEY' && up(toks[i + 3]) === 'UPDATE') {
        const head = toks.slice(0, i);
        const tail = toks.slice(i + 4);
        // MySQL 8 row alias: VALUES (...) AS new ON DUPLICATE KEY UPDATE x = new.x
        let alias = '';
        if (up(head[head.length - 2]) === 'AS' && isOp(head[head.length - 3], ')')) {
          alias = head[head.length - 1].v.replace(/`/g, '').toUpperCase();
          head.splice(head.length - 2, 2);
        }
        const newTail: Token[] = [];
        for (let k = 0; k < tail.length; k++) {
          if (up(tail[k]) === 'VALUES' && isOp(tail[k + 1], '(') && isOp(tail[k + 3], ')')) {
            newTail.push(word('excluded'), op('.'), tail[k + 2]);
            k += 3;
          } else if (alias && tail[k].v.replace(/`/g, '').toUpperCase() === alias && isOp(tail[k + 1], '.')) {
            newTail.push(word('excluded'));
          } else newTail.push(tail[k]);
        }
        toks = [...head, word('ON'), word('CONFLICT'), word('DO'), word('UPDATE'), word('SET'), ...newTail];
        break;
      }
    }
  }

  // ── CREATE / ALTER TABLE column options ────────────────────────────────
  if (first === 'CREATE' || first === 'ALTER') {
    const cleaned: Token[] = [];
    let depth = 0;
    for (let i = 0; i < toks.length; i++) {
      const w = up(toks[i]);
      if (isOp(toks[i], '(')) depth++;
      if (isOp(toks[i], ')')) depth--;
      if (first === 'CREATE' && depth === 0 && cleaned.length > 3 && ['ENGINE', 'DEFAULT', 'CHARSET', 'COLLATE', 'AUTO_INCREMENT', 'COMMENT'].includes(w)) break;
      if (w === 'AUTO_INCREMENT') continue;
      if (w === 'COMMENT' && toks[i + 1]?.t === 'str') {
        i++;
        continue;
      }
      if (w === 'ON' && up(toks[i + 1]) === 'UPDATE' && ['CURRENT_TIMESTAMP', 'NOW'].includes(up(toks[i + 2]))) {
        i += 2;
        if (isOp(toks[i + 1], '(')) i = closeIndex(toks, i + 1);
        continue;
      }
      if ((w === 'ENUM' || w === 'SET') && isOp(toks[i + 1], '(')) {
        cleaned.push(word('TEXT'));
        i = closeIndex(toks, i + 1);
        continue;
      }
      if (w === 'NOW' && isOp(toks[i + 1], '(') && isOp(toks[i + 2], ')')) {
        cleaned.push(word('CURRENT_TIMESTAMP'));
        i += 2;
        continue;
      }
      // ALTER TABLE t ADD COLUMN x INT AFTER y  → position is ignored
      if (first === 'ALTER' && (w === 'AFTER' || w === 'FIRST') && i > 4) {
        if (w === 'AFTER') i++;
        continue;
      }
      cleaned.push(toks[i]);
    }
    return cleaned.map((t) => t.v).join(' ');
  }

  // ── Expressions ────────────────────────────────────────────────────────
  for (let i = 0; i < toks.length; i++) {
    const w = up(toks[i]);
    const next = toks[i + 1];
    const call = isOp(next, '(');

    if ((w === 'LEFT' || w === 'RIGHT') && call) toks[i] = word(`my_${w.toLowerCase()}`);
    else if (w === 'CURRENT_DATE' && call) toks[i] = word('curdate');
    else if (w === 'CURRENT_TIMESTAMP' && call) toks[i] = word('now');
    else if (w === 'FORMAT' && call) toks[i] = word('my_format');
    else if (w === 'DATE' && call) toks[i] = word('my_date');
    else if (w === 'RLIKE') toks[i] = word('REGEXP');
    else if (w === 'DIV') toks[i] = op('/');
    else if (w === 'MOD' && !call) toks[i] = op('%');
    else if (w === 'FROM' && up(next) === 'DUAL') toks.splice(i, 2);
    else if (w === 'TIMESTAMPDIFF' && call && UNITS.includes(up(toks[i + 2]))) {
      toks[i + 2] = { t: 'str', v: `'${up(toks[i + 2])}'` };
    } else if (w === 'EXTRACT' && call && up(toks[i + 3]) === 'FROM') {
      toks[i] = word('my_extract');
      toks[i + 2] = { t: 'str', v: `'${up(toks[i + 2])}'` };
      toks[i + 3] = op(',');
    } else if (['DATE_ADD', 'DATE_SUB', 'ADDDATE', 'SUBDATE'].includes(w) && call) {
      const end = closeIndex(toks, i + 1);
      const iv = findAtDepth(toks, i + 2, end, 'INTERVAL');
      if (iv !== -1 && UNITS.includes(up(toks[end - 1]))) {
        toks[end - 1] = { t: 'str', v: `'${up(toks[end - 1])}'` };
        toks.splice(end - 1, 0, op(','));
        toks.splice(iv, 1);
      }
    } else if (w === 'CAST' && call) {
      const end = closeIndex(toks, i + 1);
      const as = findAtDepth(toks, i + 2, end, 'AS');
      const type = as === -1 ? '' : up(toks[as + 1]);
      if (type === 'UNSIGNED' || type === 'SIGNED') toks.splice(as + 1, end - as - 1, word('INTEGER'));
      else if (type === 'CHAR' || type === 'NCHAR') toks.splice(as + 1, end - as - 1, word('TEXT'));
      else if (type === 'DATE') {
        toks.splice(as, end - as);
        toks[i] = word('my_date');
      } else if (type === 'DECIMAL') {
        const scale = isOp(toks[as + 4], ',') ? toks[as + 5].v : '0';
        toks.splice(as, end - as, op(','), { t: 'num', v: scale });
        toks[i] = word('round');
      }
    } else if (w === 'GROUP_CONCAT' && call) {
      let end = closeIndex(toks, i + 1);
      const sep = findAtDepth(toks, i + 2, end, 'SEPARATOR');
      if (sep !== -1) {
        const sepTok = toks[sep + 1];
        toks.splice(sep, 2);
        end -= 2;
        if (up(toks[i + 2]) === 'DISTINCT') {
          // SQLite allows no separator with DISTINCT: swap the default comma afterwards
          toks.splice(end + 1, 0, op(','), { t: 'str', v: "','" }, op(','), sepTok, op(')'));
          toks.splice(i, 0, word('replace'), op('('));
          i += 2;
        } else {
          const ob = findAtDepth(toks, i + 2, end, 'ORDER');
          toks.splice(ob === -1 ? end : ob, 0, op(','), sepTok);
        }
      }
    } else if (toks[i].t === 'op') {
      // MySQL "/" is always decimal division; SQLite does integer division on integers
      if (toks[i].v === '/') toks.splice(i, 1, op('*'), { t: 'num', v: '1.0' }, op('/')), (i += 2);
      else if (toks[i].v === '<=>') toks[i] = word('IS');
      else if (toks[i].v === '&&') toks[i] = word('AND');
      else if (toks[i].v === '||') toks[i] = word('OR');
      else if (toks[i].v === '!') toks[i] = word('NOT');
    }
  }
  return toks.map((t) => t.v).join(' ').replace(/ \. /g, '.');
}

/**
 * Valid MySQL that this SQLite-based sandbox cannot run. An answer that fails because of one of
 * these must go to a human reviewer, not be marked wrong.
 */
export function unsupportedMySqlReason(sql: string, engineError = ''): string | null {
  const flat = tokenizeSql(sql).map((t) => (t.t === 'str' ? "''" : t.v)).join('').toUpperCase().replace(/\s+/g, ' ');
  if (/^ ?UPDATE .*\bJOIN\b.*\bSET\b/.test(flat) || /^ ?UPDATE [^ ]+( AS)?( [A-Z0-9_]+)? ?,.*\bSET\b/.test(flat)) return 'UPDATE with JOIN';
  if (/^ ?DELETE [A-Z0-9_`.]+ FROM/.test(flat)) return 'DELETE with JOIN';
  if (/^ ?(UPDATE|DELETE) .*\bLIMIT\b/.test(flat)) return 'UPDATE/DELETE with LIMIT';
  if (/\bWITH ROLLUP\b/.test(flat)) return 'WITH ROLLUP';
  if (/[+-] ?INTERVAL\b/.test(flat)) return 'INTERVAL arithmetic without DATE_ADD/DATE_SUB';
  if (/^ ?(INSERT|REPLACE) .*\bINTO [A-Z0-9_`]+ SET\b/.test(flat)) return 'INSERT ... SET';
  if (/^ ?ALTER TABLE .*\b(MODIFY|CHANGE|ADD (UNIQUE|INDEX|KEY|PRIMARY|CONSTRAINT|FOREIGN))\b/.test(flat)) return 'ALTER TABLE MODIFY / CHANGE / ADD KEY';
  if (/^ ?ALTER TABLE .*,/.test(flat.replace(/\([^)]*\)/g, ''))) return 'several changes in one ALTER TABLE';
  if (/^ ?CREATE TABLE .*[(,] ?(UNIQUE )?(KEY|INDEX)\b/.test(flat)) return 'KEY / INDEX inside CREATE TABLE';
  if (/\b(WITH RECURSIVE|STRAIGHT_JOIN|LATERAL)\b/.test(flat) || /RECURSIVE/i.test(engineError)) return 'recursive queries';
  if (/\bSELECT\b.*(:=)/.test(flat)) return 'user variables (@x := ...)';
  const fn = engineError.match(/no such function: (\w+)/i)?.[1]?.toUpperCase();
  if (fn && OTHER_MYSQL_FUNCTIONS.has(fn)) return `${fn}()`;
  return null;
}

const OTHER_MYSQL_FUNCTIONS = new Set(
  ('ADDTIME ASCII BIN BIT_COUNT CONV CONVERT CONVERT_TZ CRC32 ELT EXPORT_SET FROM_BASE64 FROM_DAYS FROM_UNIXTIME HEX INET_ATON ' +
    'MAKEDATE MAKETIME MD5 OCT PERIOD_ADD PERIOD_DIFF SHA1 SHA2 SOUNDEX STDDEV STDDEV_POP STDDEV_SAMP STD VARIANCE VAR_POP VAR_SAMP ' +
    'SUBTIME TIME TIMEDIFF TIMESTAMPADD TIMESTAMP TIME_FORMAT TIME_TO_SEC SEC_TO_TIME TO_BASE64 TO_DAYS UNIX_TIMESTAMP UTC_DATE UUID ' +
    'WEEKOFYEAR YEARWEEK REGEXP_LIKE REGEXP_REPLACE REGEXP_SUBSTR ANY_VALUE BIT_AND BIT_OR INSERT SPACE STRCMP QUOTE').split(' ')
);

// ─── MySQL functions registered in SQLite ───────────────────────────────────
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const p2 = (n: number) => String(n).padStart(2, '0');

function parseDate(v: any): Date | null {
  const m = String(v ?? '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null;
}
const ymd = (d: Date) => `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
const hms = (d: Date) => `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`;
/** Current time in India, where the interviews happen */
const nowIst = () => new Date(Date.now() + 5.5 * 3600 * 1000);

function addInterval(v: any, amount: any, unit: string, sign: 1 | -1): string | null {
  const d = parseDate(v);
  if (!d) return null;
  const n = Number(amount) * sign;
  const hasTime = /\d:\d/.test(String(v)) || ['HOUR', 'MINUTE', 'SECOND'].includes(unit);
  if (unit === 'MONTH' || unit === 'QUARTER' || unit === 'YEAR') {
    const months = n * (unit === 'YEAR' ? 12 : unit === 'QUARTER' ? 3 : 1);
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + months);
    d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  } else {
    const secs: Record<string, number> = { SECOND: 1, MINUTE: 60, HOUR: 3600, DAY: 86400, WEEK: 604800 };
    d.setTime(d.getTime() + n * (secs[unit] ?? 86400) * 1000);
  }
  return hasTime ? `${ymd(d)} ${hms(d)}` : ymd(d);
}

function dateFormat(v: any, fmt: any): string | null {
  const d = parseDate(v);
  if (!d) return null;
  const h = d.getUTCHours();
  const h12 = h % 12 || 12;
  const map: Record<string, string> = {
    Y: String(d.getUTCFullYear()), y: String(d.getUTCFullYear()).slice(-2),
    m: p2(d.getUTCMonth() + 1), c: String(d.getUTCMonth() + 1), M: MONTHS[d.getUTCMonth()], b: MONTHS[d.getUTCMonth()].slice(0, 3),
    d: p2(d.getUTCDate()), e: String(d.getUTCDate()), W: DAYS[d.getUTCDay()], a: DAYS[d.getUTCDay()].slice(0, 3), w: String(d.getUTCDay()),
    H: p2(h), k: String(h), h: p2(h12), I: p2(h12), l: String(h12), i: p2(d.getUTCMinutes()), s: p2(d.getUTCSeconds()), S: p2(d.getUTCSeconds()),
    p: h < 12 ? 'AM' : 'PM', T: hms(d), '%': '%',
  };
  return String(fmt).replace(/%(.)/g, (_, k) => map[k] ?? k);
}

function strToDate(v: any, fmt: any): string | null {
  const keys: string[] = [];
  const pattern = String(fmt)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/%(.)/g, (_, k) => {
      keys.push(k);
      if (k === 'Y') return '(\\d{4})';
      if (k === 'M' || k === 'b') return '([A-Za-z]+)';
      if (k === 'p') return '(AM|PM)';
      return '(\\d{1,2})';
    });
  const m = String(v).trim().match(new RegExp(`^${pattern}`, 'i'));
  if (!m) return null;
  let y = 2000, mo = 1, da = 1, h = 0, mi = 0, s = 0, time = false, pm: string | null = null;
  keys.forEach((k, i) => {
    const x = m[i + 1];
    if (k === 'Y') y = +x;
    else if (k === 'y') y = 2000 + +x;
    else if (k === 'm' || k === 'c') mo = +x;
    else if (k === 'M' || k === 'b') mo = MONTHS.findIndex((n) => n.toLowerCase().startsWith(x.toLowerCase().slice(0, 3))) + 1;
    else if (k === 'd' || k === 'e') da = +x;
    else if ('HkhIl'.includes(k)) (h = +x), (time = true);
    else if (k === 'i') (mi = +x), (time = true);
    else if (k === 's' || k === 'S') (s = +x), (time = true);
    else if (k === 'p') pm = x.toUpperCase();
  });
  if (pm) h = (h % 12) + (pm === 'PM' ? 12 : 0);
  const iso = `${y}-${p2(mo)}-${p2(da)}`;
  if (!parseDate(iso)) return null;
  return time ? `${iso} ${p2(h)}:${p2(mi)}:${p2(s)}` : iso;
}

function monthsBetween(a: Date, b: Date): number {
  let m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  const rest = (d: Date) => d.getUTCDate() * 86400 + d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds();
  if (m > 0 && rest(b) < rest(a)) m--;
  if (m < 0 && rest(b) > rest(a)) m++;
  return m;
}

const part = (get: (d: Date) => number | string) => (v: any) => {
  const d = parseDate(v);
  return d ? get(d) : null;
};

type SqlFn = (...args: any[]) => any;

/** name → function. NULL in → NULL out unless listed in NULL_SAFE. */
const FUNCTIONS: Record<string, SqlFn> = {
  my_left: (s, n) => String(s).slice(0, Math.max(0, n)),
  my_right: (s, n) => (n <= 0 ? '' : String(s).slice(-n)),
  year: part((d) => d.getUTCFullYear()),
  month: part((d) => d.getUTCMonth() + 1),
  day: part((d) => d.getUTCDate()),
  dayofmonth: part((d) => d.getUTCDate()),
  hour: part((d) => d.getUTCHours()),
  minute: part((d) => d.getUTCMinutes()),
  second: part((d) => d.getUTCSeconds()),
  quarter: part((d) => Math.floor(d.getUTCMonth() / 3) + 1),
  dayofweek: part((d) => d.getUTCDay() + 1),
  weekday: part((d) => (d.getUTCDay() + 6) % 7),
  dayofyear: part((d) => Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1),
  week: part((d) => {
    const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1);
    const firstSunday = (7 - new Date(jan1).getUTCDay()) % 7;
    const yday = Math.floor((d.getTime() - jan1) / 86400000);
    return yday < firstSunday ? 0 : Math.floor((yday - firstSunday) / 7) + 1;
  }),
  monthname: part((d) => MONTHS[d.getUTCMonth()]),
  dayname: part((d) => DAYS[d.getUTCDay()]),
  last_day: part((d) => ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)))),
  my_date: part(ymd),
  my_extract: (u, v) => FUNCTIONS[String(u).toLowerCase()]?.(v) ?? null,
  date_format: dateFormat,
  str_to_date: strToDate,
  datediff: (a, b) => {
    const x = parseDate(a), y = parseDate(b);
    return x && y ? Math.round((Date.parse(ymd(x)) - Date.parse(ymd(y))) / 86400000) : null;
  },
  timestampdiff: (u, a, b) => {
    const x = parseDate(a), y = parseDate(b);
    if (!x || !y) return null;
    if (u === 'MONTH') return monthsBetween(x, y);
    if (u === 'QUARTER') return Math.trunc(monthsBetween(x, y) / 3);
    if (u === 'YEAR') return Math.trunc(monthsBetween(x, y) / 12);
    const secs: Record<string, number> = { SECOND: 1, MINUTE: 60, HOUR: 3600, DAY: 86400, WEEK: 604800 };
    return Math.trunc((y.getTime() - x.getTime()) / 1000 / (secs[u] ?? 1));
  },
  date_add: (v, n, u = 'DAY') => addInterval(v, n, u, 1),
  adddate: (v, n, u = 'DAY') => addInterval(v, n, u, 1),
  date_sub: (v, n, u = 'DAY') => addInterval(v, n, u, -1),
  subdate: (v, n, u = 'DAY') => addInterval(v, n, u, -1),
  now: () => `${ymd(nowIst())} ${hms(nowIst())}`,
  sysdate: () => `${ymd(nowIst())} ${hms(nowIst())}`,
  curdate: () => ymd(nowIst()),
  curtime: () => hms(nowIst()),
  concat: (...a) => a.join(''),
  concat_ws: (sep, ...a) => (sep === null ? null : a.filter((x) => x !== null).join(sep)),
  regexp: (pattern, value) => (new RegExp(String(pattern), 'i').test(String(value)) ? 1 : 0),
  mod: (a, b) => (Number(b) === 0 ? null : Number(a) % Number(b)),
  ceil: (a) => Math.ceil(a),
  ceiling: (a) => Math.ceil(a),
  floor: (a) => Math.floor(a),
  power: (a, b) => Math.pow(a, b),
  pow: (a, b) => Math.pow(a, b),
  sqrt: (a) => (a < 0 ? null : Math.sqrt(a)),
  truncate: (a, n) => Math.trunc(a * 10 ** n) / 10 ** n,
  greatest: (...a) => a.reduce((x, y) => (y > x ? y : x)),
  least: (...a) => a.reduce((x, y) => (y < x ? y : x)),
  isnull: (a) => (a === null ? 1 : 0),
  field: (x, ...a) => (x === null ? 0 : a.findIndex((y) => String(y).toLowerCase() === String(x).toLowerCase()) + 1),
  find_in_set: (x, list) => String(list).split(',').indexOf(String(x)) + 1,
  substring_index: (s, d, n) => {
    const parts = String(s).split(String(d));
    return n > 0 ? parts.slice(0, n).join(d) : n < 0 ? parts.slice(n).join(d) : '';
  },
  char_length: (s) => String(s).length,
  character_length: (s) => String(s).length,
  locate: (sub, s, start = 1) => String(s).toLowerCase().indexOf(String(sub).toLowerCase(), start - 1) + 1,
  position: (sub, s) => String(s).toLowerCase().indexOf(String(sub).toLowerCase()) + 1,
  lpad: (s, n, p) => (String(s).length >= n ? String(s).slice(0, n) : String(s).padStart(n, p)),
  rpad: (s, n, p) => (String(s).length >= n ? String(s).slice(0, n) : String(s).padEnd(n, p)),
  ucase: (s) => String(s).toUpperCase(),
  lcase: (s) => String(s).toLowerCase(),
  mid: (s, start, len) => String(s).substr(start - 1, len),
  reverse: (s) => String(s).split('').reverse().join(''),
  repeat: (s, n) => String(s).repeat(Math.min(Math.max(0, n), 1000)),
  my_format: (x, n) => Number(x).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n }),
};
const NULL_SAFE = new Set(['concat_ws', 'isnull', 'field', 'now', 'curdate', 'curtime', 'sysdate']);

export function registerMySqlFunctions(db: { create_function(name: string, fn: SqlFn): unknown }) {
  for (const [name, fn] of Object.entries(FUNCTIONS)) {
    const wrapped: SqlFn = (...args) => {
      if (!NULL_SAFE.has(name) && args.some((a) => a === null)) return null;
      const r = fn(...args);
      return typeof r === 'number' && !Number.isFinite(r) ? null : r;
    };
    // sql.js reads fn.length as the argument count; -1 means "any number"
    Object.defineProperty(wrapped, 'length', { value: -1 });
    db.create_function(name, wrapped);
  }
}
