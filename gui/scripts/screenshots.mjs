// Menjalankan UI BISA Desktop di Edge (headless) lalu menyimpan tangkapan layar
// tiap modul ke folder screenshots/. Jalankan: node scripts/screenshots.mjs
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const URL = process.env.BISA_URL ?? 'http://localhost:5173/';
const outDir = 'screenshots';
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(URL);
await page.waitForSelector('text=Masuk ke BISA Desktop');
await page.screenshot({ path: `${outDir}/01-login.png` });

// Langkah 1: login
await page.getByLabel('Email').fill('pakbudi@warung.id');
await page.getByLabel('Kata sandi').fill('rahasia123');
await page.getByRole('button', { name: 'Masuk', exact: true }).click();

// Langkah 2: pilih peran Owner
await page.waitForSelector('text=Pilih Peran');
await page.getByRole('button', { name: /Owner/i }).click();
await page.getByLabel('Nama Usaha').fill('Warung Bakso Berkah');
await page.getByLabel('PIN Approval Owner').fill('4821');
await page.screenshot({ path: `${outDir}/02-select-role.png` });
await page.getByRole('button', { name: 'Lanjut', exact: true }).click();

// Langkah 3: workspace
await page.waitForSelector('text=Input Tujuan & Live Monitor');
await page.screenshot({ path: `${outDir}/03-overview.png` });

const halaman = [
  ['Desktop Sync (.exe)', '04-desktop-sync'],
  ['Approval Gate', '05-approval-gate'],
  ['Audit Log', '06-audit-log'],
  ['Pengaturan Policy', '07-policy'],
];

for (const [label, file] of halaman) {
  await page.getByRole('button', { name: label }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/${file}.png` });
}

// Mode gelap untuk halaman Policy
await page.getByRole('button', { name: /mode gelap/i }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/08-policy-dark.png` });

// Pass kedua: masuk sebagai Staff untuk memverifikasi pembatasan RBAC
await page.getByRole('button', { name: /mode terang/i }).click();
const staffPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await staffPage.goto(URL);
await staffPage.getByLabel('Email').fill('rina@warung.id');
await staffPage.getByLabel('Kata sandi').fill('rahasia123');
await staffPage.getByRole('button', { name: 'Masuk', exact: true }).click();
await staffPage.waitForSelector('text=Pilih Peran');
await staffPage.getByRole('button', { name: /Staff/i }).click();
await staffPage.getByLabel('Kode Workspace Owner').fill('BISA-01');
await staffPage.getByLabel('Posisi Tugas').selectOption('Kasir Shift');
await staffPage.getByRole('button', { name: 'Lanjut', exact: true }).click();
await staffPage.waitForSelector('text=Input Tujuan & Live Monitor');
await staffPage.getByRole('button', { name: 'Approval Gate' }).click();
await staffPage.waitForTimeout(500);
await staffPage.screenshot({ path: `${outDir}/09-staff-approval-gate.png` });
await staffPage.getByRole('button', { name: 'Pengaturan Policy' }).click();
await staffPage.waitForTimeout(500);
await staffPage.screenshot({ path: `${outDir}/10-staff-policy.png` });
await staffPage.close();

await browser.close();
console.log('Screenshot tersimpan di', outDir);
