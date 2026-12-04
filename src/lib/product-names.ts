const URDU_RE = /[\u0600-\u06FF]/;

export function bilingualName(item: { name?: string; nameUrdu?: string; productName?: string; productNameUrdu?: string }) {
  const en = (item.name ?? item.productName ?? '').trim();
  const ur = (item.nameUrdu ?? item.productNameUrdu ?? '').trim();
  if (en && ur && en !== ur) return { en, ur };
  if (en && URDU_RE.test(en) && !ur) return { en: '', ur: en };
  if (ur && !en) return { en: '', ur };
  return { en, ur: ur === en ? '' : ur };
}

export function primaryName(item: { name?: string; nameUrdu?: string; productName?: string; productNameUrdu?: string }) {
  const { en, ur } = bilingualName(item);
  return en || ur || 'Item';
}

export function foldSearch(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[يىئ]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ہ')
    .replace(/ؤ/g, 'و')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function matchesProductQuery(
  item: { name?: string; nameUrdu?: string; sku?: string; barcode?: string },
  query: string,
) {
  const tokens = foldSearch(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const { en, ur } = bilingualName(item);
  const hay = foldSearch([en, ur, item.name, item.nameUrdu, item.sku, item.barcode].filter(Boolean).join(' '));
  return tokens.every((token) => hay.includes(token));
}
