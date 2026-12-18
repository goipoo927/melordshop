// Pure recursive-descent mathematical expression evaluator & formatter (zero eval/Function)

export interface MathEvalResult {
  ok: boolean;
  value?: number;
  error?: string;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; name: string }
  | { type: 'op'; op: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  phi: (1 + Math.sqrt(5)) / 2,
};

const FUNCTIONS_1: Record<string, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  ln: Math.log,
  log: (x) => Math.log10(x),
  log2: Math.log2,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  deg: (r) => (r * 180) / Math.PI,
  rad: (d) => (d * Math.PI) / 180,
};

const FUNCTIONS_2: Record<string, (a: number, b: number) => number> = {
  pow: Math.pow,
  max: Math.max,
  min: Math.min,
  mod: (a, b) => a % b,
};

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.trim();

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) {
        numStr += s[i++];
      }
      if ((s[i] === 'e' || s[i] === 'E') && i + 1 < s.length && /[0-9+\-]/.test(s[i + 1])) {
        numStr += s[i++];
        if (s[i] === '+' || s[i] === '-') numStr += s[i++];
        while (i < s.length && s[i] >= '0' && s[i] <= '9') numStr += s[i++];
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error(`Invalid number: ${numStr}`);
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let name = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        name += s[i++];
      }
      tokens.push({ type: 'ident', name: name.toLowerCase() });
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if ('+-*/^%!'.includes(ch)) {
      tokens.push({ type: 'op', op: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected symbol "${ch}"`);
  }

  // Insert implicit multiplication tokens where intuitive: 2x, 2(x+1), (a)(b), x sin(x)
  const expanded: Token[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const cur = tokens[k];
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsValue = prev.type === 'num' || prev.type === 'rparen' || prev.type === 'ident';
      const curStartsFactor = cur.type === 'lparen' || cur.type === 'ident' || cur.type === 'num';
      const isFuncCall = prev.type === 'ident' && cur.type === 'lparen' && (prev.name in FUNCTIONS_1 || prev.name in FUNCTIONS_2);
      if (prevEndsValue && curStartsFactor && !isFuncCall && !(prev.type === 'ident' && cur.type === 'num')) {
        expanded.push({ type: 'op', op: '*' });
      }
    }
    expanded.push(cur);
  }
  return expanded;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error('Factorial requires integer 0–170');
  }
  let res = 1;
  for (let k = 2; k <= n; k++) res *= k;
  return res;
}

export function evaluateMathExpression(
  expression: string,
  variables: Record<string, number> = {}
): MathEvalResult {
  const clean = expression.trim();
  if (!clean) return { ok: false, error: 'Empty expression' };

  try {
    const tokens = tokenize(clean);
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseExpression = (): number => parseAddSub();

    const parseAddSub = (): number => {
      let left = parseMulDiv();
      while (peek()?.type === 'op' && ((peek() as { op: string }).op === '+' || (peek() as { op: string }).op === '-')) {
        const op = (consume() as { op: string }).op;
        const right = parseMulDiv();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseMulDiv = (): number => {
      let left = parsePower();
      while (
        peek()?.type === 'op' &&
        ['*', '/', '%'].includes((peek() as { op: string }).op)
      ) {
        const op = (consume() as { op: string }).op;
        const right = parsePower();
        if (op === '*') left *= right;
        else if (op === '/') {
          if (right === 0) throw new Error('Division by zero');
          left /= right;
        } else {
          left %= right;
        }
      }
      return left;
    };

    const parsePower = (): number => {
      const base = parseUnary();
      if (peek()?.type === 'op' && (peek() as { op: string }).op === '^') {
        consume();
        const exp = parsePower(); // right-associative
        return Math.pow(base, exp);
      }
      return base;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'op' && ((peek() as { op: string }).op === '-' || (peek() as { op: string }).op === '+')) {
        const op = (consume() as { op: string }).op;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePostfix();
    };

    const parsePostfix = (): number => {
      let val = parsePrimary();
      while (peek()?.type === 'op' && (peek() as { op: string }).op === '!') {
        consume();
        val = factorial(val);
      }
      return val;
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');

      if (tok.type === 'num') {
        consume();
        return tok.value;
      }

      if (tok.type === 'lparen') {
        consume();
        const val = parseExpression();
        if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
        consume();
        return val;
      }

      if (tok.type === 'ident') {
        consume();
        const name = tok.name;
        if (peek()?.type === 'lparen') {
          consume();
          const args: number[] = [];
          if (peek()?.type !== 'rparen') {
            args.push(parseExpression());
            while (peek()?.type === 'comma') {
              consume();
              args.push(parseExpression());
            }
          }
          if (peek()?.type !== 'rparen') throw new Error(`Unclosed call to ${name}()`);
          consume();
          if (name in FUNCTIONS_1 && args.length === 1) {
            return FUNCTIONS_1[name](args[0]);
          }
          if (name in FUNCTIONS_2 && args.length === 2) {
            return FUNCTIONS_2[name](args[0], args[1]);
          }
          throw new Error(`Unknown function or argument count: ${name}`);
        }
        if (name in variables) return variables[name];
        if (name in CONSTANTS) return CONSTANTS[name];
        throw new Error(`Unknown symbol: ${name}`);
      }

      throw new Error('Invalid syntax near expression');
    };

    const value = parseExpression();
    if (pos < tokens.length) {
      throw new Error('Unexpected trailing input');
    }
    if (!Number.isFinite(value)) {
      return { ok: false, error: 'Result is undefined or infinite' };
    }
    return { ok: true, value };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Parse error' };
  }
}

export function formatMathNumber(val: number): string {
  if (Math.abs(val) < 1e-12) return '0';
  if (Math.abs(val) >= 1e10 || (Math.abs(val) > 0 && Math.abs(val) < 1e-6)) {
    return val.toExponential(6);
  }
  return Number(val.toPrecision(12)).toString();
}
