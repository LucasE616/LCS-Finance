// Dados de EXEMPLO, fictícios, só para ver o protótipo funcionando.
// Seguem a estrutura e as categorias da planilha de controle, mas nenhum valor,
// descrição ou nome de pessoa vem dela. Os 12 meses terminam no mês atual.
import { addMonths, currentMonth, daysInMonth, todayISO } from "./format.js";

export const CATEGORIES = [
  { id: "alimentacao", name: "Alimentação & Lazer", kind: "out" },
  { id: "moradia", name: "Moradia & Contas Fixas", kind: "out" },
  { id: "saude", name: "Saúde & Bem-estar", kind: "out" },
  { id: "transporte", name: "Transporte", kind: "out" },
  { id: "casa", name: "Casa & Manutenção", kind: "out" },
  { id: "compras", name: "Compras & Pessoal", kind: "out" },
  { id: "estudos", name: "Estudos", kind: "out" },
  { id: "cartao", name: "Cartão de Crédito", kind: "out" },
  { id: "emprestado", name: "Emprestado", kind: "out" },
  { id: "salario", name: "Salário", kind: "in" },
  { id: "divida", name: "Recebimento de Dívida", kind: "in" },
  { id: "servico", name: "Serviço/Venda", kind: "in" },
  { id: "familia", name: "Família & Social", kind: "both" },
  { id: "outros", name: "Outros", kind: "both" },
];

// Gerador pseudoaleatório com semente fixa: o exemplo é sempre o mesmo
function rng(seedValue) {
  let a = seedValue >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seed() {
  const rand = rng(20260109);
  const between = (min, max) => Math.round((min + rand() * (max - min)) * 100);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const chance = (p) => rand() < p;
  let n = 0;
  const id = (prefix) => `${prefix}-${(++n).toString(36)}`;

  const today = todayISO();
  const thisMonth = currentMonth();
  const first = addMonths(thisMonth, -11);
  const months = Array.from({ length: 12 }, (_, i) => addMonths(first, i));
  const day = (key, d) => `${key}-${String(Math.min(d, daysInMonth(key))).padStart(2, "0")}`;

  const transactions = [];
  const add = (date, type, amount, categoryId, description, note = "") => {
    if (date > today) return;
    transactions.push({ id: id("t"), date, type, amount, categoryId, description, note });
  };

  // --- Fixos-Previstos: contas do mês, vencendo no dia 26 ---------------
  const bills = [
    { id: "academia", name: "Academia" },
    { id: "internet", name: "Internet" },
    { id: "energia", name: "Energia" },
    { id: "agua", name: "Água" },
    { id: "celular", name: "Celular" },
    { id: "cabelo", name: "Cabelo" },
    { id: "streaming", name: "Streaming" },
  ];
  const billValues = {};
  const billNotes = {};
  // O mês atual ainda é previsão enquanto não chega o dia 26
  const forecastFrom = Number(today.slice(8, 10)) < 26 ? thisMonth : addMonths(thisMonth, 1);
  const lastMonths = [...months, addMonths(thisMonth, 1), addMonths(thisMonth, 2), addMonths(thisMonth, 3)];
  let celular = 4490;
  lastMonths.forEach((key, i) => {
    const future = key >= forecastFrom;
    if (i === 5) {
      celular = 4990;
      billNotes[key] = "Plano do celular reajustado";
    }
    const row = {
      academia: { amount: 8990 },
      internet: { amount: 9990 },
      energia: { amount: between(118, 168) },
      agua: { amount: between(72, 118) },
      celular: { amount: celular },
      streaming: { amount: 2190 },
    };
    if (!future && chance(0.8)) row.cabelo = { amount: 3500 };
    if (future) {
      Object.values(row).forEach((v) => (v.forecast = true));
      row.energia.amount = 15000;
      row.agua.amount = 10000;
    }
    billValues[key] = row;
  });
  billNotes[months[8]] = "Academia grátis no mês de aniversário";
  billValues[months[8]].academia = { amount: 0 };

  // --- Cartões: fatura por mês ------------------------------------------
  const cards = [
    { id: "inter", name: "Banco Inter" },
    { id: "nubank", name: "Nubank" },
    { id: "mp", name: "Mercado Pago" },
  ];
  const invoices = {};
  const invoiceNotes = {};
  months.forEach((key, i) => {
    invoices[key] = {
      inter: between(380, 920),
      nubank: chance(0.6) ? between(45, 320) : 0,
      mp: chance(0.5) ? between(60, 240) : 0,
    };
    if (i === 6) {
      invoices[key].inter += 85000;
      invoiceNotes[key] = "Inter mais alta por conta de uma viagem (3x)";
    }
    if (i === 7 || i === 8) invoices[key].inter += 85000;
    Object.keys(invoices[key]).forEach((k) => invoices[key][k] || delete invoices[key][k]);
  });

  // --- Entradas e Saídas ---------------------------------------------------
  const food = [
    ["Mercado", 80, 260],
    ["Padaria", 8, 25],
    ["Lanche", 12, 40],
    ["Restaurante", 40, 95],
    ["Delivery", 35, 80],
    ["Açaí", 15, 28],
    ["Cinema", 30, 60],
  ];
  const transport = [
    ["Combustível", 80, 160],
    ["Estacionamento", 8, 20],
    ["Corrida de aplicativo", 15, 38],
  ];
  const rare = [
    ["saude", "Farmácia", 15, 85],
    ["casa", "Produtos de limpeza", 20, 60],
    ["casa", "Reparo no chuveiro", 25, 90],
    ["compras", "Roupas", 80, 220],
    ["compras", "Fone de ouvido", 90, 180],
    ["estudos", "Livro técnico", 60, 140],
    ["estudos", "Curso online", 30, 90],
    ["outros", "Presente de aniversário", 40, 120],
  ];

  months.forEach((key, i) => {
    add(day(key, 5), "in", between(3350, 3550), "salario", `Salário ${key.slice(5)}/${key.slice(2, 4)}`);
    if (chance(0.35)) add(day(key, pick([12, 18, 24])), "in", between(80, 260), "servico", pick(["Manutenção de computador", "Formatação de notebook", "Venda de usado"]));
    if (chance(0.25)) add(day(key, 14), "in", between(20, 80), "familia", "Ajuda na conta de casa");

    // Contas fixas pagas no dia 26, com o valor da aba Fixos
    const row = billValues[key];
    const fixedCat = { academia: "saude", cabelo: "saude", internet: "moradia", energia: "moradia", agua: "moradia", celular: "moradia", streaming: "moradia" };
    bills.forEach((b) => {
      const v = row[b.id];
      if (v && v.amount > 0) add(day(key, 26), "out", v.amount, fixedCat[b.id], `${b.name} ${key.slice(5)}/${key.slice(2, 4)}`);
    });

    // Fatura do mês anterior paga no dia 10
    if (i > 0) {
      const prev = months[i - 1];
      cards.forEach((c) => {
        const v = invoices[prev][c.id];
        if (v) add(day(key, 10), "out", v, "cartao", `Fatura ${c.name}`);
      });
    }

    const meals = 9 + Math.floor(rand() * 7);
    for (let k = 0; k < meals; k++) {
      const [desc, min, max] = pick(food);
      add(day(key, 1 + Math.floor(rand() * 28)), "out", between(min, max), "alimentacao", desc);
    }
    const rides = 2 + Math.floor(rand() * 3);
    for (let k = 0; k < rides; k++) {
      const [desc, min, max] = pick(transport);
      add(day(key, 1 + Math.floor(rand() * 28)), "out", between(min, max), "transporte", desc);
    }
    const extras = 1 + Math.floor(rand() * 3);
    for (let k = 0; k < extras; k++) {
      const [cat, desc, min, max] = pick(rare);
      add(day(key, 1 + Math.floor(rand() * 28)), "out", between(min, max), cat, desc);
    }
  });

  // --- Devedores (pessoas fictícias) -------------------------------------
  const people = [
    { id: "ana", name: "Ana" },
    { id: "carlos", name: "Carlos" },
    { id: "marina", name: "Marina" },
    { id: "pedro", name: "Pedro" },
  ];
  const debts = [];
  const debt = (monthIdx, d, personId, amount, description, payments = [], note = "") => {
    const date = day(months[monthIdx], d);
    if (date > today) return;
    const item = {
      id: id("d"),
      date,
      personId,
      amount: amount * 100,
      description,
      note,
      payments: payments
        .map(([mi, pd, value]) => ({ id: id("p"), date: day(months[mi], pd), amount: value * 100 }))
        .filter((p) => p.date <= today),
    };
    debts.push(item);
    add(date, "out", item.amount, "emprestado", `Emprestei para ${people.find((p) => p.id === personId).name}`);
    item.payments.forEach((p) =>
      add(p.date, "in", p.amount, "divida", `${people.find((x) => x.id === personId).name} pagou: ${description.toLowerCase()}`)
    );
  };
  debt(0, 8, "ana", 600, "Dinheiro emprestado", [[1, 20, 150], [3, 22, 150], [5, 21, 100]], "Vem pagando em parcelas");
  debt(2, 15, "carlos", 150, "Compra no cartão", [[3, 2, 150]]);
  debt(4, 9, "pedro", 80, "Conta dividida", [[4, 30, 80]]);
  debt(6, 17, "marina", 420, "Internet dividida", [], "Conferir os meses que usou");
  debt(8, 4, "pedro", 300, "Dinheiro emprestado", [[9, 4, 300]]);
  debt(9, 24, "ana", 160, "Compra de torneiras", [], "Pode diminuir se a troca der certo");
  debt(10, 2, "carlos", 100, "Dinheiro emprestado", [[10, 6, 100]]);
  debt(11, 1, "marina", 75, "Conta de celular");

  // --- Dinheiro Guardado: foto dos saldos no 1º dia de cada mês ---------
  const accounts = [
    { id: "mp", name: "Mercado Pago" },
    { id: "xp", name: "XP Investimentos" },
    { id: "inter", name: "Banco Inter" },
    { id: "nubank", name: "Nubank" },
    { id: "dinheiro", name: "Dinheiro" },
  ];
  const snapshots = [];
  let invest = 180000;
  months.forEach((key, i) => {
    invest += between(40, 160);
    const values = {
      mp: between(300, 2600),
      xp: invest,
      inter: between(10, 400),
      nubank: between(5, 260),
      dinheiro: between(10, 700),
    };
    const note = i === 7 ? "Mais baixo por conta de empréstimos" : i === 9 ? "Mais alto por conta de um serviço extra" : "";
    if (i === 7) values.mp = 12000;
    if (i === 9) values.mp += 120000;
    snapshots.push({ id: id("s"), date: day(key, 1), values, note });
  });

  transactions.sort((a, b) => b.date.localeCompare(a.date));

  return {
    version: 1,
    example: true,
    categories: CATEGORIES.map((c) => ({ ...c })),
    transactions,
    bills,
    billValues,
    billNotes,
    billDay: 26,
    cards,
    invoices,
    invoiceNotes,
    accounts,
    snapshots,
    people,
    debts,
  };
}
