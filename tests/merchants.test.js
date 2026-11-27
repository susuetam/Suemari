const test = require('node:test');
const assert = require('node:assert/strict');
const { canonicalMerchant } = require('../server/merchants');

test('estabelecimentos: marcas conhecidas na grafia oficial e nomes com iniciais maiúsculas', () => {
  const cases = {
    assai: 'Assaí', 'Mc donald': "McDonald's", '99 food': '99Food', 'Burger King®': 'Burger King', netflx: 'Netflix', IFOOD: 'iFood',
    'banco do brasil': 'Banco do Brasil', 'bar do russo': 'Bar do Russo', 'Mercadinho do prédio': 'Mercadinho do Prédio', 'city farma': 'City Farma',
    'PADARIA DO ZÉ': 'Padaria do Zé', 'farmacia popular': 'Farmácia Popular', 'assai da barra': 'Assaí da Barra', BB: 'BB', '': '',
  };
  for (const [input, out] of Object.entries(cases)) assert.equal(canonicalMerchant(input), out, input);
});
