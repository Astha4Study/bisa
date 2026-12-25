# Fitur BISA

- Login email & password dengan sesi bearer token dan logout.
- Login dan registrasi via Google OAuth.
- Login Google dari Tauri lewat browser lalu sesi dikirim ke desktop via deep link bisa://.
- Registrasi owner mandiri membuat workspace baru otomatis.
- Registrasi staff wajib memakai kode undangan dan email yang cocok.
- Staff dinonaktifkan langsung kehilangan akses, termasuk sesi yang masih aktif.
- RBAC bawaan: role owner dan staff dengan permission tersimpan di database.
- Owner membuat undangan staff berisi email dan izin (stok/transaksi/tagihan).
- Token undangan disimpan sebagai hash, berlaku 24 jam, dan sekali pakai.
- Link undangan bisa disalin dari halaman Undangan Staff.
- Halaman register undangan menampilkan form staff dengan email terkunci.
- Halaman Tugas Saya sebagai tujuan awal staff setelah mendaftar.
- CRUD user dan update profil usaha untuk owner.
- Seeder membuat akun owner@example.com dan staff@example.com dengan password password.
- Perintah migrate menjalankan file SQL di folder migrations dan mencatat schema_migrations.
- Owner dengan profil usaha belum lengkap diarahkan ke Onboarding (nama, jenis, alamat).
- Owner dengan profil lengkap masuk ke Beranda Owner setelah login.
- Staff aktif diarahkan ke halaman Tugas Saya setelah login; staff nonaktif ditolak.
