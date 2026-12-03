'use strict';
/**
 * Nomes de estabelecimentos: grafia oficial das marcas conhecidas (corrige erros
 * de digitação) e, para os demais, iniciais maiúsculas seguindo a regra de nomes
 * próprios em português ("Bar do Russo", "Mercadinho do Prédio").
 */

// Grafia oficial das marcas mais comuns no Brasil.
const BRANDS = [
  // mercados e atacados
  'Assaí', 'Assaí Atacadista', 'Atacadão', 'Carrefour', 'Pão de Açúcar', 'Extra', 'Guanabara', 'Prezunic', 'Mundial', 'Supermarket',
  'Easy Market', 'Amigão', 'Zona Sul', 'Hortifruti', 'Oba Hortifruti', 'Mateus', 'Sendas', "Sam's Club", 'Makro', 'Tenda Atacado', 'Fort Atacadista', 'Spani Atacadista', 'Dia', 'St Marche',
  // delivery e transporte
  'iFood', '99Food', '99', '99Pop', 'Uber', 'Uber Eats', 'Rappi', 'Zé Delivery', 'Aiqfome', 'Keeta', 'BlaBlaCar', 'Sem Parar', 'Veloe', 'ConectCar', 'Jaé',
  // compras
  'Mercado Livre', 'Amazon', 'TikTok Shop', 'TikTok', 'Kwai', 'Instagram', 'WhatsApp', 'Discord', 'Tinder', 'LinkedIn', 'Notion', 'Strava', 'Shopee', 'Shein', 'AliExpress', 'Temu', 'Magazine Luiza', 'Magalu', 'Casas Bahia', 'Americanas', 'Ponto', 'Kabum',
  'C&A', 'Renner', 'Riachuelo', 'Marisa', 'Pernambucanas', 'Centauro', 'Decathlon', 'Netshoes', 'Zara', 'Hering', 'Youcom', 'Havaianas',
  'Casa&Video', 'Casa & Lazer', 'Leroy Merlin', 'Tok&Stok', 'Ikea', 'Camicado', 'Kalunga', 'Petz', 'Cobasi', 'Petlove', 'Natura', 'O Boticário', 'Sephora', 'Avon', 'Eudora', 'Quem Disse, Berenice?',
  // streaming e apps
  'Netflix', 'Spotify', 'Disney+', 'Prime Video', 'Max', 'HBO Max', 'Globoplay', 'YouTube', 'YouTube Premium', 'Deezer', 'Paramount+', 'Apple TV+', 'Crunchyroll',
  'iCloud', 'Google One', 'Apple', 'Google', 'Microsoft', 'Claude', 'ChatGPT', 'Canva', 'Duolingo', 'Steam', 'PlayStation', 'Xbox', 'Nintendo',
  // farmácias
  'Drogasil', 'Droga Raia', 'Drogaria São Paulo', 'Drogaria Pacheco', 'Drogarias Pacheco', 'Pague Menos', 'Panvel', 'Venancio', 'Drogaria Venancio',
  // comida
  "McDonald's", 'Burger King', 'Subway', "Habib's", 'Starbucks', 'Outback', 'KFC', "Bob's", 'Giraffas', 'Spoleto', 'China in Box', "Domino's", 'Pizza Hut',
  'Coco Bambu', 'Madero', 'Cacau Show', 'Kopenhagen', 'Popeyes', 'Jeronimo', 'Ragazzo', 'Gendai', 'Divino Fogão', 'Mané',
  // contas
  'Vivo', 'Claro', 'TIM', 'Oi', 'Nextel', 'Light', 'Enel', 'Naturgy', 'Comgás', 'Sabesp', 'Cedae', 'Águas do Rio', 'Copasa', 'Cemig', 'Copel', 'Sky', 'Net',
  // bancos e crédito
  'Banco do Brasil', 'Itaú', 'Nubank', 'PicPay', 'Bradesco', 'Caixa', 'Santander', 'Inter', 'C6 Bank', 'Mercado Pago', 'PagBank', 'Neon', 'Will Bank', 'BTG Pactual', 'XP', 'Facio',
  // lazer, saúde e viagem
  'Sympla', 'Ingresso.com', 'Cinemark', 'Kinoplex', 'Cinépolis', 'UCI', 'Smart Fit', 'Bodytech', 'Selfit', 'Bluefit', 'Gympass', 'Wellhub', 'TotalPass',
  'Shell', 'Ipiranga', 'Petrobras', 'Airbnb', 'Booking', 'Decolar', 'Latam', 'Gol', 'Azul', 'Smiles', 'Livelo', 'Dasa', 'Fleury', 'Sabin', 'Lavoisier', 'Hapvida', 'Amil', 'Unimed', 'SulAmérica',
];

const strip = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Palavras comuns em nomes de lugares que costumam ser digitadas sem acento.
const ACCENTS = Object.fromEntries(['farmácia', 'drogaria', 'açougue', 'café', 'cafeteria', 'pão', 'pães', 'são', 'joão', 'josé', 'antônio', 'mãe', 'irmãos', 'conveniência', 'eletrônicos',
  'salão', 'ótica', 'sacolão', 'armazém', 'açaí', 'clínica', 'odontológica', 'odontologia', 'estética', 'saúde', 'água', 'gás', 'mecânica', 'elétrica', 'informática',
  'vídeo', 'música', 'cosméticos', 'lavanderia', 'pizzaria', 'empório', 'confeitaria', 'chocolateria', 'lanchonete', 'restaurante', 'pastelaria', 'pastel', 'variedades',
  'material', 'construção', 'decoração', 'calçados', 'jóias', 'relojoaria', 'ateliê', 'chaveiro', 'pet', 'veterinária', 'clínica', 'laboratório', 'hospital', 'condomínio',
  'escola', 'colégio', 'faculdade', 'universidade', 'gráfica', 'papelaria', 'livraria', 'brinquedos', 'magazine', 'mercadinho', 'mercearia', 'padaria', 'açúcar', 'barbearia', 'cabeleireiro',
  'esmalteria', 'distribuidora', 'depósito', 'bebidas', 'lá', 'paraíso', 'império', 'família', 'cantina', 'churrascaria', 'temakeria', 'sorveteria', 'sushi', 'hambúrguer', 'hamburgueria',
  'pôr', 'praça', 'avenida', 'estação', 'shopping', 'center', 'botafogo', 'niterói', 'méier', 'tijuca', 'maracanã', 'grajaú', 'jacarepaguá', 'goiânia', 'brasília', 'belém', 'vitória',
  'jaé', 'ipanema', 'leblon', 'copacabana', 'rio', 'janeiro', 'paulo', 'zé', 'tião', 'conceição', 'sebastião', 'glória', 'luís', 'luiz', 'américa', 'américas', 'pátio', 'galeria', 'térreo',
].map((w) => [strip(w), w]));

const LOWER = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'na', 'no', 'nas', 'nos', 'a', 'o', 'as', 'os', 'à', 'às', 'ao', 'aos', 'para', 'pra', 'por', 'com', 'sem', 'sob', 'y', 'del', 'la', 'le', 'van', 'von', 'di']);

/** Chave de comparação: sem acentos, sem espaços nem pontuação. */
const mkey = (s) => strip(s).replace(/[^a-z0-9]/g, '');

const BRAND_BY_KEY = new Map();
for (const b of BRANDS) if (!BRAND_BY_KEY.has(mkey(b))) BRAND_BY_KEY.set(mkey(b), b);
// Apelidos que viram o nome oficial: o mercadinho do prédio se chama Easy Market.
const RENAMED = { mercadinhodopredio: 'Easy Market', mercadinhopredio: 'Easy Market', mercadodopredio: 'Easy Market', casaelazer: 'Casa & Lazer', oamigao: 'Amigão' };
for (const [k, b] of Object.entries(RENAMED)) BRAND_BY_KEY.set(k, b);
// Lugares que aparecem na nota com outro nome: qualquer nome que contenha a chave vira o nome
// de verdade, mesmo com sufixos da nota ("DROGARIA KERO DA TAQUARA LTDA" → "A City Farma").
const RENAMED_CONTAINS = [['kerodataquara', 'A City Farma'], ['kerotaquara', 'A City Farma']];
const aliasFor = (raw) => {
  const k = mkey(raw || '');
  if (!k) return null;
  if (RENAMED[k]) return RENAMED[k];
  for (const [part, b] of RENAMED_CONTAINS) if (k.includes(part)) return b;
  return null;
};
/** Nome do lançamento que era só o apelido antigo ("Mercadinho do Prédio") vira o nome novo. */
const renamedName = (name) => aliasFor(name);

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** Marca conhecida para esta chave (aceita pequenos erros de digitação em nomes longos). */
function brandFor(key) {
  if (!key) return null;
  if (BRAND_BY_KEY.has(key)) return BRAND_BY_KEY.get(key);
  if (key.length < 5) return null;
  const tol = key.length >= 9 ? 2 : 1;
  let best = null, bestD = tol + 1;
  for (const [k, b] of BRAND_BY_KEY) {
    if (k.length < 5) continue;
    const d = lev(key, k);
    if (d < bestD) { best = b; bestD = d; }
  }
  return best;
}

function capWord(w, first) {
  if (!w) return w;
  const low = w.toLowerCase();
  if (!first && LOWER.has(low)) return low;
  if (/\d/.test(w)) return w;                                        // 99food, 3M...
  if (/^[A-Z]{2,3}$/.test(w)) return w;                              // siglas: BB, RJ, TIM
  if (/\p{Ll}/u.test(w[0]) && /\p{Lu}/u.test(w.slice(1))) return w;  // iPhone, eBay
  if (/^\p{Lu}\p{Ll}+\p{Lu}/u.test(w)) return w;                     // McDonald, DeVry
  const base = ACCENTS[strip(low)] && low === strip(low) ? ACCENTS[strip(low)] : low;
  return base.replace(/^(['"(]*)(\p{L})/u, (m, p, c) => p + c.toUpperCase()).replace(/-(\p{L})/gu, (m, c) => `-${c.toUpperCase()}`);
}

/** Iniciais maiúsculas, mantendo minúsculas as preposições e artigos no meio do nome. */
function titleCase(s, startsName = true) {
  return s.split(/(\s+)/).map((part, i) => (/^\s+$/.test(part) ? ' ' : capWord(part, startsName && i === 0))).join('').trim();
}

/**
 * Nome oficial do estabelecimento.
 * - Marca conhecida (inteira ou no começo): grafia oficial. Ex.: "assai barra" → "Assaí Barra".
 * - Outros: iniciais maiúsculas. Ex.: "bar do russo" → "Bar do Russo".
 */
function canonicalMerchant(raw) {
  let s = String(raw || '').replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const alias = aliasFor(s);
  if (alias) return alias;
  const whole = brandFor(mkey(s));
  if (whole) return whole;
  const words = s.split(' ');
  for (let n = Math.min(words.length - 1, 4); n >= 1; n--) {
    const head = mkey(words.slice(0, n).join(' '));
    const b = head.length >= 4 ? (BRAND_BY_KEY.get(head) || (head.length >= 6 ? brandFor(head) : null)) : null;
    if (b) return `${b} ${titleCase(words.slice(n).join(' '), false)}`.trim();
  }
  return titleCase(s);
}

module.exports = { canonicalMerchant, renamedName, merchantKey: mkey, BRANDS };
