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

// Cartões de crédito do casal (aparecem quando o pagamento é no crédito).
const CARDS = [
  { key: 'itau', label: 'Itaú', emoji: '🟠' },
  { key: 'picpay', label: 'PicPay', emoji: '🟢' },
  { key: 'bb', label: 'Banco do Brasil', emoji: '🟡' },
];

module.exports = { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS, CARDS };
