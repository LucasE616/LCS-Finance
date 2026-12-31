// Estado inicial: tudo zerado. Ficam só as categorias e as colunas que a planilha de controle usa
// (contas fixas, cartões e contas do dinheiro guardado), sem nenhum valor, lançamento ou pessoa.
// Tudo pode ser renomeado, removido ou acrescentado nas telas.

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

export function seed() {
  return {
    version: 1,
    categories: CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
    bills: [
      { id: "academia", name: "Academia" },
      { id: "internet", name: "Internet" },
      { id: "energia", name: "Energia" },
      { id: "agua", name: "Água" },
      { id: "dentista", name: "Dentista" },
      { id: "celular", name: "Celular" },
      { id: "cabelo", name: "Cabelo" },
    ],
    billValues: {},
    billNotes: {},
    billDay: 26,
    cards: [
      { id: "inter", name: "Banco Inter" },
      { id: "nubank", name: "Nubank" },
      { id: "mp", name: "Mercado Pago" },
    ],
    invoices: {},
    invoiceNotes: {},
    accounts: [
      { id: "mp", name: "Mercado Pago" },
      { id: "xp", name: "XP" },
      { id: "xpi", name: "XP Investimentos" },
      { id: "inter", name: "Banco Inter" },
      { id: "nubank", name: "Nubank" },
      { id: "dinheiro", name: "Dinheiro" },
    ],
    snapshots: [],
    people: [],
    debts: [],
    goals: [],
  };
}
