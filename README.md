<h1 align="center">
  <a href="https://github.com/LannCodex">
    <img src="https://readme-typing-svg.herokuapp.com?font=Fira+Code&weight=700&size=35&pause=1000&color=E60023&center=true&vCenter=true&width=800&lines=Pinterest+Video+Downloader;Bypass+Anti-Bot+Protection;Pure+JS+Scraper+%26+REST+API" alt="Typing SVG" />
  </a>
</h1>

<p align="center">
  <a href="https://github.com/LannCodex">
    <img src="https://img.shields.io/badge/Made%20by-LannCodex-E60023?style=for-the-badge&logo=github&logoColor=white" alt="Made by LannCodex">
  </a>
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js">
</p>

<p align="center">
  <em>Sebuah alat super cepat dan ringan untuk mendownload video Pinterest (Resolusi HD/HEVC) dengan menembus proteksi anti-bot hanya bermodalkan trik Server-Side Rendering (Googlebot). Tanpa Puppeteer, tanpa 3rd-party API berbayar!</em>
</p>

<hr>

## ✨ Fitur Unggulan

- 🚀 **Bypass Anti-Bot** - Mendapatkan link MP4 langsung dari server asli Pinterest (Bypass Next.js CSR Protection).
- 🚫 **No Puppeteer** - 100% menggunakan `fetch` native, sangat ringan dan cepat.
- 🔪 **Swiss-Army Knife** - 1 Script dengan 3 mode (Interactive CLI, Silent JSON, REST API).
- 📺 **Multi Resolusi** - Menarik semua resolusi yang tersedia (720p HD, hingga varian Apple HEVC/H.265).
- ⚡ **REST API Ready** - Sudah terintegrasi dengan Express & CORS untuk langsung ditembak dari Frontend.

---

## 🛠️ Instalasi

Pastikan kamu sudah menginstall [Node.js](https://nodejs.org/) di komputermu.

1. Clone atau download repository ini.
2. Buka terminal di folder ini.
3. Install dependencies:
   ```bash
   npm install express cors
   ```

---

## 🔥 Cara Penggunaan

Script ini dirancang menjadi **3 Mode** sekaligus. Tinggal pilih sesuai kebutuhanmu!

### Mode 1: CLI Interaktif (Minta Input)
Jalankan script tanpa argumen untuk masuk ke mode tanya-jawab.
```bash
node pin.js
```
*Cocok untuk penggunaan personal.*

### Mode 2: Output JSON Murni (Untuk di-Pipe)
Masukkan URL Pinterest langsung setelah nama file. Script akan bekerja diam-diam dan memuntahkan JSON yang rapih.
```bash
node pin.js https://pin.it/2scbC6RzU
```
*Cocok untuk integrasi dengan bot Discord/Telegram berbasis Node.*

### Mode 3: REST API Server
Nyalakan sebagai server lokal agar bisa ditembak dari aplikasi Web Frontend atau Mobile App buatanmu.
```bash
node pin.js serve
```
Server akan berjalan di `http://localhost:3000`.

**Contoh Request (cURL / Fetch):**
```bash
curl "http://localhost:3000/api/download?url=https://pin.it/2scbC6RzU"
```

**Contoh Response:**
```json
{
  "success": true,
  "url": "https://pin.it/2scbC6RzU",
  "download_url": "https://v1.pinimg.com/videos/iht/720p/...mp4",
  "all_resolutions": [
    {
      "quality": "720p (HD)",
      "url": "https://v1.pinimg.com/videos/iht/720p/...mp4"
    },
    {
      "quality": "HEVC t5 (Highest)",
      "url": "https://v1.pinimg.com/videos/iht/hevcMp4V2/..._t5.mp4"
    }
  ],
  "message": "Video found successfully"
}
```

---

<p align="center">
  <b>Made with ☕ and 🔥 by <a href="https://github.com/LannCodex">LannCodex</a></b><br>
  <i>"Kadang solusi paling sakti itu kembali ke cara klasik: bongkar HTML-nya langsung!"</i>
</p>
