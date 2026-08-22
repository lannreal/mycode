<h1 align="center">
  <a href="https://github.com/LannCodex">
    <img src="https://readme-typing-svg.herokuapp.com?font=Fira+Code&weight=700&size=35&pause=1000&color=E60023&center=true&vCenter=true&width=800&lines=Pinterest+Downloader+%26+Search+API;Direct+CDN+Download+URL;Bypass+Anti-Bot+Protection;Pure+JS+Scraper+%26+REST+API" alt="Typing SVG" />
  </a>
</h1>

<p align="center">
  <a href="https://github.com/LannCodex">
    <img src="https://img.shields.io/badge/Made%20by-Lann-E60023?style=for-the-badge&logo=github&logoColor=white" alt="Made by Lann">
  </a>
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js">
</p>

<p align="center">
  <em>Solusi scraper & REST API super cepat untuk <b>Mencari (Search Foto & Video)</b> dan <b>Mendownload Media</b> langsung dari Pinterest. 100% Native Fetch, tanpa Puppeteer, tanpa API berbayar.</em>
</p>

<hr>

## ✨ Fitur Utama

- 🔍 **Pencarian Pinterest Cepat** - Cari foto/gambar atau video HD dengan kata kunci spesifik.
- 🎯 **Filter Tipe Media** - Pilihan pencarian khusus Foto (`type=image`), Video HD (`type=video`), atau Semua (`type=all`).
- 🔗 **Direct Download Link** - `download_url` langsung mengarah ke file asli CDN Pinterest (`.mp4` / `.jpg` / `.png`).
- 🛡️ **Bypass Anti-Bot & CSRF** - Otomatis mengelola autentikasi sesi Pinterest secara aman di latar belakang.
- 💻 **CLI Minimalis Modern** - Antarmuka terminal bergaya minimalis tanpa header yang mengganggu.
- ⚡ **REST API Siap Pakai** - Terintegrasi dengan Express.js dan CORS, siap disambungkan ke aplikasi frontend atau bot.

---

## 🛠️ Instalasi

Pastikan telah menginstal [Node.js](https://nodejs.org/) di perangkat Anda.

```bash
npm install express cors
```

---

## 🔥 Cara Penggunaan

Project ini menyediakan 3 mode penggunaan yang fleksibel:

### Mode 1: CLI Interaktif (Terminal)
Jalankan script langsung di terminal:
```bash
node pin.js
```

Tampilan antarmuka:
```text
  1. Download Media (URL)
  2. Search Pinterest (Image / Video)
  3. Start API Server
  0. Exit

> Select [1-3/0, or paste URL]: 2
> Search query: naruto
> Media type [1. Image / 2. Video / 3. All] (default: 1): 2
> Limit [default: 10]: 5
```
> **Tips:** Anda juga dapat langsung menempelkan *(paste)* link Pinterest pada prompt utama tanpa harus memilih menu 1 terlebih dahulu.

---

### Mode 2: Perintah CLI Langsung (Output JSON)

#### 1. Cari Foto / Gambar Saja
```bash
node pin.js search "cyberpunk art" --type=image --limit=5
```

#### 2. Cari Video Saja
```bash
node pin.js search "naruto edit" --type=video --limit=5
```

#### 3. Download Langsung dari URL
```bash
node pin.js download "https://pin.it/xxx"
```

---

### Mode 3: Menjalankan Server REST API
```bash
node pin.js serve
```
Server akan aktif di `http://localhost:3000`.

---

## 📡 Dokumentasi Endpoint REST API

### 1. Pencarian Pinterest
- **Endpoint:** `GET /api/search`
- **Query Parameters:**
  - `q` *(Wajib)*: Kata kunci pencarian.
  - `type` *(Opsional)*: `image` (foto), `video` (video HD), atau `all` (default: `all`).
  - `limit` *(Opsional)*: Jumlah data yang ingin diambil (default: `10`, max: `50`).

**Contoh Request:**
```bash
curl "http://localhost:3000/api/search?q=naruto+edit&type=video&limit=1"
```

**Contoh Response JSON:**
```json
{
  "status": true,
  "creator": "Lann",
  "query": "naruto edit",
  "type_filter": "video",
  "total": 1,
  "data": [
    {
      "id": "161918549098265749",
      "title": "ⵌ.𝐍𝐚𝐫𝐮𝐭𝐨 𝐔𝐳𝐮𝐦𝐚𝐤𝐢 !★☆",
      "type": "video",
      "download_url": "https://v1.pinimg.com/videos/iht/expMp4/44/6a/12/446a12dd5b7016eeb2701990b0e0ff92_720w.mp4",
      "thumbnail": "https://i.pinimg.com/videos/thumbnails/originals/44/6a/12/446a12dd5b7016eeb2701990b0e0ff92.0000000.jpg",
      "pin_url": "https://www.pinterest.com/pin/161918549098265749/",
      "author": {
        "name": "♡دینا بهاروند♡",
        "username": "safiesaeedi"
      }
    }
  ]
}
```

---

### 2. Download Media dari URL
- **Endpoint:** `GET /api/download`
- **Query Parameters:**
  - `url` *(Wajib)*: URL Pin Pinterest (mendukung link pendek `pin.it` maupun link lengkap `pinterest.com/pin/...`).

**Contoh Request:**
```bash
curl "http://localhost:3000/api/download?url=https://pin.it/xxx"
```

**Contoh Response JSON:**
```json
{
  "status": true,
  "creator": "Lann",
  "type": "video",
  "title": "Anime Wallpaper 4K",
  "url": "https://pin.it/xxx",
  "download_url": "https://v1.pinimg.com/videos/iht/expMp4/44/6a/12/446a12dd5b7016eeb2701990b0e0ff92_720w.mp4",
  "quality": "720p (HD)"
}
```

---

<p align="center">
  <b>Developed by <a href="https://github.com/LannCodex">Lann</a></b>
</p>

