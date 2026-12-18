// Pure client-side relational SQL engine (zero eval) for the In-Browser SQL Playground

export interface SqlTable {
  columns: string[];
  rows: Array<Record<string, string | number>>;
}

export interface SqlResult {
  ok: boolean;
  columns: string[];
  rows: Array<Record<string, string | number>>;
  message?: string;
  error?: string;
}

export function createStarterSqlDatabase(): Record<string, SqlTable> {
  return {
    missions: {
      columns: ['id', 'agency', 'target', 'year', 'budget_m'],
      rows: [
        { id: 1, agency: 'NASA', target: 'Moon', year: 1969, budget_m: 25400 },
        { id: 2, agency: 'ESA', target: 'Comet', year: 2014, budget_m: 1400 },
        { id: 3, agency: 'NASA', target: 'Mars', year: 2021, budget_m: 2700 },
        { id: 4, agency: 'JAXA', target: 'Asteroid', year: 2020, budget_m: 290 },
        { id: 5, agency: 'ISRO', target: 'Moon', year: 2023, budget_m: 75 },
      ],
    },
    books: {
      columns: ['id', 'title', 'author', 'year', 'pages'],
      rows: [
        { id: 1, title: 'The Odyssey', author: 'Homer', year: -750, pages: 541 },
        { id: 2, title: 'Principia Mathematica', author: 'Newton', year: 1687, pages: 510 },
        { id: 3, title: 'Frankenstein', author: 'Shelley', year: 1818, pages: 280 },
        { id: 4, title: 'Foundation', author: 'Asimov', year: 1951, pages: 255 },
      ],
    },
  };
}

function parseSqlValue(raw: string): string | number {
  const trimmed = raw.trim();
  if ((trimmed.startsWith("'") && trimmed.endsWith("'")) || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
    return trimmed.slice(1, -1);
  }
  const n = Number(trimmed);
  return trimmed !== '' && Number.isFinite(n) ? n : trimmed;
}

export function executeSqlStatement(
  db: Record<string, SqlTable>,
  sqlRaw: string
): SqlResult {
  const sql = sqlRaw.trim().replace(/;+$/, '').trim();
  if (!sql) return { ok: false, columns: [], rows: [], error: 'Enter a SQL query.' };

  const upper = sql.toUpperCase();

  // CREATE TABLE name (col1, col2, ...)
  if (upper.startsWith('CREATE TABLE ')) {
    const m = sql.match(/^CREATE\s+TABLE\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]+)\)$/i);
    if (!m) return { ok: false, columns: [], rows: [], error: 'Syntax: CREATE TABLE name (col1, col2)' };
    const tableName = m[1].toLowerCase();
    const cols = m[2].split(',').map((c) => c.trim().split(/\s+/)[0]).filter(Boolean);
    db[tableName] = { columns: cols, rows: [] };
    return { ok: true, columns: ['status'], rows: [{ status: `Created table "${tableName}" (${cols.join(', ')})` }] };
  }

  // INSERT INTO table (c1, c2) VALUES (v1, v2)
  if (upper.startsWith('INSERT INTO ')) {
    const m = sql.match(/^INSERT\s+INTO\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:\(([^)]+)\))?\s*VALUES\s*\(([^)]+)\)$/i);
    if (!m) return { ok: false, columns: [], rows: [], error: 'Syntax: INSERT INTO table (cols) VALUES (vals)' };
    const tableName = m[1].toLowerCase();
    const table = db[tableName];
    if (!table) return { ok: false, columns: [], rows: [], error: `Table "${tableName}" does not exist.` };
    const cols = m[2] ? m[2].split(',').map((s) => s.trim()) : table.columns;
    const vals = m[3].split(',').map((v) => parseSqlValue(v));
    if (cols.length !== vals.length) {
      return { ok: false, columns: [], rows: [], error: 'Column count does not match VALUES count.' };
    }
    const row: Record<string, string | number> = {};
    cols.forEach((c, idx) => { row[c] = vals[idx]; });
    table.rows.push(row);
    return { ok: true, columns: table.columns, rows: [row], message: `Inserted 1 row into ${tableName}.` };
  }

  // SELECT ... FROM table [WHERE ...] [GROUP BY ...] [ORDER BY ...] [LIMIT n]
  const selectMatch = sql.match(
    /^SELECT\s+(.+?)\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+([a-zA-Z0-9_,\s]+?))?(?:\s+ORDER\s+BY\s+([a-zA-Z0-9_]+(?:\s+(?:ASC|DESC))?))?(?:\s+LIMIT\s+(\d+))?$/i
  );
  if (!selectMatch) {
    return {
      ok: false,
      columns: [],
      rows: [],
      error: 'Unsupported syntax. Try: SELECT * FROM missions WHERE year >= 2010 ORDER BY year DESC LIMIT 5',
    };
  }

  const [, selectColsRaw, tableRaw, whereRaw, groupRaw, orderRaw, limitRaw] = selectMatch;
  const table = db[tableRaw.toLowerCase()];
  if (!table) return { ok: false, columns: [], rows: [], error: `Unknown table: ${tableRaw}` };

  let rows = [...table.rows];

  if (whereRaw) {
    const condMatch = whereRaw.trim().match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(.+)$/i);
    if (!condMatch) {
      return { ok: false, columns: [], rows: [], error: `Unsupported WHERE clause: ${whereRaw}` };
    }
    const [, col, opRaw, valRaw] = condMatch;
    const op = opRaw.toUpperCase();
    const rhs = parseSqlValue(valRaw);
    rows = rows.filter((r) => {
      const lhs = r[col];
      if (lhs === undefined) return false;
      if (op === '=') return String(lhs).toLowerCase() === String(rhs).toLowerCase();
      if (op === '!=' || op === '<>') return String(lhs).toLowerCase() !== String(rhs).toLowerCase();
      if (op === 'LIKE') {
        const pattern = String(rhs).replace(/%/g, '').toLowerCase();
        return String(lhs).toLowerCase().includes(pattern);
      }
      const ln = Number(lhs);
      const rn = Number(rhs);
      if (op === '>') return ln > rn;
      if (op === '<') return ln < rn;
      if (op === '>=') return ln >= rn;
      if (op === '<=') return ln <= rn;
      return false;
    });
  }

  const selectItems = selectColsRaw.split(',').map((s) => s.trim()).filter(Boolean);
  const hasAgg = selectItems.some((it) => /^(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(it));

  if (groupRaw || hasAgg) {
    const groupCol = groupRaw ? groupRaw.trim() : '__all__';
    const groups = new Map<string, Array<Record<string, string | number>>>();
    for (const r of rows) {
      const key = groupCol === '__all__' ? '__all__' : String(r[groupCol] ?? '');
      const list = groups.get(key) ?? [];
      list.push(r);
      groups.set(key, list);
    }

    const outRows: Array<Record<string, string | number>> = [];
    const outCols: string[] = [];
    for (const it of selectItems) {
      outCols.push(it);
    }

    for (const [gKey, gRows] of groups.entries()) {
      const outRow: Record<string, string | number> = {};
      for (const item of selectItems) {
        const aggMatch = item.match(/^(COUNT|SUM|AVG|MIN|MAX)\s*\(\s*(\*|[a-zA-Z_][a-zA-Z0-9_]*)\s*\)(?:\s+AS\s+([a-zA-Z0-9_]+))?$/i);
        if (aggMatch) {
          const fn = aggMatch[1].toUpperCase();
          const field = aggMatch[2];
          if (fn === 'COUNT') outRow[item] = gRows.length;
          else {
            const nums = gRows.map((x) => Number(x[field])).filter((n) => Number.isFinite(n));
            if (fn === 'SUM') outRow[item] = nums.reduce((a, b) => a + b, 0);
            else if (fn === 'AVG') outRow[item] = nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100 : 0;
            else if (fn === 'MIN') outRow[item] = nums.length ? Math.min(...nums) : 0;
            else if (fn === 'MAX') outRow[item] = nums.length ? Math.max(...nums) : 0;
          }
        } else if (groupCol !== '__all__' && item === groupCol) {
          outRow[item] = gKey;
        } else {
          outRow[item] = gRows[0]?.[item] ?? '';
        }
      }
      outRows.push(outRow);
    }
    rows = outRows;
    if (limitRaw) rows = rows.slice(0, Number(limitRaw));
    return { ok: true, columns: outCols, rows };
  }

  if (orderRaw) {
    const [orderCol, dirRaw] = orderRaw.trim().split(/\s+/);
    const desc = (dirRaw ?? 'ASC').toUpperCase() === 'DESC';
    rows.sort((a, b) => {
      const av = a[orderCol];
      const bv = b[orderCol];
      if (typeof av === 'number' && typeof bv === 'number') return desc ? bv - av : av - bv;
      return desc
        ? String(bv ?? '').localeCompare(String(av ?? ''))
        : String(av ?? '').localeCompare(String(bv ?? ''));
    });
  }

  if (limitRaw) {
    rows = rows.slice(0, Number(limitRaw));
  }

  const columns =
    selectItems.length === 1 && selectItems[0] === '*'
      ? table.columns
      : selectItems.map((s) => s.replace(/\s+AS\s+.+$/i, '').trim());

  const projected =
    selectItems.length === 1 && selectItems[0] === '*'
      ? rows
      : rows.map((r) => {
          const obj: Record<string, string | number> = {};
          columns.forEach((c) => {
            obj[c] = r[c] ?? '';
          });
          return obj;
        });

  return { ok: true, columns, rows: projected };
}
