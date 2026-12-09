# AGENTS.md: Arsipin

Ikuti aturan di `../../AGENTS.md`. Berkas ini hanya memuat yang khusus untuk produk ini dan tidak boleh bertentangan dengan aturan root.

## Model

Satu pemesan per instalasi, bukan multi-tenant. Penyesuaian oleh pemesan lewat konfigurasi (nama, logo, warna, isi). Peran (admin, pimpinan, sekretaris, staf) dan tingkat kerahasiaan surat adalah kontrol akses dalam satu instansi, bukan pemisahan antar tenant.

## Struktur

- `backend/`: Spring Boot 3.5 (Java 21), Maven wrapper. Tes: `./mvnw test` (basis data H2 dalam memori, profil `test`).
- `frontend/`: Vue 3 + PrimeVue, Vite, Vitest. Tes: `npm test`, build: `npm run build`.
- Tanpa Docker. MinIO, ClamAV, Tesseract, LibreOffice dipasang manual di VPS.

## Aturan khusus produk

- Nomor surat diberikan atomik di basis data (urutan per jenis, unit, tahun); jangan menghitung nomor di kode aplikasi dengan `max()+1`.
- Surat yang sudah ditandatangani tidak boleh diubah; koreksi hanya lewat revisi bernomor.
- Pengecekan kerahasiaan surat dilakukan di server untuk daftar, pencarian, dan unduhan.
- Berkas lampiran dipindai virus sebelum disimpan; bila pemindai tidak tersedia, unggahan ditolak.
- Log audit berantai (hash entri sebelumnya) dan hanya bisa ditambah; jangan menulis kode yang mengubah atau menghapus entri.
- Migrasi skema hanya lewat Flyway; jangan mengubah migrasi yang sudah dipakai, buat migrasi baru.
- Tes tidak boleh bergantung pada PostgreSQL, MinIO, ClamAV, atau layanan lain yang harus dipasang; gunakan H2 atau adaptor tiruan.
- Spring Initializr tidak lagi menawarkan Spring Boot 3; versi dikunci manual di `backend/pom.xml` ke 3.5.x. Naik ke 4.x hanya atas persetujuan pemilik.

## Pertanyaan terbuka

- Apakah instansi memerlukan tanda tangan elektronik tersertifikasi dari penyelenggara sertifikasi? Rancangan saat ini memakai tanda tangan internal (hash dan QR) yang tidak tersertifikasi.
- Jadwal retensi arsip dan format nomor surat mana yang berlaku di instansi pemesan? Nilai awal belum ditetapkan dan harus berasal dari pemesan, bukan ditebak.
