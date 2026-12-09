<div align="right">

[English](README.md) · **Bahasa Indonesia**

</div>

# Arsipin: persuratan, disposisi, dan kearsipan dengan tanda tangan elektronik

[![Vue.js](https://img.shields.io/badge/Vue.js-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white)](#tech-stack)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=flat-square&logo=springboot&logoColor=white)](#tech-stack)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](#tech-stack)
[![MinIO](https://img.shields.io/badge/MinIO-C72E49?style=flat-square&logo=minio&logoColor=white)](#tech-stack)

Arsipin adalah sistem persuratan dan kearsipan untuk satu instansi: surat masuk dan keluar, disposisi berjenjang, tanda tangan elektronik, dan arsip dengan masa retensi. Surat dicatat dan dipindai, nomor dibuat otomatis, disposisi mengalir lewat alur bertingkat dengan tenggat, dokumen keluar ditandatangani elektronik dengan QR verifikasi, dan arsip dikelola menurut klasifikasi dan retensi.

**Bentuk produk:** aplikasi web perkantoran berbasis Java yang dipakai di laptop dalam satu instansi, dengan paket dokumentasi skripsi lengkap. Dibuat untuk satu instansi atau satu sidang skripsi, bukan layanan bersama untuk banyak instansi.

## Daftar isi

- [Latar belakang](#latar-belakang)
- [Peran dan hak akses](#peran-dan-hak-akses)
- [Fitur](#fitur)
- [Manfaat](#manfaat)
- [Referensi desain](#referensi-desain)
- [Arsitektur](#arsitektur)
- [Tech stack](#tech-stack)
- [Model data](#model-data)
- [Alur utama](#alur-utama)
- [Keamanan dan keandalan](#keamanan-dan-keandalan)
- [Pengujian](#pengujian)
- [Fase pengembangan](#fase-pengembangan)
- [Penyesuaian](#penyesuaian)
- [Status](#status)
- [Memulai](#memulai)
- [Penulis](#penulis)

## Latar belakang

Mahasiswa butuh aplikasi yang cukup kaya untuk dirancang, dibangun, dan diuji. Instansi kecil mencatat surat dengan tangan: nomor surat bisa kembar, disposisi tak terlacak, dan arsip sulit dicari atau tak ada yang tahu kapan boleh dimusnahkan.

Persuratan punya alur berjenjang, aturan penomoran, kebutuhan keaslian dokumen, dan aturan retensi, yang menjadi bahan kaya untuk bab perancangan, implementasi, dan pengujian. Bagian sulitnya bukan formulirnya, melainkan aturan di sekitarnya: nomor tidak boleh terbit dua kali, dokumen bertanda tangan tidak boleh berubah diam-diam, surat rahasia harus tetap tak terlihat oleh orang yang tidak berkepentingan, dan arsip tidak boleh dimusnahkan sebelum masa retensinya habis.

## Peran dan hak akses

Satu instansi per instalasi, bukan multi-tenant. Peran adalah kontrol akses di dalam satu instansi dan diperiksa di server. Menyembunyikan menu di aplikasi tidak pernah menjadi kontrolnya. Tingkat kerahasiaan surat dan unit kerjanya mempersempit lagi apa yang bisa dilihat suatu peran.

| Peran | Siapa | Boleh | Tidak boleh |
| --- | --- | --- | --- |
| **Admin** | Administrator sistem instansi | Mengelola pengguna, peran, unit kerja, klasifikasi, jenis surat, format nomor, templat, jadwal retensi, dan pengaturan; membuka kunci pengguna; menjalankan dan memulihkan cadangan; membaca log audit | Membaca surat rahasia kecuali juga menjadi penerima surat itu; menandatangani surat; mengubah atau menghapus log audit |
| **Pimpinan** | Pimpinan instansi dan kepala unit kerja | Membaca surat untuk unitnya, memberi disposisi, menyetujui dan menandatangani surat keluar dalam kewenangannya, melihat dasbor unitnya | Mengubah data induk, mengubah penomoran, mengubah surat yang sudah ditandatangani, memusnahkan arsip |
| **Sekretaris** | Petugas tata usaha dan arsip | Mencatat surat masuk, memindai dan melampirkan berkas, menyusun dan menomori surat keluar, meneruskan disposisi, mengirim surat, mengelola arsip, peminjaman, dan berita acara pemusnahan | Menandatangani surat, menyetujui usulan pemusnahan, mengubah jadwal retensi, membaca surat rahasia yang bukan ditujukan kepadanya |
| **Staf** | Pegawai penerima disposisi | Membaca surat dalam disposisi yang ditujukan kepadanya, menindaklanjuti, meneruskan dalam kewenangannya, menyusun draf surat keluar untuk unitnya, mencari arsip sebatas yang boleh dilihat | Menomori surat, menandatangani, melihat surat di luar disposisi dan unitnya, melihat log audit |
| **Pemeriksa publik** (tanpa login) | Siapa pun yang memegang dokumen bertanda tangan | Membuka halaman verifikasi di balik kode QR dan melihat apakah dokumen asli | Melihat isi surat, lampiran, atau data internal; halaman hanya menampilkan nomor, tanggal, nama dan jabatan penanda tangan, serta hasil sah atau tidak sah |

Aksi sensitif (menandatangani, merevisi surat bertanda tangan, mengubah tingkat kerahasiaan surat, membuka kunci pengguna, menyetujui pemusnahan, mengubah jadwal retensi) selalu masuk log audit dengan siapa, apa, mengapa, dan kapan.

## Fitur

**Surat masuk**
- Pencatatan dengan pengirim, nomor dan tanggal surat sesuai yang tertulis dari pengirim, perihal, tanggal diterima, jenis surat, kode klasifikasi, saluran penerimaan (pos, kurir, antar langsung, email), dan jumlah lembar lampiran.
- Tiap surat masuk mendapat nomor agenda per tahun, diberikan secara atomik; nomor dari pengirim disimpan di kolom terpisah, dan dugaan duplikat (pengirim, nomor, dan tanggal sama) ditandai sebelum disimpan.
- Sifat: biasa, penting, atau rahasia, ditambah penanda urgensi (biasa, segera, sangat segera). Surat rahasia disembunyikan dari daftar bagi siapa pun yang bukan penerimanya.
- Pemindaian dan lampiran (PDF dan gambar umum). Setiap berkas diperiksa ukuran, jenis, dan virusnya sebelum disimpan; berkas yang ditolak tidak pernah masuk penyimpanan dan alasannya ditampilkan ke pengguna.
- Surat dapat menjadi balasan atau tindak lanjut surat lain; rangkaiannya ditampilkan bersama.

**Surat keluar**
- Penyusunan dari templat per jenis surat: surat dinas, nota dinas, surat edaran, surat tugas, undangan. Kolom seperti nomor, tanggal, tujuan, tembusan, dan penanda tangan terisi otomatis.
- Draf bisa punya beberapa penyunting; ada tahap telaah oleh kepala unit, lalu persetujuan, lalu penandatanganan. Penelaah yang menolak draf wajib memberi alasan dan draf kembali ke penyusunnya.
- Hasilnya PDF dari templat Word, sehingga staf dapat mengubah templat tanpa pengembang. Tata letak PDF diperiksa terhadap templat sebelum dirilis; konversi yang gagal membiarkan draf utuh dan melaporkan galatnya.
- Tembusan dan lampiran dicantumkan pada surat dan PDF-nya.
- Nomor baru dipesan saat surat disetujui, tidak saat draf dibuat, sehingga draf yang ditinggalkan tidak menghabiskan nomor.

**Penomoran**
- Format yang dapat diatur, misalnya `{jenis}/{urut}/{unit}/{bulan romawi}/{tahun}`, dengan urutan terpisah per jenis surat, unit kerja, dan tahun.
- Pemberian atomik di basis data: dua sekretaris yang menomori pada saat yang sama tidak pernah mendapat nomor yang sama, dan transaksi yang dibatalkan tidak meninggalkan celah. Nomor yang sudah terbit lalu ditarik disimpan sebagai *dibatalkan* dengan alasan, sehingga celah selalu dapat dijelaskan.
- Tahun baru memulai urutan baru dari satu; surat bertanggal mundur mengambil nomor berikutnya dengan catatan, tidak pernah nomor yang sudah terbit.

**Tanda tangan elektronik**
- Gambar tanda tangan penanda tangan, waktu penandatanganan, dan hash SHA-256 dari PDF akhir dibubuhkan pada dokumen, dengan kode QR yang membuka halaman verifikasi publik.
- Ini tanda tangan internal tanpa sertifikat: membuktikan keutuhan dan asal dokumen di dalam instansi, bukan tanda tangan tersertifikasi dari penyelenggara sertifikasi. Apakah instansi butuh tanda tangan tersertifikasi adalah pertanyaan terbuka untuk pemilik.
- Dokumen yang sudah ditandatangani terkunci. Koreksi berupa revisi bernomor yang merujuk surat asli; surat asli tetap ada dan ditandai *digantikan*, dan QR-nya lalu menampilkan "digantikan revisi".
- Penandatanganan meminta kata sandi penanda tangan lagi; lima kali salah mengunci fungsi tanda tangan pengguna itu untuk sementara dan memberi tahu admin.
- Halaman verifikasi menghitung ulang hash dari penyimpanan, sehingga berkas yang diubah di penyimpanan dilaporkan tidak sah.

**Disposisi**
- Disposisi adalah instruksi pada sebuah surat, dikirim ke satu atau lebih penerima dengan teks instruksi, prioritas, dan tenggat. Alurnya bisa serial (satu per satu) atau paralel (serentak).
- Penerima menandai disposisi dibaca, diproses, atau selesai dengan catatan; pengirim melihat kemajuan per penerima.
- Pendelegasian dan penerusan ke bawahan, hanya dalam kewenangan penerima. Rantai siapa meneruskan ke siapa tetap tersimpan.
- Eskalasi otomatis: pengingat sebelum tenggat, dan setelah tenggat lewat, pemberitahuan eskalasi ke pengirim dan atasan penerima. Eskalasi tidak pernah mengganti penerima dengan sendirinya.
- Pengalihan saat penerima nonaktif atau cuti: sistem mengusulkan pengganti yang diatur di profil, dan bila tidak ada, disposisi dikembalikan ke sekretaris.
- Disposisi tidak bisa ditutup selama cabang paralel masih terbuka; menutupnya butuh semua penerima selesai atau pembatalan eksplisit dengan alasan.

**Kearsipan**
- Skema klasifikasi (kode, nama, induk) dan jadwal retensi: masa retensi aktif dan inaktif serta nasib akhir (musnah atau permanen) untuk tiap klasifikasi.
- Saat surat selesai ia masuk arsip aktif; saat masa aktif berakhir menjadi inaktif; di akhir masa inaktif ditandai perlu ditinjau. Tidak ada yang dimusnahkan otomatis.
- Pemusnahan butuh usulan sekretaris, persetujuan pimpinan, dan berita acara yang mendaftar tiap item; arsip permanen tidak bisa diusulkan musnah. Penanda penahanan hukum memblokir pemusnahan sebuah item.
- Peminjaman arsip fisik: peminjam, tanggal, tenggat, status (dipinjam, kembali, terlambat), dan pengingat.
- Pencarian teks penuh atas perihal, pengirim, nomor, catatan, dan teks hasil ekstraksi lampiran pindaian (OCR); hasilnya mengikuti aturan visibilitas pengguna, sehingga surat rahasia tidak pernah muncul di hasil orang lain.
- OCR berjalan di latar belakang; OCR yang gagal tidak menghalangi surat, dan berkasnya dapat dicoba ulang.

**Administrasi dan keamanan**
- Pengguna, peran, unit kerja, dan pengaturan pengganti. Tingkat kerahasiaan surat membatasi siapa yang bisa melihatnya, diperiksa di server.
- Log audit berantai: tiap entri menyimpan hash entri sebelumnya, sehingga menghapus atau mengubah entri memutus rantai dan terdeteksi oleh pekerjaan verifikasi.
- Notifikasi email dan dalam aplikasi untuk surat baru, disposisi, tenggat, eskalasi, dan peminjaman; email dapat dimatikan lewat konfigurasi.
- Laporan dan ekspor: buku agenda surat masuk dan keluar per periode, penyelesaian dan keterlambatan disposisi per unit, arsip yang perlu ditinjau, peminjaman yang belum kembali; CSV dan PDF.
- Impor daftar surat yang sudah ada dari CSV dengan pratinjau, validasi per baris, dan laporan baris gagal; impor ulang tidak menggandakan surat.

**Paket dokumentasi skripsi:** spesifikasi kebutuhan, ERD, use case, diagram alir data, rancangan antarmuka, dan kasus uji.

## Manfaat

**Bagi mahasiswa (penulis skripsi):** aplikasi yang substansial dengan dokumentasi lengkap yang siap dipertahankan.

**Bagi instansi:** surat terlacak, dokumen keluar dapat diverifikasi keasliannya, disposisi tidak hilang, dan arsip dikelola menurut aturan.

**Bagi pengguna akhir:** staf melihat apa yang diminta darinya dan sampai kapan; pimpinan melihat apa yang tersendat.

## Referensi desain

Acuan gaya, bukan untuk disalin persis. Gambar ada di `../../refrensi-design/`.

- `web/dashboard/dashboard-xorba-project-management.png`: navigasi atas berbentuk pil (Overview, Projects, Calendar), sidebar ruang kerja yang bisa dilipat, tab tampilan (List, Board, Timeline, Calendar, Analytics), dan tabel tugas per kelompok dengan kolom status berlencana, penanggung jawab beravatar, tenggat, dan jumlah subtugas. Aksen indigo di atas latar putih bersih.
- Dipakai pada daftar surat dan disposisi: kelompok per unit kerja, kolom status (draf, disposisi, selesai) berlencana, penerima disposisi beravatar, tenggat, tombol utama "Surat" di kanan atas, dan tab tampilan daftar, papan, dan kalender.

## Arsitektur

```mermaid
flowchart LR
    A["Vue 3 + PrimeVue"] --> B["Spring Boot"]
    B --> C[("PostgreSQL<br/>nomor, surat, disposisi, audit berantai")]
    B --> D["MinIO<br/>lampiran, PDF"]
    B --> E["LibreOffice<br/>templat ke PDF"]
    B --> F["Tesseract, ClamAV<br/>lampiran"]
    B --> G["Adaptor email"]
    H["Halaman verifikasi publik<br/>dari kode QR"] --> B
```

## Tech stack

Pemakainya staf instansi di laptop, dan seorang mahasiswa yang harus menjelaskan arsitektur kepada penguji. Java memberi struktur berlapis yang mudah dijelaskan dan cocok untuk aplikasi dokumen yang ketat.

| Lapisan | Teknologi | Alasan |
| --- | --- | --- |
| Pengguna dan perangkat | Staf dan pimpinan: laptop | Pekerjaan administrasi dilakukan di desktop. |
| UI | Vue 3 dengan PrimeVue | Komponen tabel dan formulir yang lengkap untuk aplikasi perkantoran. |
| Backend | Java 21 dengan Spring Boot 3 | Arsitektur berlapis yang matang, transaksi, dan keamanan. |
| Basis data | PostgreSQL, satu basis data per pesanan | Urutan nomor atomik dan pencarian teks penuh bawaan. Bukan multi-tenant. |
| Migrasi skema | Flyway | Perubahan skema tercatat dan dapat diulang. |
| Dokumen | Templat Word dan LibreOffice headless | Staf mudah mengubah templat; keluaran PDF. |
| OCR | Tesseract | Lampiran pindaian menjadi dapat dicari. |
| Pindai virus | ClamAV | Lampiran diperiksa sebelum disimpan. |
| Berkas | MinIO (kompatibel S3) | Penyimpanan lampiran dan dokumen. |
| Integrasi | Email lewat adaptor | Dapat dimatikan lewat konfigurasi. |

Versi pada kerangka: Spring Boot 3.5.16 dengan target Java 21 (mesin pembuat kerangka memakai JDK 26, dikompilasi dengan `--release 21`), Maven 3.10 lewat wrapper, Vue 3.5 dengan PrimeVue 4, Vite dan Vitest. Spring Initializr tidak lagi menawarkan Spring Boot 3, jadi proyek dibuat lalu dikunci ke jalur 3.5 secara manual.

## Model data

Letter, Attachment, Classification, LetterType, WorkUnit, Employee, Role, Template, SequenceNumber, Disposition, DispositionRecipient, Signature, Archive, Retention, Loan, DestructionRecord, AuditLog.

Baru `AuditLog` yang ada di skema (migrasi `V1__baseline.sql`); sisanya masih rencana.

## Alur utama

- **Surat keluar:** `draf`, `ditelaah`, `disetujui` (nomor terbit), `ditandatangani` (terkunci), `dikirim`, `diarsipkan`. Cabang: `ditolak` kembali ke draf dengan alasan; koreksi setelah tanda tangan membuat `revisi` bernomor.
- **Surat masuk:** `tercatat`, `didisposisikan`, `ditindaklanjuti`, `selesai`, `diarsipkan`.
- **Disposisi:** `baru`, `dibaca`, `diproses`, `selesai`, dengan cabang `diteruskan` dan `dieskalasi`, serta `dibatalkan` dengan alasan.
- **Arsip:** `aktif`, `inaktif`, `perlu ditinjau`, lalu `dimusnahkan` (lewat usulan, persetujuan, dan berita acara) atau `permanen`; penahanan hukum memblokir pemusnahan.
- **Verifikasi:** pindai QR, server menghitung ulang hash PDF tersimpan, dan menjawab sah, digantikan revisi, atau tidak sah.
- **Penerimaan lampiran:** unggah, cek ukuran dan jenis, pindai virus, simpan, antrekan OCR; kegagalan di langkah mana pun menghentikan berkas dan memberi tahu pengguna alasannya.

## Keamanan dan keandalan

- Kerahasiaan surat dibatasi per peran dan per unit; diperiksa di server, termasuk hasil pencarian dan unduhan.
- Hash dokumen dan audit berantai membuktikan tidak ada perubahan diam-diam; pekerjaan terjadwal memverifikasi rantainya.
- Lampiran dipindai virus; batas ukuran dan jenis berkas berlaku; berkas disimpan dengan kunci yang dibangkitkan, bukan dengan nama unggahan.
- Kata sandi di-hash; penandatanganan meminta kata sandi lagi; kegagalan berulang mengunci dan memberi peringatan.
- Layanan pihak ketiga (email, OCR, pindai virus, konversi dokumen) berada di balik adaptor dan gagal tertutup: bila pemindai virus mati, unggahan ditolak, bukan diterima tanpa dipindai.
- Cadangan harian terenkripsi untuk basis data dan penyimpanan berkas, dan uji pemulihan.
- Rahasia hanya ada di `.env` pada server; repositori hanya memuat `.env.example` tanpa nilai.

## Pengujian

Tes unit untuk penomoran dan retensi; tes konkurensi untuk nomor surat; alur disposisi dan eskalasi; verifikasi QR termasuk berkas yang diubah; verifikasi rantai audit; keamanan akses lintas peran termasuk surat rahasia di hasil pencarian; kasus uji terdokumentasi untuk sidang.

Yang ada sekarang: satu tes backend yang memuat aplikasi di basis data dalam memori dengan migrasi dasar, memeriksa bahwa endpoint kesehatan publik dan semua yang lain butuh login; serta satu tes komponen frontend. Selain itu belum ada yang diuji.

## Fase pengembangan

1. Surat masuk dan keluar dengan penomoran.
2. Disposisi dan notifikasi.
3. Tanda tangan elektronik dan verifikasi QR.
4. Kearsipan, retensi, dan OCR.

## Penyesuaian

Nama instansi, logo, warna, klasifikasi dan jenis surat, format nomor, templat surat dan struktur unit kerja, jadwal retensi, tingkat kerahasiaan dan tenggat, lewat konfigurasi.

## Status

Kerangka proyek sudah terpasang dan berhasil dibangun: API Spring Boot (`backend/`) dan frontend Vue 3 + PrimeVue (`frontend/`) dengan tes awal yang lulus dan CI. Satu-satunya objek skema adalah tabel log audit. Fitur belum diimplementasikan.

## Memulai

### Prasyarat

- JDK 21 atau lebih baru (kerangka diuji di JDK 26 dengan target Java 21)
- Node.js 24+ dan npm
- PostgreSQL 16+ untuk menjalankan API (tidak perlu untuk tes, yang memakai basis data dalam memori)

### 1. Backend (API)

```bash
cd backend
./mvnw test                # teruji: 3 tes lulus
```

Untuk menjalankannya dengan PostgreSQL, buat basis data kosong dan isi `DB_URL`, `DB_USERNAME`, dan `DB_PASSWORD` (lihat `.env.example`), lalu:

```bash
cd backend
./mvnw spring-boot:run     # belum diuji di sini: mesin pembuat tidak punya PostgreSQL; cek kesehatan: /actuator/health
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173, /api diteruskan ke port 8080
```

Atur `API_PROXY_TARGET` untuk mengarahkan proxy pengembangan ke alamat API lain.

### Tes

```bash
cd backend && ./mvnw test
cd frontend && npm test && npm run build
```

### Penerapan dan layanan pendukung

Belum diuji. MinIO, ClamAV, Tesseract, dan LibreOffice headless dipasang manual di VPS, dan aplikasi dihubungkan ke sana lewat variabel di `.env.example`. Sajikan `frontend/dist` sebagai berkas statis dan jalankan API di belakang Nginx. Kontainerisasi dibuat manual di VPS dan bukan bagian repositori ini.

## Penulis

**Rizky Eka Haryadi**  
[GitHub](https://github.com/Rizky28eka) · [LinkedIn](https://www.linkedin.com/in/rizky28eka/) · [Portfolio](https://heyeka.io)
