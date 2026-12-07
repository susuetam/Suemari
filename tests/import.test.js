'use strict';
// Importar fatura/extrato: OFX, CSV de banco/cartão, valores e parcelas.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'importparse.js')).href);

test('valores e datas no formato brasileiro', async () => {
  const p = await load();
  assert.equal(p.parseAmount('1.234,56'), 123456);
  assert.equal(p.parseAmount('-45,90'), -4590);
  assert.equal(p.parseAmount('R$ 12,00'), 1200);
  assert.equal(p.parseAmount('-1234.5'), -123450);
  assert.equal(p.parseAmount('(10,00)'), -1000);
  assert.equal(p.parseDate('28/11/2026'), '2026-11-28');
  assert.equal(p.parseDate('05/01/26'), '2026-01-05');
  assert.equal(p.parseDate('05/01', 2026), '2026-01-05');
  assert.equal(p.parseDate('20261128120000[-3:BRT]'), '2026-11-28');
});

test('CSV de cartão (Nubank) e de extrato com ;', async () => {
  const p = await load();
  const nu = 'date,title,amount\n2026-11-02,Ifood *Restaurante,45.90\n2026-11-03,Pagamento recebido,-500.00\n2026-11-05,Loja X 02/10,120.00\n';
  const r = p.parseStatement(nu).rows;
  assert.equal(r.length, 3);
  assert.deepEqual(r[0], { date: '2026-11-02', name: 'Ifood *Restaurante', amountCents: 4590, sign: 1 });
  assert.ok(p.isNoise(r[1].name));
  assert.deepEqual(p.installmentOf(r[2].name), { clean: 'Loja X', inst: 2, of: 10 });
  const ext = 'Data;Descrição;Valor\n01/11/2026;PIX ENVIADO Fulano;-80,00\n02/11/2026;"SALARIO; EMPRESA";3.500,00\n';
  const e = p.parseStatement(ext).rows;
  assert.deepEqual(e.map((x) => [x.name, x.amountCents, x.sign]), [['PIX ENVIADO Fulano', 8000, -1], ['SALARIO; EMPRESA', 350000, 1]]);
});

test('OFX', async () => {
  const p = await load();
  const ofx = `OFXHEADER:100\n<OFX><BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261110000000[-3:BRT]<TRNAMT>-59.90<MEMO>NETFLIX.COM</STMTTRN><STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261105<TRNAMT>1500.00<NAME>TED RECEBIDA</STMTTRN></BANKTRANLIST></OFX>`;
  const r = p.parseStatement(ofx);
  assert.equal(r.format, 'OFX');
  assert.deepEqual(r.rows, [{ date: '2026-11-10', name: 'NETFLIX.COM', amountCents: 5990, sign: -1 }, { date: '2026-11-05', name: 'TED RECEBIDA', amountCents: 150000, sign: 1 }]);
});

test('IA: resultado é limpo antes de chegar na tela', () => {
  const { cleanReceipt, cleanItems } = require('../server/ai');
  const r = cleanReceipt({ kind: 'expense', name: '<img src=x>Mercado', merchant: 'assai atacadista', amount: '1.234,56', date: '2026-11-27', time: '25:99', category: 'hackeado', paymentMethod: 'pix_auto', installments: 999 });
  assert.equal(r.amountCents, 123456);
  assert.ok(!r.name.includes('<'));
  assert.equal(r.time, null);
  assert.equal(r.category, 'outros');
  assert.equal(r.paymentMethod, null, 'não aceita métodos automáticos nem inventados');
  assert.equal(r.installments, 1);
  const items = cleanItems({ items: [{ date: '2026-11-02', name: 'iFood', amount: 45.9, category: 'delivery' }, { date: 'ontem', name: 'x', amount: 1 }, { date: '2026-11-03', name: 'y', amount: -5 }] });
  assert.equal(items.length, 1);
  assert.equal(items[0].amountCents, 4590);
});

test('data sem ano nunca fica no futuro (ex.: 28/12 lido em janeiro)', async () => {
  const { pastDate } = await import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'fmt.js')).href);
  assert.equal(pastDate('2027-12-28', '2027-01-05'), '2026-12-28');
  assert.equal(pastDate('2027-01-04', '2027-01-05'), '2027-01-04');
  assert.equal(pastDate('2027-01-05', '2027-01-05'), '2027-01-05');
  assert.equal(pastDate('2028-02-29', '2028-01-10'), '2027-02-28');
});

test('data e hora no fuso de São Paulo', async () => {
  const { localDate, localTime } = await import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'fmt.js')).href);
  assert.equal(localDate('2026-12-07T02:30:00Z'), '2026-12-06');
  assert.equal(localTime('2026-12-07T02:30:00Z'), '23:30');
  assert.equal(localTime('2026-12-07T03:05:00Z'), '00:05');
});

test('PUT de cartão: limite omitido não altera o limite', () => {
  const { cardSettings } = require('../server/validate');
  assert.equal('limitCents' in cardSettings({ closingDay: 5, dueDay: 12 }), false);
  assert.equal(cardSettings({ closingDay: 5, dueDay: 12, limit: null }).limitCents, null);
  assert.equal(cardSettings({ closingDay: 5, dueDay: 12, limit: '1500' }).limitCents, 150000);
});
