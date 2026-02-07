# Idea Tracker Web

## Deskripsi

Idea Tracker Web adalah aplikasi web sederhana untuk **mencatat, menyimpan, dan mengelola ide** secara online. Aplikasi ini dirancang agar pengguna dapat menyimpan ide pribadi dengan aman menggunakan sistem autentikasi, sehingga setiap ide hanya dapat diakses oleh pemilik akun.

Aplikasi ini cocok digunakan untuk pelajar, programmer, maupun siapa saja yang ingin mencatat ide, konsep, atau catatan singkat tanpa takut hilang.

---

## Fitur Utama

* 🔐 **Autentikasi Pengguna**

  * Login & Register menggunakan Email dan Password
  * Login menggunakan akun Google
* 👤 **Manajemen Profil**

  * Menampilkan nama atau email pengguna
  * Mengubah nama tampilan (display name)
* 💡 **Manajemen Ide**

  * Menambahkan ide baru
  * Menampilkan daftar ide milik pengguna
  * Data ide terpisah untuk setiap akun
* 🚪 **Logout Aman**

  * Data ide dibersihkan saat pengguna logout
* 🔔 **Notifikasi Interaktif**

  * Alert dan toast untuk status berhasil atau gagal

---

## Teknologi yang Digunakan

* **HTML** – Struktur halaman web
* **CSS** – Tampilan dan desain antarmuka
* **JavaScript (ES Module)** – Logika aplikasi
* **Firebase**

  * Firebase Authentication (Email & Google Login)
  * Firebase sebagai backend autentikasi

---

## Struktur File

```
  ├── index.html      # Halaman utama aplikasi
  ├── style.css       # Styling dan tampilan UI
  ├── main.js         # Logika utama aplikasi & manajemen ide
  ├── auth.js         # Autentikasi Firebase (login, register, logout)
  └── README.md       # Dokumentasi aplikasi
```

---

## Cara Kerja Aplikasi

1. Pengguna membuka website
2. Pengguna melakukan **login atau registrasi**
3. Setelah berhasil login:

   * Halaman autentikasi disembunyikan
   * Konten utama aplikasi ditampilkan
   * Ide-ide pengguna dimuat
4. Pengguna dapat menambahkan dan melihat ide
5. Saat logout:

   * Pengguna keluar dari akun
   * Data ide dibersihkan dari tampilan

---

## Kegunaan Aplikasi

* Menyimpan ide secara online
* Menghindari lupa ide penting
* Media latihan penggunaan Firebase Authentication
* Contoh implementasi web modern tanpa backend server manual

---

## Catatan

* Aplikasi ini membutuhkan koneksi internet karena menggunakan Firebase
* Konfigurasi Firebase sudah ditanam langsung di dalam kode

---

## Penutup

Idea Tracker Web adalah proyek web sederhana namun fungsional yang menggabungkan autentikasi modern dan manajemen data pengguna. Cocok sebagai proyek pembelajaran maupun aplikasi pribadi.

---

Dibuat dengan ❤️ untuk belajar dan produktivitas.
