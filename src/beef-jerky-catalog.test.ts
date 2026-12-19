import assert from 'node:assert/strict';
import test from 'node:test';
import { access } from 'node:fs/promises';
import { createSeedState, syncProductCatalogPrices } from './seed.ts';
import { applyProductPromotion, getActiveProductPromotion } from './promotions.ts';

const productId = 'prd-prs-038';

test('katalog memuat Beef Jerky aktif dengan harga normal per tier dan foto', async () => {
  const state = createSeedState();
  const product = state.products.find((item) => item.id === productId);

  assert.deepEqual(product, {
    id: productId,
    sku: 'WB-PRS-038',
    name: 'Beef Jerky',
    categoryId: 'cat-processed-meat',
    description: '',
    unit: '50 GR',
    imageUrl: '/assets/products/custom/beef-jerky-50gr.png',
    minimumOrderQty: 1,
    baseCost: 55_000,
    retailPrice: 72_000,
    isActive: true,
  });
  assert.equal(Object.hasOwn(product ?? {}, 'stock'), false);
  assert.equal(Object.hasOwn(product ?? {}, 'stockQty'), false);

  const tierPrices = Object.fromEntries(
    state.prices.filter((item) => item.productId === productId).map((item) => [item.tierId, item.price]),
  );
  assert.deepEqual(tierPrices, {
    'tier-distributor': 55_000,
    'tier-agen': 62_500,
    'tier-reseller': 67_500,
  });
  await access('public/assets/products/custom/beef-jerky-50gr.png');
});

test('sinkronisasi katalog menambahkan Beef Jerky ke state produksi existing tanpa menghapus data lain', () => {
  const existing = createSeedState();
  existing.products = existing.products.filter((item) => item.id !== productId);
  existing.prices = existing.prices.filter((item) => item.productId !== productId);
  const admin = existing.users[0];
  if (!admin) throw new Error('Fixture user tidak tersedia');
  admin.passwordHash = 'existing-hash-must-stay-identical';
  const existingUsers = structuredClone(existing.users);
  const existingOrders = structuredClone(existing.orders);

  syncProductCatalogPrices(existing);

  assert.ok(existing.products.some((item) => item.id === productId));
  assert.equal(existing.prices.filter((item) => item.productId === productId).length, 3);
  assert.deepEqual(existing.users, existingUsers);
  assert.deepEqual(existing.orders, existingOrders);
});

test('Beef Jerky mendapat diskon 12 persen sampai 31 Desember 2026 pukul 23.59 WIB', () => {
  const during = applyProductPromotion(55_000, productId, new Date('2026-12-31T23:59:59+07:00'));
  assert.equal(during.normalPrice, 55_000);
  assert.equal(during.discountAmount, 6_600);
  assert.equal(during.price, 48_400);
  assert.equal(during.promo?.percent, 12);
  assert.equal(during.promo?.endsAt, '2026-12-31T23:59:59+07:00');

  assert.equal(getActiveProductPromotion(productId, new Date('2027-01-01T00:00:00+07:00')), undefined);
});
