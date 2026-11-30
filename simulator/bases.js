const byId = id => document.getElementById(id);
const decimal = byId("decimal");
const base = byId("base");
const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
let method = "powers";
let alphabetStart = 0n;

function symbol(value) {
  return alphabet[Number(value)] ?? `[${value}]`;
}

function color(value, radix) {
  const position = Number(value) / Number(radix - 1n);
  const hue = 216 + (28 - 216) * position;
  return `hsl(${hue} 80% 75%)`;
}

function chip(value, radix, className = "digit", label = symbol(value)) {
  return `<span class="${className}" style="--color:${color(value, radix)}">${label}</span>`;
}

function convert(magnitude, radix) {
  let dividend = magnitude;
  let weight = 1n;
  const rows = [];
  do {
    const digit = dividend % radix;
    const quotient = dividend / radix;
    rows.push({ dividend, quotient, digit, weight });
    dividend = quotient;
    weight *= radix;
  } while (dividend > 0n);
  console.assert(rows.reduce((sum, row) => sum + row.digit * row.weight, 0n) === magnitude);
  return rows;
}

function renderAlphabet(radix) {
  const pageSize = radix <= 36n ? radix : 16n;
  const end = alphabetStart + pageSize < radix ? alphabetStart + pageSize : radix;
  const symbols = [];
  for (let value = alphabetStart; value < end; value++) {
    symbols.push(`<span class="symbol" style="--color:${color(value, radix)}"><b>${symbol(value)}</b><small>${value}</small></span>`);
  }
  byId("symbols").innerHTML = symbols.join("");
  byId("alphabet-base").textContent = `Основание ${radix}`;
  byId("paging").hidden = radix <= pageSize;
  byId("range").textContent = `${alphabetStart}–${end - 1n} из ${radix}`;
  byId("prev").disabled = alphabetStart === 0n;
  byId("next").disabled = end === radix;
}

function renderSteps(number, radix, rows, ordered, notation) {
  const negative = number < 0n;
  const signHint = negative ? " Работаем с модулем числа и возвращаем знак минус перед результатом." : "";
  let lines;
  let formula;
  if (method === "powers") {
    byId("instruction").textContent = "Начните со старшей степени основания. Сколько раз она помещается в числе — такова цифра разряда. Продолжайте с остатком." + signHint;
    let rest = negative ? -number : number;
    const terms = [];
    lines = ordered.map(({ digit, weight }, index) => {
      const power = `${radix}<sup>${ordered.length - index - 1}</sup>`;
      const before = rest;
      rest -= digit * weight;
      terms.push(`<span>${chip(digit, radix, "digit", digit)} · ${power}</span>`);
      return `<li><span class="work">${before} − ${digit} × ${weight} = ${rest}</span> · цифра ${chip(digit, radix)}</li>`;
    });
    formula = `<span>${number} =</span>${negative ? "−(" : ""}${terms.join(" + ")}${negative ? ")" : ""}`;
  } else {
    byId("instruction").textContent = "Делите число на основание, пока частное не станет нулём. Прочитайте остатки снизу вверх." + signHint;
    lines = rows.map(({ dividend, quotient, digit }) =>
      `<li><span class="work">${dividend} ÷ ${radix} = ${quotient}</span> · остаток ${digit} → ${chip(digit, radix)}</li>`);
    formula = `<span>↑</span><span>${notation}<sub>${radix}</sub></span>`;
  }
  const summary = `<div class="formula">${formula}</div>`;
  const list = `<ol>${lines.join("")}</ol>`;
  byId("steps").innerHTML = method === "powers" ? summary + list : list + summary;
}

function render() {
  const text = decimal.value.trim();
  const baseText = base.value.trim();
  const validNumber = /^[+-]?\d{1,80}$/.test(text);
  const radix = /^\d{1,80}$/.test(baseText) ? BigInt(baseText) : 0n;
  const validBase = radix >= 2n;
  decimal.setAttribute("aria-invalid", String(!validNumber));
  base.setAttribute("aria-invalid", String(!validBase));
  for (const button of byId("presets").children) {
    button.setAttribute("aria-pressed", String(BigInt(button.textContent) === radix));
  }
  const error = !validNumber ? "Введите целое десятичное число длиной до 80 цифр."
    : !validBase ? "Введите целое основание от 2 длиной до 80 цифр." : "";
  byId("error").textContent = error;
  byId("details").hidden = Boolean(error);
  if (error) {
    byId("tiles").textContent = "";
    byId("equation").textContent = "Ожидаем корректные значения";
    return;
  }
  const number = BigInt(text);
  const negative = number < 0n;
  const rows = convert(negative ? -number : number, radix);
  const ordered = rows.slice().reverse();
  const sign = negative ? "−" : "";
  const notation = sign + ordered.map(row => symbol(row.digit)).join("");
  byId("tiles").classList.toggle("compact", notation.length > 8);
  byId("tiles").innerHTML = sign + ordered.map(row => chip(row.digit, radix, "tile")).join("");
  byId("equation").innerHTML = `${number}<sub>10</sub> = ${notation}<sub>${radix}</sub>`;
  renderAlphabet(radix);
  renderSteps(number, radix, rows, ordered, notation);
}

decimal.addEventListener("input", render);
base.addEventListener("input", () => {
  alphabetStart = 0n;
  render();
});
for (const button of byId("presets").children) {
  button.onclick = () => {
    base.value = button.textContent;
    alphabetStart = 0n;
    render();
  };
}
for (const choice of ["powers", "division"]) {
  byId(choice).onclick = () => {
    method = choice;
    for (const id of ["powers", "division"]) byId(id).setAttribute("aria-pressed", String(id === method));
    render();
  };
}
byId("prev").onclick = () => { alphabetStart -= 16n; renderAlphabet(BigInt(base.value)); };
byId("next").onclick = () => { alphabetStart += 16n; renderAlphabet(BigInt(base.value)); };
render();
