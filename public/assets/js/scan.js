// Ler comprovante com IA: foto ou print → formulário de lançamento já preenchido para conferir.
import { state } from './store.js';
import { api } from './api.js';
import { modal, toast, toastError } from './ui.js';
import { money, dateLabel } from './fmt.js';
import { duckSvg } from './pet.js';

/** Reduz a imagem no aparelho (até 1400px, JPEG) para mandar rápido e barato. */
export function shrinkImage(file, max = 1400, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('Escolha uma foto ou print (imagem).'));
    // FileReader (data:) em vez de blob:, que a política de segurança do site não permite
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não consegui ler esse arquivo.'));
    reader.onload = () => { img.src = reader.result; };
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * r);
      c.height = Math.round(img.naturalHeight * r);
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      let q = quality;
      let out = c.toDataURL('image/jpeg', q);
      while (out.length > 900_000 && q > 0.4) { q -= 0.12; out = c.toDataURL('image/jpeg', q); }
      resolve(out);
    };
    img.onerror = () => reject(new Error('Não consegui abrir essa imagem. Tente um print (PNG ou JPG).'));
    reader.readAsDataURL(file);
  });
}

/** Abre a câmera/galeria NA HORA do toque (o iPhone só abre o seletor se for no mesmo toque).
 *  Chama onFile só quando a pessoa escolhe uma imagem; se cancelar, nada muda na tela. */
export function pickImage(onFile) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.style.display = 'none';
  input.addEventListener('change', () => { const f = input.files?.[0] || null; input.remove(); if (f) onFile(f); }, { once: true });
  input.addEventListener('cancel', () => input.remove(), { once: true });
  document.body.append(input);
  input.click();
}

function loader() {
  const outfit = state.fun?.pet?.outfit;
  return modal({
    title: '',
    size: 'sm',
    body: `<div class="scan-load"><div class="scan-duck">${duckSvg('feliz', outfit, { size: 120 })}<i class="scan-beam"></i></div>
      <b>Lendo o comprovante…</b><p class="small muted">O Patolino está procurando valor, data e estabelecimento.</p></div>`,
  });
}

function fitItems(items) {
  const out = [];
  let len = 0;
  for (const it of items) {
    if (len + it.length + 1 > 480) { out.push(`… e mais ${items.length - out.length} itens`); break; }
    out.push(it);
    len += it.length + 1;
  }
  return out.join('\n');
}

/** Abre a câmera/galeria, lê o comprovante e abre o formulário preenchido. */
export function scanReceipt(openTxForm) { pickImage((f) => scanFile(f, openTxForm)); }

/** Lê o comprovante escolhido e abre o formulário preenchido. */
export async function scanFile(file, openTxForm) {
  if (!file) return;
  let image;
  try { image = await shrinkImage(file); } catch (err) { return toastError(err); }
  const l = loader();
  try {
    const { receipt: r } = await api('/api/ai/receipt', { method: 'POST', body: { image, today: state.today } });
    l.close();
    const description = r.items?.length ? fitItems(r.items) : '';
    // o que foi lido volta junto ao salvar, para aprender com as correções (só os itens que couberam)
    const fitted = description.split('\n').filter((l) => l && !l.startsWith('… e mais ')).length;
    const learn = r.read && { ...r.read, items: r.read.items.slice(0, fitted) };
    const preset = {
      kind: r.kind,
      name: r.name || r.merchant || '',
      merchant: r.kind === 'expense' ? r.merchant : '',
      amountCents: r.amountCents,
      date: r.date && r.date <= state.today ? r.date : state.today,
      ...(r.time ? { time: r.time } : {}),
      category: r.category,
      ...(r.kind === 'expense' && r.paymentMethod ? { paymentMethod: r.paymentMethod } : {}),
      ...(r.card ? { card: r.card } : {}),
      ...(r.installments > 1 ? { installments: r.installments } : {}),
      // produtos da nota vão para a descrição (um por linha, cabendo nos 500 caracteres)
      ...(description ? { description } : {}),
    };
    openTxForm({ kind: r.kind, preset, learn });
    toast(`Li ${money(r.amountCents)}${r.merchant ? ` em ${r.merchant}` : ''}${r.date ? `, ${dateLabel(r.date)}` : ''}${r.items?.length ? ` e ${r.items.length} produto${r.items.length > 1 ? 's' : ''} na descrição` : ''}. Confira e salve.${r.doubts?.length ? ` Confere: ${r.doubts.slice(0, 3).join(', ')}.` : ''}`, { emoji: '📸', duration: 5200 });
  } catch (err) {
    l.close();
    toastError(err);
  }
}
