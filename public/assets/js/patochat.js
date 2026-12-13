// Cérebro do chat do Patolino: monta o resumo dos dados para a IA e, se a IA
// não estiver disponível, responde sozinho com um motor local (sem internet).
import { state, category, method, userBy, partner } from './store.js';
import { money, monthLabel, addMonths, ymOf, norm, dateShort, parseMoney } from './fmt.js';
import { monthEntries, totals, sumBy, goalStatus, upcomingBills, monthBills, cardKeys, cardUsage, cardInvoices, scoreboard, isMonthly, monthlyActiveIn } from './domain.js';
import { forecast, splitBalance, subscriptionReview, canAfford, petState } from './fun.js';
import { api } from './api.js';
import { parseShopIntent } from './shop-intent.js';

const nameOf = (email) => userBy(email)?.name || (email === 'casal' ? 'Casal' : email);
const catLabel = (tx) => category(tx.kind, tx.category)?.label || tx.category;
const cardLabel = (k) => state.catalog?.CARDS?.find((c) => c.key === k)?.label || k;
const visible = (e) => !e.tx.masked;

function monthSummary(ym) {
  const all = monthEntries(state, ym).filter(visible);
  const t = totals(all);
  const exp = all.filter((e) => e.tx.kind === 'expense');
  return {
    mes: monthLabel(ym), receitas: money(t.income), gastos: money(t.expense), saldo: money(t.balance),
    guardado_pct: t.income ? Math.round(t.savingsRate * 100) : null,
    por_categoria: sumBy(exp, (e) => catLabel(e.tx)).slice(0, 10).map((x) => `${x.key}: ${money(x.cents)}`),
    por_pessoa: sumBy(exp, (e) => nameOf(e.tx.owner)).map((x) => `${x.key}: ${money(x.cents)}`),
  };
}

/** Resumo dos dados (só o que quem está logado já pode ver) para a IA responder. */
export function buildContext() {
  const ym = ymOf(state.today);
  const prev = addMonths(ym, -1);
  const exp = monthEntries(state, ym, 'expense').filter(visible);
  const fc = forecast(state, ym);
  const sb = scoreboard(state, ym);
  const split = splitBalance(state);
  const subs = subscriptionReview(state);
  const pet = petState(state);
  const recent = [...state.transactions].filter((t) => !t.masked).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 20);
  const ctx = {
    hoje: state.today,
    quem_pergunta: state.me?.name,
    parceira: partner()?.name,
    mes_atual: monthSummary(ym),
    previsao_fim_do_mes: { sobra_prevista: money(fc.projected), gasto_variavel_por_dia: money(fc.daily), pode_gastar_por_dia: money(fc.perDay), dias_restantes: fc.left },
    mes_passado: monthSummary(prev),
    mes_retrasado: monthSummary(addMonths(ym, -2)),
    proximo_mes: monthSummary(addMonths(ym, 1)),
    maiores_gastos_do_mes: [...exp].sort((a, b) => b.cents - a.cents).slice(0, 10).map((e) => ({ nome: e.tx.name, valor: money(e.cents), data: dateShort(e.date), categoria: catLabel(e.tx), de: nameOf(e.tx.owner), forma: method(e.tx.paymentMethod).label })),
    ultimos_lancamentos: recent.map((t) => ({ nome: t.name, tipo: t.kind === 'income' ? 'receita' : 'gasto', valor: money(t.amountCents), data: dateShort(t.date), categoria: catLabel(t), de: nameOf(t.owner), forma: method(t.paymentMethod).label, parcelas: t.installments > 1 ? t.installments : undefined, mensal: isMonthly(t) || undefined })),
    contas_do_mes: monthBills(state, ym).filter((b) => !b.tx.masked).slice(0, 25).map((b) => ({ nome: b.tx.name, valor: money(b.cents), vence: b.due ? dateShort(b.due) : null, situacao: b.paid ? 'paga' : b.late ? 'atrasada' : b.confirm ? 'débito automático (confirmar)' : 'a pagar' })),
    proximos_vencimentos_15_dias: upcomingBills(state, 15).filter((t) => !t.masked).map((t) => ({ nome: t.name, valor: money(t.amountCents), vence: dateShort(t.dueDate) })),
    cartoes: cardKeys(state).map((k) => {
      const u = cardUsage(state, k);
      const inv = cardInvoices(state, k, u.openYm, 2);
      return { cartao: cardLabel(k), dono: state.cards[k].owner ? nameOf(state.cards[k].owner) : null, fecha_dia: state.cards[k].closingDay, vence_dia: state.cards[k].dueDay, limite: u.limit ? money(u.limit) : 'não definido', usado: money(u.used), disponivel: u.available != null ? money(u.available) : null, faturas: inv.map((f) => ({ mes: monthLabel(f.ym), total: money(f.total), falta_pagar: money(f.remaining), vence: dateShort(f.due), situacao: f.status })) };
    }),
    assinaturas_e_fixos_mensais: state.transactions.filter((t) => t.kind === 'expense' && monthlyActiveIn(t, ym) && !t.masked).map((t) => `${t.name}: ${money(t.amountCents)}`),
    assinaturas_total: money(subs.total),
    receitas_fixas: state.transactions.filter((t) => t.kind === 'income' && (isMonthly(t) || t.type === 'fixo') && ymOf(t.date) <= ym).slice(0, 10).map((t) => `${t.name} (${nameOf(t.owner)}): ${money(t.amountCents)}${t.payDay ? `, todo dia ${t.payDay}` : ''}`),
    metas_do_mes: state.goals.filter((g) => g.month === ym).map((g) => { const s = goalStatus(state, g); return { meta: g.title || g.kind, tipo: g.kind, situacao: s.status, gasto: s.spent != null ? money(s.spent) : undefined, limite: s.limit ? money(s.limit) : undefined, guardado: s.saved != null ? money(s.saved) : undefined, alvo: s.target ? money(s.target) : undefined }; }),
    cofrinhos: (state.fun?.jars || []).map((j) => { const saved = (j.deposits || []).reduce((s, d) => s + d.amountCents, 0); return { sonho: j.name, guardado: money(saved), meta: money(j.targetCents), pct: j.targetCents ? Math.round((saved / j.targetCents) * 100) : 0 }; }),
    placar_do_mes: Object.entries(sb).map(([email, x]) => `${nameOf(email)}: ${x.month} pts no mês, ${x.total} no total`),
    acerto_de_contas: split.debtor ? `${nameOf(split.debtor)} deve ${money(split.amount)} para ${nameOf(split.creditor)}` : 'tudo certo, ninguém deve nada',
    pato: { nome: pet.name, humor: pet.mood, nivel: pet.level.n },
  };
  return JSON.stringify(ctx);
}

// ---------------------------------------------------------------------------
// Motor local
// ---------------------------------------------------------------------------
const MONTHS = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function whichMonth(q) {
  const cur = ymOf(state.today);
  if (/mes passado|mes anterior|ultimo mes/.test(q)) return addMonths(cur, -1);
  if (/proximo mes|mes que vem/.test(q)) return addMonths(cur, 1);
  const i = MONTHS.findIndex((m) => q.includes(m));
  if (i >= 0) { let y = Number(cur.slice(0, 4)); const ym = `${y}-${String(i + 1).padStart(2, '0')}`; if (ym > addMonths(cur, 1)) y -= 1; return `${y}-${String(i + 1).padStart(2, '0')}`; }
  return cur;
}
function whoIn(q) {
  const me = state.me; const p = partner();
  if (/\b(eu|meu|minha|gastei|comprei)\b/.test(q)) return me.email;
  if (p && q.includes(norm(p.name))) return p.email;
  if (q.includes(norm(me.name))) return me.email;
  if (/casal|nos dois|juntos/.test(q)) return 'casal';
  return null;
}
const list = (arr) => arr.map((x) => `- ${x}`).join('\n');

export function localAnswer(question) {
  const q = norm(question);
  const ym = whichMonth(q);
  const ml = monthLabel(ym).toLowerCase();
  const all = monthEntries(state, ym).filter(visible);
  const exp = all.filter((e) => e.tx.kind === 'expense');
  const t = totals(all);
  const pet = petState(state);

  if (/^(oi|ola|ei|eai|e ai|bom dia|boa tarde|boa noite|hey|opa)\b/.test(q) && q.length < 25) return `Quack! Oi, ${state.me.name}! Pode me perguntar sobre gastos, cartões, contas que vencem, metas, cofrinhos… O que quer saber?`;
  if (/quem e voce|seu nome|como voce se chama|o que voce faz/.test(q)) return `Eu sou o ${pet.name}, o pato de estimação de vocês! Estou no nível ${pet.level.n} e conheço todos os lançamentos do app. Pergunte tipo "quanto gastei com mercado?" ou "como tá a fatura do Itaú?".`;
  if (/piada|me faz rir|engracad/.test(q)) return pickJoke();
  if (/obrigad|valeu|brigad/.test(q)) return 'De nada! Quack quack. Tô sempre aqui.';

  // dá pra comprar?
  const amt = q.match(/(\d[\d.]*(?:,\d{1,2})?)/);
  if (/(da pra|posso|consigo|cabe).*(comprar|gastar|pagar)|comprar.*\?/.test(q) && amt) {
    const cents = parseMoney(amt[1]);
    if (cents) {
      const r = canAfford(state, { amountCents: cents });
      const tone = r.level === 0 ? 'Pode sim!' : r.level === 1 ? 'Dá, mas com cuidado.' : 'Melhor segurar agora.';
      return `${tone} Para ${money(cents)}:\n${list(r.reasons.map((x) => x.text).slice(0, 4))}`;
    }
  }

  // cartões
  const cardKey = cardKeys(state).find((k) => q.includes(k) || q.includes(norm(cardLabel(k))) || (k === 'bb' && /banco do brasil|ourocard/.test(q)));
  if (cardKey || /cartao|fatura|limite|credito/.test(q)) {
    const keys = cardKey ? [cardKey] : cardKeys(state);
    return keys.map((k) => {
      const u = cardUsage(state, k);
      const f = cardInvoices(state, k, u.openYm, 1)[0];
      return `${cardLabel(k)}: fatura de ${monthLabel(f.ym).toLowerCase()} em ${money(f.total)} (falta ${money(f.remaining)}, vence ${dateShort(f.due)}). ${u.limit ? `Limite disponível: ${money(u.available)} de ${money(u.limit)}.` : 'Limite ainda não definido.'}`;
    }).join('\n');
  }

  // contas
  if (/conta|vence|vencimento|boleto|pagar|atrasad/.test(q)) {
    const bills = monthBills(state, ymOf(state.today)).filter((b) => !b.paid && !b.tx.masked);
    if (!bills.length) return 'Nenhuma conta pendente neste mês. Tudo pago! Quack.';
    const late = bills.filter((b) => b.late);
    return `${late.length ? `Atenção: ${late.length} atrasada(s)!\n` : ''}Contas a pagar:\n${list(bills.slice(0, 8).map((b) => `${b.tx.name}: ${money(b.cents)}${b.due ? ` (vence ${dateShort(b.due)})` : ''}${b.late ? ' — atrasada' : ''}`))}`;
  }

  if (/assinatura|streaming|netflix|spotify/.test(q)) {
    const s = subscriptionReview(state);
    return `Vocês têm ${s.subs.length} gastos mensais fixos somando ${money(s.total)}.\n${list(s.subs.slice(0, 8).map((x) => `${x.name}: ${money(x.amountCents)}`))}${s.suspects.length ? `\nVale revisar: ${s.suspects.map((x) => x.name).join(', ')}.` : ''}`;
  }

  if (/cofrinho|sonho|guardando para|poupanca/.test(q)) {
    const jars = state.fun?.jars || [];
    if (!jars.length) return 'Ainda não tem cofrinho de sonho. Crie um em Metas!';
    return list(jars.map((j) => { const s = (j.deposits || []).reduce((a, d) => a + d.amountCents, 0); return `${j.name}: ${money(s)} de ${money(j.targetCents)} (${j.targetCents ? Math.round((s / j.targetCents) * 100) : 0}%)`; }));
  }

  if (/meta|teto|limite de gasto/.test(q)) {
    const gs = state.goals.filter((g) => g.month === ymOf(state.today));
    if (!gs.length) return 'Nenhuma meta para este mês. Que tal criar um teto de gastos em Metas?';
    return list(gs.map((g) => { const s = goalStatus(state, g); const lab = g.title || (g.category ? category('expense', g.category)?.label : g.kind); return s.kind === 'teto' ? `${lab}: ${money(s.spent)} de ${money(s.limit)} (${Math.round(s.ratio * 100)}%)` : s.kind === 'economia' ? `${lab}: guardado ${money(s.saved)} de ${money(s.target)}` : `${lab}: ${s.leader === 'empate' ? 'empatado' : `${nameOf(s.leader)} na frente`}`; }));
  }

  if (/placar|ponto|ganhando|quem ta na frente|nivel/.test(q)) {
    const sb = scoreboard(state, ymOf(state.today));
    return `Placar de ${monthLabel(ymOf(state.today)).toLowerCase()}:\n${list(Object.entries(sb).sort((a, b) => b[1].month - a[1].month).map(([e, x]) => `${nameOf(e)}: ${x.month} pts`))}`;
  }

  if (/deve|acerto|quem paga|dividir|racha/.test(q)) {
    const s = splitBalance(state);
    return s.debtor ? `${nameOf(s.debtor)} deve ${money(s.amount)} para ${nameOf(s.creditor)} nos gastos do casal.` : 'Tudo acertado! Ninguém deve nada para ninguém.';
  }

  if (/previsao|vai sobrar|fim do mes|por dia|sobrar/.test(q)) {
    const f = forecast(state, ymOf(state.today));
    return `No ritmo atual, deve sobrar ${money(f.projected)} no fim do mês. Vocês gastam em média ${money(f.daily)} por dia em coisas do dia a dia, e dá para gastar até ${money(f.perDay)} por dia nos ${f.left} dias que faltam.`;
  }

  if (/maior|mais caro/.test(q)) {
    const top = [...exp].sort((a, b) => b.cents - a.cents).slice(0, 5);
    if (!top.length) return `Nenhum gasto em ${ml}.`;
    return `Maiores gastos de ${ml}:\n${list(top.map((e) => `${e.tx.name}: ${money(e.cents)} (${catLabel(e.tx)}, ${dateShort(e.date)})`))}`;
  }

  if (/ultimo|recente|lancad/.test(q)) {
    const rec = [...state.transactions].filter((x) => !x.masked).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 6);
    return `Últimos lançamentos:\n${list(rec.map((x) => `${x.name}: ${money(x.amountCents)} (${x.kind === 'income' ? 'receita' : 'gasto'}, ${nameOf(x.owner)})`))}`;
  }

  // categoria específica
  const cats = state.catalog?.EXPENSE_CATEGORIES || [];
  const alias = { ifood: 'delivery', comida: 'alimentacao', restaurante: 'alimentacao', uber: 'transporte', gasolina: 'transporte', luz: 'contas', agua: 'contas', internet: 'contas', farmacia: 'saude', remedio: 'saude', roupa: 'roupas', viagem: 'viagem', pet: 'pets' };
  let cat = cats.find((c) => q.includes(norm(c.label).split(/[ (/]/)[0]) || q.includes(c.key));
  if (!cat) { const k = Object.keys(alias).find((a) => q.includes(a)); if (k) cat = cats.find((c) => c.key === alias[k]); }
  if (cat) {
    const who = whoIn(q);
    const sel = exp.filter((e) => e.tx.category === cat.key && (!who || e.tx.owner === who));
    const sum = sel.reduce((s, e) => s + e.cents, 0);
    const prevSum = monthEntries(state, addMonths(ym, -1), 'expense').filter((e) => e.tx.category === cat.key && visible(e) && (!who || e.tx.owner === who)).reduce((s, e) => s + e.cents, 0);
    const cmp = prevSum ? ` No mês anterior foi ${money(prevSum)} (${sum >= prevSum ? '+' : '-'}${Math.abs(Math.round(((sum - prevSum) / prevSum) * 100))}%).` : '';
    return `${cat.label}${who ? ` (${nameOf(who)})` : ''} em ${ml}: ${money(sum)} em ${sel.length} ${sel.length === 1 ? 'lançamento' : 'lançamentos'}.${cmp}`;
  }

  if (/receita|entrou|ganh|salario|renda/.test(q)) return `Em ${ml} entraram ${money(t.income)}.\n${list(sumBy(all.filter((e) => e.tx.kind === 'income'), (e) => e.tx.name).slice(0, 6).map((x) => `${x.key}: ${money(x.cents)}`))}`;
  if (/saldo|sobrou|sobra|balanco/.test(q)) return `Saldo de ${ml}: ${money(t.balance)} (entrou ${money(t.income)}, saiu ${money(t.expense)}).${t.income ? ` Vocês guardaram ${Math.round(t.savingsRate * 100)}% da renda.` : ''}`;
  if (/gast|despesa|saiu|torrei/.test(q)) {
    const who = whoIn(q);
    const sel = who ? exp.filter((e) => e.tx.owner === who) : exp;
    const sum = sel.reduce((s, e) => s + e.cents, 0);
    const byCat = sumBy(sel, (e) => catLabel(e.tx)).slice(0, 4);
    return `${who ? `${nameOf(who)} gastou` : 'Vocês gastaram'} ${money(sum)} em ${ml}.${byCat.length ? `\nOnde mais pesou:\n${list(byCat.map((x) => `${x.key}: ${money(x.cents)}`))}` : ''}`;
  }
  if (/dica|economiz|poupar|guardar mais|ajuda/.test(q)) return tips(exp);

  return `Hmm, não entendi direitinho. Resumo de ${ml}: entrou ${money(t.income)}, saiu ${money(t.expense)}, saldo ${money(t.balance)}.\nTente perguntar: "quanto gastei com mercado?", "como está a fatura do Itaú?", "quais contas vencem?" ou "dá pra comprar algo de 300?"`;
}

function tips(exp) {
  const by = sumBy(exp, (e) => catLabel(e.tx));
  const out = [];
  if (by[0]) out.push(`${by[0].key} é o que mais pesa (${money(by[0].cents)}). Um teto em Metas ajuda a segurar.`);
  const deliv = exp.filter((e) => e.tx.category === 'delivery').reduce((s, e) => s + e.cents, 0);
  if (deliv) out.push(`Delivery já somou ${money(deliv)}. Cozinhar em casa 2x na semana pode render uns pontos no desafio também.`);
  const s = subscriptionReview(state);
  if (s.suspects.length) out.push(`Reveja assinaturas paradas: ${s.suspects.map((x) => x.name).join(', ')}.`);
  out.push('Compre no cartão logo depois do fechamento: a fatura vence quase 40 dias depois.');
  return `Minhas dicas de pato:\n${list(out.slice(0, 4))}`;
}
const JOKES = ['Por que o pato não usa cartão de crédito? Porque ele prefere pagar no bico!', 'Qual é o investimento favorito do pato? Renda fixa… de pão!', 'O que o pato disse no fim do mês? Quack, cadê o dinheiro?', 'Pato que guarda dinheiro é o quê? Um pato-rimônio!'];
const pickJoke = () => JOKES[Math.floor(Math.random() * JOKES.length)];

/** Pergunta ao Patolino: tenta a IA; se não der, responde com o motor local. */
/** Pedido de produto: busca opções com preço e devolve os cartões para o chat. */
async function shopAnswer({ query, maxCents }) {
  if (state.demo) return { text: 'Quack! Na demonstração eu não saio para procurar produtos. Na sua conta de verdade eu acho opções dentro do orçamento.', ai: false, noSrc: true };
  const upTo = maxCents ? ` até ${money(maxCents)}` : '';
  try {
    const r = await api('/api/shop/search', { method: 'POST', body: { query, max: maxCents ? maxCents / 100 : undefined } });
    const options = Array.isArray(r?.options) ? r.options : [];
    if (options.length && r.fallback) {
      const lim = maxCents ? ` o valor até ${money(maxCents)}` : ' o valor';
      return { text: `Quack! Não achei preço exato agora, mas deixei a busca pronta nas lojas. Confere lá${lim}.`, ai: true, products: options, query, fallback: true, checkedAt: r.checkedAt || new Date().toISOString() };
    }
    if (options.length) {
      return { text: `Quack! Achei ${options.length} opç${options.length > 1 ? 'ões' : 'ão'} de ${query}${upTo}. Preços vistos agora, confira na loja antes de comprar.`, ai: true, products: options, query, checkedAt: r.checkedAt || new Date().toISOString() };
    }
    return { text: `Não achei opções de ${query}${maxCents ? " dentro desse valor" : ""}.`, ai: false, noSrc: true };
  } catch (err) {
    return { text: err?.message || 'Não consegui buscar agora. Tente de novo em instantes.', ai: false, noSrc: true };
  }
}

export async function askPato(history) {
  const last = history[history.length - 1]?.content || '';
  const intent = parseShopIntent(last);
  if (intent) return shopAnswer(intent);
  try {
    const r = await api('/api/patolino/chat', { method: 'POST', body: { messages: history, context: buildContext(), today: state.today, petName: petState(state).name } });
    if (r.ai && r.reply) return { text: r.reply, ai: true };
  } catch { /* sem conexão: usa o local */ }
  return { text: localAnswer(last), ai: false };
}
