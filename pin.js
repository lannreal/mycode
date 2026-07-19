const express = require('express');
const cors = require('cors');
const readline = require('readline');

// ==========================================
// 1. CORE FUNCTION (SCRAPER)
// ==========================================
async function downloadPinterestVideo(pinterestUrl) {
  try {
    const response = await fetch(pinterestUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
      }
    });

    const html = await response.text();
    const mp4Links = html.match(/https:\/\/[^\"]+\.mp4/g);

    if (mp4Links && mp4Links.length > 0) {
      const uniqueLinks = [...new Set(mp4Links)];
      const bestLink = uniqueLinks.find(link => link.includes('720p')) || uniqueLinks[uniqueLinks.length - 1];

      const formattedResolutions = uniqueLinks.map(link => {
        let resName = 'unknown';
        if (link.includes('/720p/')) resName = '720p (HD)';
        else if (link.includes('_t1.mp4')) resName = 'HEVC t1 (Very Low)';
        else if (link.includes('_t2.mp4')) resName = 'HEVC t2 (Low)';
        else if (link.includes('_t3.mp4')) resName = 'HEVC t3 (Medium)';
        else if (link.includes('_t4.mp4')) resName = 'HEVC t4 (High)';
        else if (link.includes('_t5.mp4')) resName = 'HEVC t5 (Highest)';

        return {
          quality: resName,
          url: link
        };
      });

      return {
        success: true,
        url: pinterestUrl,
        download_url: bestLink,
        all_resolutions: formattedResolutions,
        message: "Video found successfully"
      };
    } else {
      return {
        success: false,
        url: pinterestUrl,
        download_url: null,
        message: "No MP4 video found in the HTML"
      };
    }
  } catch (error) {
    return {
      success: false,
      url: pinterestUrl,
      download_url: null,
      message: error.message
    };
  }
}

// ==========================================
// 2. REST API SERVER SETUP
// ==========================================
function startApiServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(cors());
  app.use(express.json());

  app.get('/api/download', async (req, res) => {
    const url = req.query.url;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: "Tolong masukkan URL Pinterest! Contoh: /api/download?url=https://pin.it/xxx"
      });
    }

    const result = await downloadPinterestVideo(url);
    
    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(404).json(result);
    }
  });

  app.listen(PORT, () => {
    console.log(`\n==========================================`);
    console.log(`🚀 REST API SERVER BERJALAN!`);
    console.log(`==========================================`);
    console.log(`Port      : ${PORT}`);
    console.log(`Endpoint  : http://localhost:${PORT}/api/download?url=[URL_PINTEREST]`);
    console.log(`Tekan Ctrl+C untuk berhenti.`);
    console.log(`==========================================\n`);
  });
}

// ==========================================
// 3. CLI INTERACTIVE PROMPT
// ==========================================
function startInteractiveCli() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  console.log("=========================================");
  console.log(" PINTEREST VIDEO SCRAPER                 ");
  console.log("=========================================");
  console.log("Ketik 'node pin.js serve' jika ingin menyalakan REST API.\n");
  
  rl.question('Masukkan link Pinterest (contoh: https://pin.it/...): ', async (url) => {
    if (!url || url.trim() === '') {
      console.log(JSON.stringify({ success: false, message: "URL tidak boleh kosong!" }, null, 2));
    } else {
      console.log("\nMemproses, harap tunggu...\n");
      const result = await downloadPinterestVideo(url.trim());
      console.log(JSON.stringify(result, null, 2));
    }
    rl.close();
  });
}

// ==========================================
// 4. MAIN ROUTER
// ==========================================
const arg = process.argv[2];

if (arg === 'serve' || arg === '--server') {
  // Jika argumen adalah 'serve', nyalakan API server
  startApiServer();
} else if (arg && arg.startsWith('http')) {
  // Jika argumen adalah link URL, langsung proses diam-diam & output JSON (buat di-pipe)
  downloadPinterestVideo(arg.trim()).then(result => {
    console.log(JSON.stringify(result, null, 2));
  });
} else {
  // Jika tidak ada argumen sama sekali, jalankan CLI interaktif (minta input user)
  startInteractiveCli();
}
