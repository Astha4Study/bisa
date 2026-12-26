// Menjalankan UI BISA Desktop di Edge (headless) lalu menyimpan tangkapan layar
// tiap fitur ke folder screenshots/. Jalankan: node scripts/screenshots.mjs
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const URL = process.env.BISA_URL ?? 'http://localhost:5173/';
const outDir = 'screenshots';
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(URL);

// 01 — halaman utama: chat (tamu, tanpa login)
await page.waitForSelector('text=Ada yang bisa BISA bantu?');
await page.screenshot({ path: `${outDir}/01-chat-home.png` });

// 02 — percakapan chat (kirim pesan sungguhan)
await page.getByLabel('Tulis pesan').fill('Cek anomali penjualan hari ini');
await page.getByRole('button', { name: 'Kirim pesan' }).click();
await page.waitForSelector('text=Saya sudah menerima instruksi');
await page.screenshot({ path: `${outDir}/02-chat-conversation.png` });

// 03 — riwayat chat di sidebar
await page.getByRole('button', { name: /Audit faktur jatuh tempo minggu ini/i }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/03-chat-history.png` });

// 04–08 — semua interface dapat dibuka tamu lewat sidebar
const halamanTamu = [
  ['Overview & Usage', '04-overview'],
  ['Kasir POS', '05-kasir-pos'],
  ['Desktop Sync (.exe)', '06-desktop-sync'],
  ['Approval Gate', '07-approval-gate-guest'],
  ['Audit Log', '08-audit-log'],
  ['Pengaturan Policy', '09-policy'],
];

for (const [label, file] of halamanTamu) {
  await page.getByRole('button', { name: label }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/${file}.png` });
}

// 10 — mode gelap halaman Policy
await page.getByRole('button', { name: /mode gelap/i }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/10-policy-dark.png` });
await page.getByRole('button', { name: /mode terang/i }).click();

// 11 — layar login opsional (tombol Masuk)
await page.getByRole('button', { name: 'Masuk', exact: true }).first().click();
await page.waitForSelector('text=Masuk ke BISA Desktop');
await page.screenshot({ path: `${outDir}/11-login.png` });

// 12 — pilih peran setelah login
await page.getByLabel('Email').fill('pakbudi@warung.id');
await page.getByLabel('Kata sandi').fill('rahasia123');
await page.getByRole('button', { name: 'Masuk', exact: true }).click();
await page.waitForSelector('text=Pilih Peran');
await page.getByRole('button', { name: /Owner/i }).click();
await page.getByLabel('Nama Usaha').fill('Warung Bakso Berkah');
await page.getByLabel('PIN Approval Owner').fill('4821');
await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
await page.waitForSelector('text=Ada yang bisa BISA bantu?');
await page.screenshot({ path: `${outDir}/12-pilih-peran-owner.png` });

// 13 — Owner di Approval Gate (dapat memutuskan)
await page.getByRole('button', { name: 'Approval Gate' }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${outDir}/13-owner-approval-gate.png` });

// 14 — kedua: masuk sebagai Staff, memverifikasi RBAC
const staffPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await staffPage.goto(URL);
await staffPage.waitForSelector('text=Ada yang bisa BISA bantu?');
await staffPage.getByRole('button', { name: 'Masuk', exact: true }).click();
await staffPage.getByLabel('Email').fill('rina@warung.id');
await staffPage.getByLabel('Kata sandi').fill('rahasia123');
await staffPage.getByRole('button', { name: 'Masuk', exact: true }).click();
await staffPage.waitForSelector('text=Pilih Peran');
await staffPage.getByRole('button', { name: /Staff/i }).click();
await staffPage.getByLabel('Kode Workspace Owner').fill('BISA-01');
await staffPage.getByLabel('Posisi Tugas').selectOption('Kasir Shift');
await staffPage.getByRole('button', { name: 'Lanjut', exact: true }).click();
await staffPage.waitForSelector('text=Ada yang bisa BISA bantu?');
await staffPage.getByRole('button', { name: 'Approval Gate' }).click();
await staffPage.waitForTimeout(500);
await staffPage.screenshot({ path: `${outDir}/14-staff-approval-gate.png` });
await staffPage.getByRole('button', { name: 'Pengaturan Policy' }).click();
await staffPage.waitForTimeout(500);
await staffPage.screenshot({ path: `${outDir}/15-staff-policy.png` });
await staffPage.close();

await browser.close();
console.log('Screenshot tersimpan di', outDir);
