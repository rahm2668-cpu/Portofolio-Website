# DESIGN.md — Rahmawan Personal Portfolio

Panduan sistem desain untuk web portofolio **Rahmawan** dengan pendekatan **Modern Hotelier & Editorial Minimalism**—bersih, segar, elegan, dan profesional tanpa elemen foto properti maupun logo brand pihak ketiga.

---

## 1. Arah Visual & Prinsip Desain
- **Clean & Fresh:** Ruang kosong (*whitespace*) yang lega dengan latar putih hangat yang cerah.
- **Refined Hotelier Touch:** Sentuhan kemewahan modern melalui kombinasi tipografi serif editorial, biru navy pekat, dan garis aksen emas tipis (*champagne gold*).
- **Zero Brand Clutter:** Tidak menggunakan logo perusahaan, watermark, atau foto gedung/properti hotel. Fokus penuh pada identitas personal dan karya.
- **Tactile Centerpiece:** ID card menggantung di sisi kanan *hero section* menjadi fokus visual utama yang berinteraksi halus dengan gerakan.

---

## 2. Palet Warna (Color System)

| Token | Nama Warna | Hex | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--bg-primary` | Warm Alabaster | `#FDFBF7` | Latar belakang utama halaman |
| `--bg-surface` | Pure White | `#FFFFFF` | Permukaan kartu (*Selected Work*), latar foto ID card |
| `--bg-subtle` | Soft Linen | `#F5F2EB` | Latar kotak bingkai ID card & aksen permukaan halus |
| `--brand-navy` | Deep Navy | `#0F243E` | Teks utama, tombol primer, warna dominan ID card & lanyard |
| `--brand-navy-hover` | Midnight Navy | `#193558` | State hover tombol primer |
| `--brand-gold` | Champagne Gold | `#C5A25D` | Garis aksen tipis, eyebrow text, nomor urut (`01`, `02`), sudut bingkai |
| `--text-primary` | Deep Navy | `#0F243E` | Heading utama & judul kartu |
| `--text-secondary` | Slate Charcoal | `#4A5568` | Paragraf deskripsi & subjudul |
| `--text-muted` | Warm Gray | `#718096` | Metadata, tag keahlian, label kecil |
| `--border-subtle` | Hairline Sand | `#E8E3D9` | Garis pemisah header, border tombol sekunder, border kartu |

---

## 3. Tipografi (Typography)

### Font Families
- **Display / Editorial Serif:** `'Playfair Display', Georgia, serif` (untuk nama utama **"Rahmawan"** dan judul section besar).
- **UI & Body Sans-Serif:** `'Plus Jakarta Sans', 'Inter', sans-serif` (untuk navigasi, subjudul, paragraf, tombol, dan metadata).

### Type Scale
| Elemen | Font | Size (Desktop) | Weight | Line Height | Letter Spacing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Brand Wordmark | Sans-Serif | `18px` | `700` | `1.2` | `0.12em` (Uppercase) |
| Eyebrow Label | Sans-Serif | `12px` | `600` | `1.4` | `0.14em` (Uppercase) |
| Hero Name (H1) | Serif | `64px – 76px` | `700` | `1.05` | `-0.02em` |
| Hero Subtitle | Sans-Serif | `20px – 22px` | `500` | `1.4` | `-0.01em` |
| Body Copy | Sans-Serif | `15px – 16px` | `400` | `1.7` | `0` |
| Card Title (H3) | Sans-Serif | `18px` | `600` | `1.3` | `-0.01em` |
| Button / Nav | Sans-Serif | `14px` | `500` | `1` | `0.01em` |

---

## 4. Tata Letak & Grid (Layout System)
- **Max Container Width:** `1200px` – `1280px` (terpusat dengan padding horizontal `24px` di mobile, `48px` di tablet, dan `64px` di desktop).
- **Header Height:** `80px`.
- **Hero Grid:** 12 kolom (`7` kolom kiri untuk konten teks, `5` kolom kanan untuk visual ID card). Di mobile menumpuk vertikal (teks di atas atau ID card di atas dengan skala proporsional).
- **Section Spacing:** `96px` – `120px` antar section di desktop (`64px` di mobile).
- **Border Radius:**
  - Tombol (*Pill*): `9999px`
  - Kartu Proyek: `16px`
  - ID Card: `14px`

---

## 5. Spesifikasi Komponen

### A. Header (Transparent Navigation)
- **Background:** Transparan (`background: transparent`) saat di puncak halaman; dapat berubah menjadi `rgba(253, 251, 247, 0.85)` dengan `backdrop-filter: blur(12px)` saat di-scroll.
- **Border Bawah:** `1px solid var(--border-subtle)`.
- **Struktur:**
  - **Kiri:** Wordmark `RAHMAWAN` dengan titik aksen emas (`•`) di kanan atas/samping.
  - **Tengah:** Link navigasi (`About`, `Experience`, `Work`, `Contact`) dengan jarak `32px`.
  - **Kanan:** Tombol CTA pill `Get in Touch` (`bg: --brand-navy`, `text: #FFFFFF`).

### B. Hero Section
- **Kolom Kiri:**
  1. **Eyebrow:** Garis horizontal emas `24px` + teks `HOSPITALITY & PEOPLE OPERATIONS`.
  2. **H1:** `Rahmawan` (Serif besar, Deep Navy).
  3. **Subjudul:** `People, Service Standards & Digital HR Workflows`.
  4. **Deskripsi:** 2–3 baris ringkas mengenai nilai yang ditawarkan.
  5. **Action Group:**
     - Primer: `Explore Work` (Pill, solid Navy).
     - Sekunder: `Download CV` (Pill, transparan, border `1px solid --border-subtle`, teks Navy).
  6. **Capability Bar:** Daftar ringkas dipisahkan garis vertikal tipis (`People Operations | HRIS & Admin | Hospitality Systems`).
- **Kolom Kanan (ID Card Centerpiece):**
  - Bingkai kotak lembut (`--bg-subtle`) dengan 4 sudut siku emas tipis (*corner brackets*, `1px solid --brand-gold`).
  - Lanyard biru navy muncul dari tepi atas (terintegrasi menembus area header secara halus dengan klip logam perak).
  - ID Card utama (foto potret berlatar putih, bagian bawah biru navy dengan garis lengkung emas tipis dan nama `Rahmawan`) + kartu polos biru navy miring di belakangnya.

### C. Selected Work Section
- **Header Section:** Label `SELECTED WORK` warna emas di kiri diikuti garis horizontal tipis (`1px solid --brand-gold`, opacity `40%`) memanjang ke kanan.
- **Grid Kartu:** 3 kolom sejajar (`gap: 24px`).
- **Struktur Kartu:**
  - Latar `#FFFFFF`, border `1px solid --border-subtle`, bayangan sangat lembut (`0 10px 30px rgba(15, 36, 62, 0.04)`).
  - Nomor urut (`01`, `02`, `03`) warna `--brand-gold`.
  - Judul proyek (`HRIS & Shift Operations`, `Talent & Onboarding`, `Payroll & Attendance`).
  - Area preview UI bersih bergaya *wireframe/mockup* minimalis di bagian bawah kartu.

---

## 6. Motion & Interaksi
- **ID Card Entrance:** Kartu masuk dengan efek jatuh lembut dari atas lalu berayun pelan (*pendulum damping*) menggunakan kurva *spring physics*.
- **ID Card Hover:** Saat kursor diarahkan ke area ID card, kartu miring halus (`rotate: ±2deg`) mengikuti arah kursor.
- **Button & Card Hover:**
  - Tombol naik `1px` dengan transisi `200ms ease-out`.
  - Kartu proyek naik `4px` dengan border berubah halus menjadi `rgba(197, 162, 93, 0.5)`.

---

## 7. Do's & Don'ts
- **Do:** Pertahankan rasio ruang kosong yang tinggi agar terasa seperti majalah editorial dan layanan *hospitality* kelas atas.
- **Do:** Gunakan warna emas hanya sebagai aksen tipis (garis, angka, titik)—bukan sebagai warna latar blok besar.
- **Don't:** Jangan menambahkan logo hotel, ikon bintang berlebihan, atau foto stok gedung/lobi.
- **Don't:** Jangan menggunakan bayangan hitam pekat; selalu gunakan tint biru navy dengan opacity rendah (`0.04`–`0.08`).
