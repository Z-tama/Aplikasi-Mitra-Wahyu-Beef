import type { Product } from './domain';

export interface ProductPromotion {
  productId: string;
  percent?: number;
  amount?: number;
  label: string;
  startsAt: string;
  endsAt: string;
}

export const july2026PromotionStartsAt = '2026-07-01T00:00:00+07:00';
export const july2026PromotionEndsAt = '2026-07-31T23:59:59+07:00';

export const july2026ProductPromotions: ProductPromotion[] = [
  { productId: 'prd-prs-003', percent: 10, label: 'Promo Juli 10%', startsAt: july2026PromotionStartsAt, endsAt: july2026PromotionEndsAt },
  { productId: 'prd-prs-015', percent: 10, label: 'Promo Juli 10%', startsAt: july2026PromotionStartsAt, endsAt: july2026PromotionEndsAt },
  { productId: 'prd-prs-009', percent: 10, label: 'Promo Juli 10%', startsAt: july2026PromotionStartsAt, endsAt: july2026PromotionEndsAt },
  { productId: 'prd-tls-010', percent: 30, label: 'Promo Juli 30%', startsAt: july2026PromotionStartsAt, endsAt: july2026PromotionEndsAt },
  { productId: 'prd-jrh-001', percent: 10, label: 'Promo Juli 10%', startsAt: july2026PromotionStartsAt, endsAt: july2026PromotionEndsAt },
  { productId: 'prd-tls-006', percent: 7, label: 'Promo Juli 7%', startsAt: july2026PromotionStartsAt, endsAt: july2026PromotionEndsAt },
  { productId: 'prd-tls-004', percent: 7, label: 'Promo Juli 7%', startsAt: july2026PromotionStartsAt, endsAt: july2026PromotionEndsAt },
  { productId: 'prd-tls-002', percent: 7, label: 'Promo Juli 7%', startsAt: july2026PromotionStartsAt, endsAt: july2026PromotionEndsAt },
];

export const august2026PromotionStartsAt = '2026-08-01T00:00:00+07:00';
export const august2026PromotionEndsAt = '2026-08-31T23:59:59+07:00';

export const august2026ProductPromotions: ProductPromotion[] = [
  { productId: 'prd-prs-003', percent: 9, label: 'Promo Agustus 9%', startsAt: august2026PromotionStartsAt, endsAt: august2026PromotionEndsAt }, // Babat Sapi Ungkep
  { productId: 'prd-prs-011', percent: 19, label: 'Promo Agustus 19%', startsAt: august2026PromotionStartsAt, endsAt: august2026PromotionEndsAt }, // Lidah Sapi Ungkep
  { productId: 'prd-prs-009', percent: 19, label: 'Promo Agustus 19%', startsAt: august2026PromotionStartsAt, endsAt: august2026PromotionEndsAt }, // Hati Sapi Ungkep
  { productId: 'prd-jrh-007', percent: 9, label: 'Promo Agustus 9%', startsAt: august2026PromotionStartsAt, endsAt: august2026PromotionEndsAt }, // Kikil Sapi
  { productId: 'prd-jrh-001', percent: 9, label: 'Promo Agustus 9%', startsAt: august2026PromotionStartsAt, endsAt: august2026PromotionEndsAt }, // Hati Sapi
  { productId: 'prd-jrh-002', percent: 19, label: 'Promo Agustus 19%', startsAt: august2026PromotionStartsAt, endsAt: august2026PromotionEndsAt }, // Lidah Sapi
  { productId: 'prd-tls-001', percent: 9, label: 'Promo Agustus 9%', startsAt: august2026PromotionStartsAt, endsAt: august2026PromotionEndsAt }, // Buntut Super / Center Cut
  { productId: 'prd-tls-002', percent: 9, label: 'Promo Agustus 9%', startsAt: august2026PromotionStartsAt, endsAt: august2026PromotionEndsAt }, // Buntut Reg. / Oxtail
];


export const september2026PromotionStartsAt = '2026-09-01T00:00:00+07:00';
export const september2026PromotionEndsAt = '2026-09-30T23:59:59+07:00';

export const september2026ProductPromotions: ProductPromotion[] = [
  { productId: 'prd-prs-003', percent: 9, label: 'Promo September 9%', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Babat Sapi Ungkep
  { productId: 'prd-prs-011', percent: 19, label: 'Promo September 19%', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Lidah Sapi Ungkep
  { productId: 'prd-prs-009', percent: 19, label: 'Promo September 19%', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Hati Sapi Ungkep
  { productId: 'prd-jrh-007', percent: 9, label: 'Promo September 9%', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Kikil Sapi
  { productId: 'prd-jrh-001', percent: 9, label: 'Promo September 9%', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Hati Sapi
  { productId: 'prd-jrh-002', percent: 19, label: 'Promo September 19%', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Lidah Sapi
  { productId: 'prd-tls-001', percent: 9, label: 'Promo September 9%', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Buntut Super / Center Cut
  { productId: 'prd-tls-002', percent: 9, label: 'Promo September 9%', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Buntut Reg. / Oxtail
  { productId: 'prd-sfd-014', amount: 5000, label: 'Promo September Rp5.000', startsAt: september2026PromotionStartsAt, endsAt: september2026PromotionEndsAt }, // Lele Marinasi
];

export const october2026PromotionStartsAt = '2026-10-01T00:00:00+07:00';
export const october2026PromotionEndsAt = '2026-10-31T23:59:59+07:00';

export const october2026ProductPromotions: ProductPromotion[] = [
  { productId: 'prd-prs-015', percent: 10, label: 'Promo Oktober 10%', startsAt: october2026PromotionStartsAt, endsAt: october2026PromotionEndsAt }, // Usus Sapi Ungkep
  { productId: 'prd-prs-004', percent: 5, label: 'Promo Oktober 5%', startsAt: october2026PromotionStartsAt, endsAt: october2026PromotionEndsAt }, // Bakso Sapi
  { productId: 'prd-prs-009', percent: 20, label: 'Promo Oktober 20%', startsAt: october2026PromotionStartsAt, endsAt: october2026PromotionEndsAt }, // Hati Sapi Ungkep
  { productId: 'prd-jrh-007', percent: 10, label: 'Promo Oktober 10%', startsAt: october2026PromotionStartsAt, endsAt: october2026PromotionEndsAt }, // Kikil Sapi
  { productId: 'prd-jrh-001', percent: 10, label: 'Promo Oktober 10%', startsAt: october2026PromotionStartsAt, endsAt: october2026PromotionEndsAt }, // Hati Sapi
  { productId: 'prd-jrh-013', percent: 20, label: 'Promo Oktober 20%', startsAt: october2026PromotionStartsAt, endsAt: october2026PromotionEndsAt }, // Cingur Sapi
  { productId: 'prd-tls-001', percent: 10, label: 'Promo Oktober 10%', startsAt: october2026PromotionStartsAt, endsAt: october2026PromotionEndsAt }, // Buntut Super / Center Cut
  { productId: 'prd-tls-002', percent: 10, label: 'Promo Oktober 10%', startsAt: october2026PromotionStartsAt, endsAt: october2026PromotionEndsAt }, // Buntut Reg. / Oxtail
];

export const november2026PromotionStartsAt = '2026-11-01T00:00:00+07:00';
export const november2026PromotionEndsAt = '2026-11-30T23:59:59+07:00';

export const november2026ProductPromotions: ProductPromotion[] = [
  { productId: 'prd-prs-015', percent: 10, label: 'Promo November 10%', startsAt: november2026PromotionStartsAt, endsAt: november2026PromotionEndsAt }, // Usus Sapi Ungkep
  { productId: 'prd-dgs-017', percent: 5, label: 'Promo November 5%', startsAt: november2026PromotionStartsAt, endsAt: november2026PromotionEndsAt }, // Daging Giling (Fat 15%)
  { productId: 'prd-prs-009', percent: 20, label: 'Promo November 20%', startsAt: november2026PromotionStartsAt, endsAt: november2026PromotionEndsAt }, // Hati Sapi Ungkep
  { productId: 'prd-prs-003', percent: 20, label: 'Promo November 20%', startsAt: november2026PromotionStartsAt, endsAt: november2026PromotionEndsAt }, // Babat Sapi Ungkep
  { productId: 'prd-jrh-001', percent: 11, label: 'Promo November 11%', startsAt: november2026PromotionStartsAt, endsAt: november2026PromotionEndsAt }, // Hati Sapi
  { productId: 'prd-tls-006', percent: 11, label: 'Promo November 11%', startsAt: november2026PromotionStartsAt, endsAt: november2026PromotionEndsAt }, // Tulang Sapi / Beef Bone
  { productId: 'prd-tls-001', percent: 11, label: 'Promo November 11%', startsAt: november2026PromotionStartsAt, endsAt: november2026PromotionEndsAt }, // Buntut Super / Center Cut
  { productId: 'prd-tls-002', percent: 11, label: 'Promo November 11%', startsAt: november2026PromotionStartsAt, endsAt: november2026PromotionEndsAt }, // Buntut Reg. / Oxtail
];

export const december2026PromotionStartsAt = '2026-12-01T00:00:00+07:00';
export const december2026PromotionEndsAt = '2026-12-31T23:59:59+07:00';

export const december2026ProductPromotions: ProductPromotion[] = [
  { productId: 'prd-prs-015', percent: 26, label: 'Promo Desember 26%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Usus Sapi Ungkep
  { productId: 'prd-prs-034', percent: 5, label: 'Promo Desember 5%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Marinated Beef Slice Series
  { productId: 'prd-prs-009', percent: 26, label: 'Promo Desember 26%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Hati Sapi Ungkep
  { productId: 'prd-prs-003', percent: 26, label: 'Promo Desember 26%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Babat Sapi Ungkep
  { productId: 'prd-jrh-001', percent: 12, label: 'Promo Desember 12%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Hati Sapi
  { productId: 'prd-prs-035', percent: 5, label: 'Promo Desember 5%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Beef Patty
  { productId: 'prd-tls-001', percent: 12, label: 'Promo Desember 12%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Buntut Super / Center Cut
  { productId: 'prd-tls-002', percent: 12, label: 'Promo Desember 12%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Buntut Reg. / Oxtail
  { productId: 'prd-prs-038', percent: 12, label: 'Promo Desember 12%', startsAt: december2026PromotionStartsAt, endsAt: december2026PromotionEndsAt }, // Beef Jerky
];

export const productPromotions: ProductPromotion[] = [
  ...july2026ProductPromotions,
  ...august2026ProductPromotions,
  ...september2026ProductPromotions,
  ...october2026ProductPromotions,
  ...november2026ProductPromotions,
  ...december2026ProductPromotions,
];

export function getActiveProductPromotion(productId: string, now: Date = new Date()) {
  const timestamp = now.getTime();
  return productPromotions.find((promo) => promo.productId === productId && timestamp >= new Date(promo.startsAt).getTime() && timestamp <= new Date(promo.endsAt).getTime());
}

export function isProductOnPromo(productId: string, now: Date = new Date()) {
  return Boolean(getActiveProductPromotion(productId, now));
}

export function applyProductPromotion(price: number, productId: string, now: Date = new Date()) {
  const promo = getActiveProductPromotion(productId, now);
  if (!promo || price <= 0) return { price, normalPrice: price, discountAmount: 0, promo: undefined };
  const discountAmount = promo.amount ?? Math.round(price * ((promo.percent ?? 0) / 100));
  return { price: Math.max(0, price - discountAmount), normalPrice: price, discountAmount, promo };
}

export function promotionSearchText(product: Pick<Product, 'id' | 'name' | 'sku'>) {
  const promo = getActiveProductPromotion(product.id);
  return promo ? `${product.name} ${product.sku} ${promo.label}` : `${product.name} ${product.sku}`;
}
