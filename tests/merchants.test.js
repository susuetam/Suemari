const test = require('node:test');
const assert = require('node:assert/strict');
const { canonicalMerchant } = require('../server/merchants');

test('estabelecimentos: marcas conhecidas na grafia oficial e nomes com iniciais maiúsculas', () => {
  const cases = {
    assai: 'Assaí', 'Mc donald': "McDonald's", '99 food': '99Food', 'Burger King®': 'Burger King', netflx: 'Netflix', IFOOD: 'iFood',
    'banco do brasil': 'Banco do Brasil', 'bar do russo': 'Bar do Russo', 'Mercadinho do prédio': 'Easy Market', 'city farma': 'City Farma',
    'PADARIA DO ZÉ': 'Padaria do Zé', 'farmacia popular': 'Farmácia Popular', 'assai da barra': 'Assaí da Barra', BB: 'BB', '': '',
  };
  for (const [input, out] of Object.entries(cases)) assert.equal(canonicalMerchant(input), out, input);
});

test('estabelecimentos: Drogaria Kero da Taquara vira A City Farma, também no nome do lançamento', () => {
  const { renamedName } = require('../server/merchants');
  for (const input of ['Drogaria Kero da Taquara', 'DROGARIA KERO DA TAQUARA LTDA', 'drogaria kero taquara', 'Farmácia e Drogaria Kero da Taquara EIRELI']) {
    assert.equal(canonicalMerchant(input), 'A City Farma', input);
    assert.equal(renamedName(input), 'A City Farma', input);
  }
  assert.equal(canonicalMerchant('A City Farma'), 'A City Farma');
});

test('estabelecimentos: Jaé com a grafia oficial', () => {
  for (const input of ['jae', 'JAÉ', 'Jaé']) assert.equal(canonicalMerchant(input), 'Jaé', input);
  assert.equal(canonicalMerchant('recarga jae'), 'Recarga Jaé');
});
