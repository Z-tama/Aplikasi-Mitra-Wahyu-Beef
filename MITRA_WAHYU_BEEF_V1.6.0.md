# Aplikasi Mitra Wahyu Beef v1.6.0

## Ringkasan
Update promo produk periode Agustus 2026. Fokus menu produk saja; tidak menyenggol menu lain (order management, dashboard, invoice, leaderboard). Promo Juli 2026 tetap disimpan dan otomatis nonaktif setelah rangenya berakhir.

## Promo Agustus 2026 (produk)
Aktif 2026-08-01 00:00 → 2026-08-31 23:59 (+07:00), auto-expire.

| # | Produk | Product ID | Diskon |
|---|--------|-----------|--------|
| 1 | Babat Sapi Ungkep | prd-prs-003 | 8% |
| 2 | Bakso Sapi | prd-prs-004 | 8% |
| 3 | Hati Sapi Ungkep | prd-prs-009 | 18% |
| 4 | Kikil Sapi | prd-jrh-007 | 8% |
| 5 | Hati Sapi | prd-jrh-001 | 8% |
| 6 | Tulang Sapi / Beef Bone | prd-tls-006 | 8% |
| 7 | Iga Reguler / Spare Ribs | prd-tls-004 | 8% |
| 8 | Buntut Reg. / Oxtail | prd-tls-002 | 8% |

## Files changed
- `src/promotions.ts` — tambah `august2026ProductPromotions` + gabung ke `productPromotions`
- `src/promotions.test.ts` — test promo Agustus aktif + auto-expire
- `src/main.tsx` — label versi `Versi Aplikasi v1.6.0`
- `package.json` — version `1.6.0`

## Verifikasi
- `npm run typecheck` ✅
- `npm test` 17/17 ✅
- `npm run build` ✅
- Bundle `dist/assets/index-DKpDnNUv.js` berisi `Versi Aplikasi v1.6.0`, `Promo Agustus 8%`, `Promo Agustus 18%`
- CSS hash tidak berubah (tidak ada perubahan style)

## Catatan rollback
- Source-level: tag `aplikasi-mitra-wahyu-beef-v1.6.0`
- Cloudflare Pages: pilih deployment snapshot sebelumnya (`3d810f09` = v1.5.0)

## Sinkronisasi source dengan production (19 Des 2026)

Deploy production `2c3bdbc9` (13 Des 2026, "Deploy Beef Jerky and security hardening v1.6.0") dibuat dari commit `b5075d2` + perubahan lokal yang belum di-commit (`commit_dirty: true`). Perubahan frontend itu sekarang disimpan ke repo:

- `src/seed.ts` — produk baru **Beef Jerky** (`prd-prs-038`, `WB-PRS-038`, 50 GR; Distributor 55.000 / Agen 62.500 / Reseller 67.500 / Retail 72.000), deskripsi kosong, foto `/assets/products/custom/beef-jerky-50gr.png`
- `public/assets/products/custom/beef-jerky-50gr.png` — diunduh dari production
- `src/promotions.ts` — promo **November 2026** (8 produk) dan **Desember 2026** (9 produk, termasuk Beef Jerky 12%)
- `src/main.tsx` — label "Berlaku Desember 2026" dan catatan harga promo Desember
- `src/promotions.test.ts` — test November/Desember, ekspektasi Oktober→November disesuaikan

Verifikasi: `npm run build` menghasilkan `index-BJp3Xc_U.js`, `index-DxJiAqUf.css` dan `index.html` yang identik byte-per-byte dengan production, dan ke-70 file statis sama dengan manifest deployment.

**Belum tersinkron — backend Pages Functions.** API production tidak lagi mengirim header `Access-Control-Allow-Origin: *`, padahal `functions/api/v1/[[path]].ts` di repo masih mengirimnya. Artinya ada "security hardening" di backend yang source-nya hanya ada di workspace yang men-deploy (`/home/node/.openclaw/workspace/mitra-wahyu-beef-app`). Cloudflare tidak menyediakan unduhan source Functions, jadi file itu harus di-commit dari workspace tersebut. **Jangan deploy dari repo ini sebelum itu**, karena hardening backend akan hilang.
