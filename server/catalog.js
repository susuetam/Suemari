'use strict';
/** Catálogo único (servidor valida com ele e o navegador o recebe em /api/bootstrap). */

const EXPENSE_CATEGORIES = [
  { key: 'alimentacao', label: 'Alimentação', emoji: '🍽️' },
  { key: 'mercado', label: 'Mercado', emoji: '🛒' },
  { key: 'delivery', label: 'Delivery / iFood', emoji: '🛵' },
  { key: 'casa', label: 'Casa', emoji: '🏠' },
  { key: 'contas', label: 'Contas (luz, água, internet)', emoji: '💡' },
  { key: 'transporte', label: 'Transporte', emoji: '🚗' },
  { key: 'saude', label: 'Saúde', emoji: '💊' },
  { key: 'lazer', label: 'Lazer', emoji: '🎉' },
  { key: 'assinaturas', label: 'Assinaturas', emoji: '📺' },
  { key: 'roupas', label: 'Roupas', emoji: '👗' },
  { key: 'beleza', label: 'Beleza e cuidados', emoji: '💅' },
  { key: 'educacao', label: 'Educação', emoji: '📚' },
  { key: 'pets', label: 'Pets', emoji: '🐾' },
  { key: 'presentes', label: 'Presentes', emoji: '🎁' },
  { key: 'viagem', label: 'Viagem', emoji: '✈️' },
  { key: 'emprestimo', label: 'Empréstimo', emoji: '🏦' },
  { key: 'outros', label: 'Outros', emoji: '📦' },
];

const INCOME_CATEGORIES = [
  { key: 'salario', label: 'Salário', emoji: '💼' },
  { key: 'freela', label: 'Freela / extra', emoji: '💻' },
  { key: 'beneficio', label: 'Vale / benefício', emoji: '🎟️' },
  { key: 'pensao', label: 'Pensão / aposentadoria', emoji: '🏛️' },
  { key: 'aluguel', label: 'Aluguel recebido', emoji: '🔑' },
  { key: 'investimentos', label: 'Investimentos', emoji: '📈' },
  { key: 'reembolso', label: 'Reembolso', emoji: '↩️' },
  { key: 'presente', label: 'Presente', emoji: '🎁' },
  { key: 'emprestimo', label: 'Empréstimo recebido', emoji: '🏦' },
  { key: 'outras', label: 'Outras receitas', emoji: '💰' },
];

const PAYMENT_METHODS = [
  { key: 'pix', label: 'Pix', emoji: '⚡' },
  { key: 'pix_auto', label: 'Pix automático', emoji: '🔄', auto: true },
  { key: 'debito', label: 'Débito', emoji: '💳' },
  { key: 'debito_auto', label: 'Débito automático', emoji: '🔄', auto: true },
  { key: 'credito', label: 'Cartão de crédito', emoji: '💳' },
  { key: 'dinheiro', label: 'Dinheiro', emoji: '💵' },
  { key: 'boleto', label: 'Boleto', emoji: '🧾' },
  { key: 'transferencia', label: 'Transferência / TED', emoji: '🏦' },
  { key: 'vale', label: 'Vale-refeição / alimentação', emoji: '🎟️' },
];

// Bancos com arte própria no cartão (cada espaço cadastra os cartões que tem; os demais usam uma cor).
const BANKS = [
  { key: 'itau', label: 'Itaú', color: '#ec7000' },
  { key: 'picpay', label: 'PicPay', color: '#11c76f' },
  { key: 'bb', label: 'Banco do Brasil', color: '#f8d117' },
  { key: 'nubank', label: 'Nubank', color: '#820ad1' },
  { key: 'inter', label: 'Inter', color: '#ff7a00' },
  { key: 'c6', label: 'C6 Bank', color: '#242424' },
  { key: 'santander', label: 'Santander', color: '#ec0000' },
  { key: 'bradesco', label: 'Bradesco', color: '#cc092f' },
  { key: 'caixa', label: 'Caixa', color: '#005ca9' },
  { key: 'mercadopago', label: 'Mercado Pago', color: '#00b1ea' },
  { key: 'xp', label: 'XP', color: '#111111' },
  { key: 'outro', label: 'Outro', color: '#5b6472' },
];

/** Lista de cartões do espaço, no formato que o app usa (key, label, emoji). */
const cardsOf = (db) => Object.entries(db.cards || {}).map(([key, c]) => ({ key, label: c.label || key, emoji: '💳', bank: c.bank || null, color: c.color || BANKS.find((b) => b.key === c.bank)?.color || null }));

module.exports = { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS, BANKS, cardsOf };
