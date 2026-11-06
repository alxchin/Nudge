// A tiny, safe formula parser for plots: turns "x^2 - 4x + 3" into a function
// of x. It only knows numbers, x, + - * / ^, parentheses and a fixed set of
// math functions, so nothing the model sends can run as code.

const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp,
  ln: Math.log, log: Math.log10, floor: Math.floor, ceil: Math.ceil,
};
const CONSTS = { pi: Math.PI, e: Math.E };

function tokenize(src) {
  const s = src
    .replace(/\*\*/g, "^")
    .replace(/[−–]/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/π/g, "pi")
    .replace(/^\s*y\s*=/i, "")
    .toLowerCase();
  const tokens = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (num) { tokens.push({ t: "num", v: parseFloat(num[0]) }); i += num[0].length; continue; }
    const id = /^[a-z]+/.exec(s.slice(i));
    if (id) { tokens.push({ t: "id", v: id[0] }); i += id[0].length; continue; }
    if ("+-*/^()".includes(c)) { tokens.push({ t: c }); i++; continue; }
    throw new Error(`Unexpected "${c}"`);
  }
  return tokens;
}

export function compile(src) {
  const tokens = tokenize(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const take = (t) => {
    if (peek()?.t !== t) throw new Error(`Expected ${t}`);
    return tokens[pos++];
  };

  function expr() {
    let left = term();
    while (peek()?.t === "+" || peek()?.t === "-") {
      const op = tokens[pos++].t;
      const a = left, b = term();
      left = op === "+" ? (x) => a(x) + b(x) : (x) => a(x) - b(x);
    }
    return left;
  }

  function term() {
    let left = unary();
    for (;;) {
      const next = peek();
      if (next?.t === "*" || next?.t === "/") {
        pos++;
        const a = left, b = unary();
        left = next.t === "*" ? (x) => a(x) * b(x) : (x) => a(x) / b(x);
      } else if (next && (next.t === "num" || next.t === "id" || next.t === "(")) {
        // Implicit multiplication: 4x, 2(x+1), x sin(x)
        const a = left, b = power();
        left = (x) => a(x) * b(x);
      } else {
        return left;
      }
    }
  }

  function unary() {
    if (peek()?.t === "-") { pos++; const a = unary(); return (x) => -a(x); }
    if (peek()?.t === "+") { pos++; return unary(); }
    return power();
  }

  function power() {
    const base = primary();
    if (peek()?.t === "^") {
      pos++;
      const exp = unary();
      return (x) => Math.pow(base(x), exp(x));
    }
    return base;
  }

  function primary() {
    const tok = peek();
    if (!tok) throw new Error("Unexpected end");
    if (tok.t === "num") { pos++; return () => tok.v; }
    if (tok.t === "(") { pos++; const inner = expr(); take(")"); return inner; }
    if (tok.t === "id") {
      pos++;
      if (tok.v === "x") return (x) => x;
      if (Object.hasOwn(CONSTS, tok.v)) return () => CONSTS[tok.v];
      if (Object.hasOwn(FUNCS, tok.v)) {
        const fn = FUNCS[tok.v];
        if (peek()?.t === "(") { pos++; const arg = expr(); take(")"); return (x) => fn(arg(x)); }
        const arg = power(); // "sin x"
        return (x) => fn(arg(x));
      }
      throw new Error(`Unknown name "${tok.v}"`);
    }
    throw new Error("Unexpected token");
  }

  const fn = expr();
  if (pos !== tokens.length) throw new Error("Unexpected input");
  return fn;
}
