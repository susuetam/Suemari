// Simulação de rendimento do cofrinho: juros compostos pela taxa anual, depósito a depósito.
// Só conta o que foi guardado até hoje; nunca devolve valor negativo. É simulação, sem imposto.
const DAY = 864e5;
const dayNum = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(String(iso)) ? Date.parse(`${iso}T00:00:00Z`) / DAY : NaN);

export function simulateYield(deposits, annualRatePct, todayISO) {
  const rate = Number(annualRatePct);
  const today = dayNum(todayISO);
  if (!Array.isArray(deposits) || !deposits.length || !Number.isFinite(rate) || rate <= 0 || !Number.isFinite(today)) return 0;
  const k = 1 + rate / 100;
  let total = 0;
  for (const d of deposits) {
    const day = dayNum(d?.date);
    const cents = Number(d?.amountCents);
    if (!Number.isFinite(day) || !Number.isFinite(cents) || day > today) continue;
    total += cents * (Math.pow(k, (today - day) / 365) - 1);
  }
  return Number.isFinite(total) && total > 0 ? Math.round(total) : 0;
}

// Taxa usada no demo (sem chamar a rede)
export const DEMO_CDI_PCT = 12;
