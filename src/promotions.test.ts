import assert from 'node:assert/strict';
import test from 'node:test';
import { applyProductPromotion, getActiveProductPromotion, july2026ProductPromotions, august2026ProductPromotions, september2026ProductPromotions, october2026ProductPromotions, november2026ProductPromotions, december2026ProductPromotions } from './promotions.ts';

const julyPromoProducts = [
  ['prd-prs-003', 10],
  ['prd-prs-015', 10],
  ['prd-prs-009', 10],
  ['prd-tls-010', 30],
  ['prd-jrh-001', 10],
  ['prd-tls-006', 7],
  ['prd-tls-004', 7],
  ['prd-tls-002', 7],
] as const;

const augustPromoProducts = [
  ['prd-prs-003', 9],
  ['prd-prs-011', 19],
  ['prd-prs-009', 19],
  ['prd-jrh-007', 9],
  ['prd-jrh-001', 9],
  ['prd-jrh-002', 19],
  ['prd-tls-001', 9],
  ['prd-tls-002', 9],
] as const;

const septemberPromoProducts = [
  ['prd-prs-003', 9],
  ['prd-prs-011', 19],
  ['prd-prs-009', 19],
  ['prd-jrh-007', 9],
  ['prd-jrh-001', 9],
  ['prd-jrh-002', 19],
  ['prd-tls-001', 9],
  ['prd-tls-002', 9],
] as const;

const octoberPromoProducts = [
  ['prd-prs-015', 10],
  ['prd-prs-004', 5],
  ['prd-prs-009', 20],
  ['prd-jrh-007', 10],
  ['prd-jrh-001', 10],
  ['prd-jrh-013', 20],
  ['prd-tls-001', 10],
  ['prd-tls-002', 10],
] as const;

test('promo Juli 2026 aktif sesuai daftar produk dan persen', () => {
  assert.equal(july2026ProductPromotions.length, julyPromoProducts.length);
  for (const [productId, percent] of julyPromoProducts) {
    const promo = getActiveProductPromotion(productId, new Date('2026-07-15T12:00:00+07:00'));
    assert.equal(promo?.percent, percent);
    assert.equal(promo?.label, `Promo Juli ${percent}%`);
  }
});

test('promo Agustus 2026 aktif sesuai daftar produk dan persen', () => {
  assert.equal(august2026ProductPromotions.length, augustPromoProducts.length);
  for (const [productId, percent] of augustPromoProducts) {
    const promo = getActiveProductPromotion(productId, new Date('2026-08-15T12:00:00+07:00'));
    assert.equal(promo?.percent, percent);
    assert.equal(promo?.label, `Promo Agustus ${percent}%`);
  }
});

test('promo September 2026 aktif sesuai daftar produk dan persen', () => {
  assert.equal(september2026ProductPromotions.length, septemberPromoProducts.length + 1);
  for (const [productId, percent] of septemberPromoProducts) {
    const promo = getActiveProductPromotion(productId, new Date('2026-09-15T12:00:00+07:00'));
    assert.equal(promo?.percent, percent);
    assert.equal(promo?.label, `Promo September ${percent}%`);
  }
});


test('promo Oktober 2026 aktif sesuai daftar produk dan persen', () => {
  assert.equal(october2026ProductPromotions.length, octoberPromoProducts.length);
  for (const [productId, percent] of octoberPromoProducts) {
    const promo = getActiveProductPromotion(productId, new Date('2026-10-15T12:00:00+07:00'));
    assert.equal(promo?.percent, percent);
    assert.equal(promo?.label, `Promo Oktober ${percent}%`);
  }
});

test('promo Oktober 2026 otomatis berakhir setelah Oktober', () => {
  const during = applyProductPromotion(100000, 'prd-prs-009', new Date('2026-10-15T12:00:00+07:00'));
  assert.equal(during.discountAmount, 20000);
  assert.equal(during.price, 80000);

  const after = applyProductPromotion(100000, 'prd-prs-009', new Date('2026-11-01T00:00:00+07:00'));
  assert.equal(after.discountAmount, 20000);
  assert.equal(after.promo?.label, 'Promo November 20%');

  const octoberOnly = applyProductPromotion(100000, 'prd-jrh-013', new Date('2026-11-01T00:00:00+07:00'));
  assert.equal(octoberOnly.discountAmount, 0);
  assert.equal(octoberOnly.promo, undefined);
});

const novemberPromoProducts = [
  ['prd-prs-015', 10],
  ['prd-dgs-017', 5],
  ['prd-prs-009', 20],
  ['prd-prs-003', 20],
  ['prd-jrh-001', 11],
  ['prd-tls-006', 11],
  ['prd-tls-001', 11],
  ['prd-tls-002', 11],
] as const;

const decemberPromoProducts = [
  ['prd-prs-015', 26],
  ['prd-prs-034', 5],
  ['prd-prs-009', 26],
  ['prd-prs-003', 26],
  ['prd-jrh-001', 12],
  ['prd-prs-035', 5],
  ['prd-tls-001', 12],
  ['prd-tls-002', 12],
  ['prd-prs-038', 12],
] as const;

test('promo November 2026 aktif sesuai daftar produk dan persen', () => {
  assert.equal(november2026ProductPromotions.length, novemberPromoProducts.length);
  for (const [productId, percent] of novemberPromoProducts) {
    const promo = getActiveProductPromotion(productId, new Date('2026-11-15T12:00:00+07:00'));
    assert.equal(promo?.percent, percent);
    assert.equal(promo?.label, `Promo November ${percent}%`);
  }
});

test('promo Desember 2026 aktif sesuai daftar produk dan persen', () => {
  assert.equal(december2026ProductPromotions.length, decemberPromoProducts.length);
  for (const [productId, percent] of decemberPromoProducts) {
    const promo = getActiveProductPromotion(productId, new Date('2026-12-15T12:00:00+07:00'));
    assert.equal(promo?.percent, percent);
    assert.equal(promo?.label, `Promo Desember ${percent}%`);
  }
});

test('promo Desember 2026 otomatis berakhir setelah Desember', () => {
  const during = applyProductPromotion(72000, 'prd-prs-038', new Date('2026-12-31T23:59:59+07:00'));
  assert.equal(during.discountAmount, 8640);
  assert.equal(during.price, 63360);

  const after = applyProductPromotion(72000, 'prd-prs-038', new Date('2027-01-01T00:00:00+07:00'));
  assert.equal(after.discountAmount, 0);
  assert.equal(after.promo, undefined);
});

test('promo Juli 2026 otomatis berakhir setelah Juli', () => {
  const duringPromo = applyProductPromotion(100000, 'prd-tls-010', new Date('2026-07-31T23:59:59+07:00'));
  assert.equal(duringPromo.price, 70000);
  assert.equal(duringPromo.discountAmount, 30000);

  const afterPromo = applyProductPromotion(100000, 'prd-tls-010', new Date('2026-08-01T00:00:00+07:00'));
  assert.equal(afterPromo.price, 100000);
  assert.equal(afterPromo.discountAmount, 0);
  assert.equal(afterPromo.promo, undefined);
});

test('promo Agustus 2026 otomatis berakhir setelah Agustus', () => {
  const during = applyProductPromotion(100000, 'prd-prs-009', new Date('2026-08-15T12:00:00+07:00'));
  assert.equal(during.discountAmount, 19000);
  assert.equal(during.price, 81000);

  const after = applyProductPromotion(100000, 'prd-prs-009', new Date('2026-09-01T00:00:00+07:00'));
  assert.equal(after.discountAmount, 19000);
  assert.equal(after.promo?.label, 'Promo September 19%');
});


test('promo September 2026 otomatis berakhir setelah September', () => {
  const during = applyProductPromotion(100000, 'prd-prs-011', new Date('2026-09-15T12:00:00+07:00'));
  assert.equal(during.discountAmount, 19000);
  assert.equal(during.price, 81000);

  const after = applyProductPromotion(100000, 'prd-prs-011', new Date('2026-10-01T00:00:00+07:00'));
  assert.equal(after.discountAmount, 0);
  assert.equal(after.promo, undefined);
});

test('promo Lele Marinasi September 2026 diskon tetap Rp5.000 untuk harga tier apa pun', () => {
  const distributor = applyProductPromotion(47000, 'prd-sfd-014', new Date('2026-09-15T12:00:00+07:00'));
  assert.equal(distributor.discountAmount, 5000);
  assert.equal(distributor.price, 42000);
  assert.equal(distributor.promo?.label, 'Promo September Rp5.000');

  const reseller = applyProductPromotion(52000, 'prd-sfd-014', new Date('2026-09-15T12:00:00+07:00'));
  assert.equal(reseller.discountAmount, 5000);
  assert.equal(reseller.price, 47000);

  const after = applyProductPromotion(47000, 'prd-sfd-014', new Date('2026-10-01T00:00:00+07:00'));
  assert.equal(after.discountAmount, 0);
  assert.equal(after.promo, undefined);
});
