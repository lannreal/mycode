const express = require('express');
const cors = require('cors');
const readline = require('readline');

// ==========================================
// 1. SESSION & AUTH MANAGER (INTERNAL API)
// ==========================================
let cachedSession = {
  cookie: '',
  csrf: '',
  expiresAt: 0
};

async function getPinterestSession() {
  const now = Date.now();
  if (cachedSession.cookie && cachedSession.expiresAt > now) {
    return cachedSession;
  }

  try {
    const res = await fetch('https://www.pinterest.com/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });

    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie')];
    let cookieHeader = '';
    let csrftoken = '1234567890abcdef1234567890abcdef';

    if (setCookies && setCookies.length) {
      cookieHeader = setCookies.map(c => (c ? c.split(';')[0] : '')).filter(Boolean).join('; ');
      const csrfMatch = cookieHeader.match(/csrftoken=([^;]+)/);
      if (csrfMatch) csrftoken = csrfMatch[1];
    }

    cachedSession = {
      cookie: cookieHeader,
      csrf: csrftoken,
      expiresAt: now + (1000 * 60 * 30) // cache 30 menit
    };

    return cachedSession;
  } catch (err) {
    return {
      cookie: '',
      csrf: '1234567890abcdef1234567890abcdef',
      expiresAt: 0
    };
  }
}

// Helper untuk extract direct MP4 & Thumbnail video dari Pin data
function extractVideoUrls(item) {
  let downloadUrl = null;
  let videoThumbnail = null;

  function processVideoList(vlist) {
    if (!vlist || typeof vlist !== 'object') return;
    for (const [key, vdata] of Object.entries(vlist)) {
      if (!vdata || !vdata.url) continue;

      if (vdata.thumbnail && !videoThumbnail) {
        videoThumbnail = vdata.thumbnail;
      }

      if (vdata.url.endsWith('.mp4')) {
        downloadUrl = vdata.url;
        break;
      } else if (vdata.url.includes('/hls/')) {
        const match = vdata.url.match(/\/hls\/(.+)\.m3u8/);
        if (match) {
          const videoId = match[1];
          downloadUrl = `https://v1.pinimg.com/videos/iht/expMp4/${videoId}_720w.mp4`;
          break;
        }
      }
    }
  }

  // 1. Regular video pin
  if (item.videos && item.videos.video_list) {
    processVideoList(item.videos.video_list);
  }

  // 2. Story / Idea Pin video blocks
  if (!downloadUrl && item.story_pin_data && item.story_pin_data.pages) {
    for (const page of item.story_pin_data.pages) {
      if (page.blocks) {
        for (const block of page.blocks) {
          if (block.video && block.video.video_list) {
            processVideoList(block.video.video_list);
            if (downloadUrl) break;
          }
        }
      }
      if (downloadUrl) break;
    }
  }

  return {
    has_video: Boolean(downloadUrl),
    download_url: downloadUrl,
    thumbnail: videoThumbnail
  };
}

// ==========================================
// 2. CORE SEARCH FUNCTION (WITH TYPE FILTER)
// ==========================================
async function searchPinterest(query, options = {}) {
  // Pilihan type: 'image' (foto), 'video', atau 'all' (semua)
  const rawType = (options.type || 'all').toLowerCase();
  const filterType = (rawType === 'foto' || rawType === 'gambar' || rawType === 'image') 
    ? 'image' 
    : (rawType === 'video' || rawType === 'vid') 
      ? 'video' 
      : 'all';

  const limit = Math.min(Math.max(parseInt(options.limit, 10) || 10, 1), 50);
  const bookmark = options.bookmark || null;

  try {
    const session = await getPinterestSession();
    const searchUrl = 'https://www.pinterest.com/resource/BaseSearchResource/get/';

    // Minta data lebih banyak dari Pinterest agar cukup saat difilter
    const requestPageSize = filterType === 'all' ? limit : Math.min(limit * 3, 50);

    const requestOptions = {
      query: query,
      scope: 'pins',
      page_size: requestPageSize,
      no_fetch_context_on_resource: false
    };

    if (bookmark) {
      requestOptions.bookmarks = [bookmark];
    }

    const params = new URLSearchParams({
      source_url: `/search/pins/?q=${encodeURIComponent(query)}&rs=typed`,
      data: JSON.stringify({
        options: requestOptions,
        context: {}
      }),
      _: Date.now().toString()
    });

    const res = await fetch(`${searchUrl}?${params.toString()}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/javascript, */*, q=0.01',
        'Accept-Language': 'en-US,en;q=0.9',
        'X-Requested-With': 'XMLHttpRequest',
        'X-CSRFToken': session.csrf,
        'X-Pinterest-AppState': 'active',
        'X-Pinterest-PWS-Handler': 'www/[username].js',
        'Referer': `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}`,
        'Cookie': session.cookie
      }
    });

    if (!res.ok) {
      return {
        status: false,
        creator: "Lann",
        message: `Pinterest returned status ${res.status}`
      };
    }

    const json = await res.json();
    const rawResults = json.resource_response?.data?.results || [];
    const nextBookmark = json.resource_response?.bookmark || null;

    const formattedList = [];

    for (const item of rawResults) {
      const origImage = item.images?.orig?.url || item.images?.['736x']?.url || item.images?.['474x']?.url || null;
      const thumbnailImage = item.images?.['236x']?.url || item.images?.['170x']?.url || origImage;
      
      const videoData = extractVideoUrls(item);
      const isVideo = Boolean(item.is_video || videoData.has_video);
      const itemType = isVideo ? 'video' : 'image';

      // FILTER BERDASARKAN PILIHAN USER
      if (filterType === 'image' && isVideo) continue;
      if (filterType === 'video' && !isVideo) continue;

      const directMediaUrl = isVideo ? videoData.download_url : origImage;
      const thumbnail = isVideo ? (videoData.thumbnail || thumbnailImage) : thumbnailImage;

      formattedList.push({
        id: item.id,
        title: item.title || item.grid_title || 'Untitled Pin',
        type: itemType,
        download_url: directMediaUrl,
        thumbnail: thumbnail,
        pin_url: item.id ? `https://www.pinterest.com/pin/${item.id}/` : null,
        author: {
          name: item.pinner?.full_name || item.pinner?.username || 'Unknown',
          username: item.pinner?.username || null
        }
      });

      if (formattedList.length >= limit) break;
    }

    return {
      status: true,
      creator: "Lann",
      query: query,
      type_filter: filterType,
      total: formattedList.length,
      next_bookmark: nextBookmark,
      data: formattedList
    };
  } catch (error) {
    return {
      status: false,
      creator: "Lann",
      message: error.message
    };
  }
}

// ==========================================
// 3. CORE DOWNLOAD FUNCTION (BY URL)
// ==========================================
async function downloadPinterestVideo(pinterestUrl) {
  try {
    const session = await getPinterestSession();

    // 1. First fetch with standard browser headers & follow redirects (pin.it -> full url)
    const response = await fetch(pinterestUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Cookie': session.cookie
      }
    });

    const finalUrl = response.url;
    const html = await response.text();

    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(' | Pinterest', '').trim() : 'Pinterest Media';

    // Direct MP4 match
    const mp4Links = html.match(/https:\/\/[^"]+\.mp4/g);
    // HLS match
    const hlsMatches = html.match(/\/videos\/iht\/hls\/([^"]+)\.m3u8/);
    // Direct Image match
    const origImgMatch = html.match(/https:\/\/i\.pinimg\.com\/originals\/[^"]+/);

    if (mp4Links && mp4Links.length > 0) {
      const uniqueLinks = [...new Set(mp4Links)];
      const bestLink = uniqueLinks.find(link => link.includes('720p') || link.includes('720w')) || uniqueLinks[uniqueLinks.length - 1];

      return {
        status: true,
        creator: "Lann",
        type: 'video',
        title: title,
        url: pinterestUrl,
        download_url: bestLink,
        quality: "720p (HD)"
      };
    } else if (hlsMatches) {
      const videoId = hlsMatches[1];
      const bestLink = `https://v1.pinimg.com/videos/iht/expMp4/${videoId}_720w.mp4`;
      return {
        status: true,
        creator: "Lann",
        type: 'video',
        title: title,
        url: pinterestUrl,
        download_url: bestLink,
        quality: "720p (HD)"
      };
    } else if (origImgMatch) {
      return {
        status: true,
        creator: "Lann",
        type: 'image',
        title: title,
        url: pinterestUrl,
        download_url: origImgMatch[0],
        quality: "Original HD"
      };
    } else {
      // 2. Fallback: extract Pin ID from resolved URL and query internal PinResource API
      const pinIdMatch = finalUrl.match(/\/pin\/(\d+)/);
      if (pinIdMatch) {
        const pinId = pinIdMatch[1];
        const resourceUrl = `https://www.pinterest.com/resource/PinResource/get/?data=${encodeURIComponent(JSON.stringify({ options: { id: pinId, field_set_key: "detailed" }, context: {} }))}`;
        const pinRes = await fetch(resourceUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': session.csrf,
            'Cookie': session.cookie
          }
        });

        if (pinRes.ok) {
          const pinData = await pinRes.json();
          const item = pinData.resource_response?.data;
          if (item) {
            const videoData = extractVideoUrls(item);
            const origImage = item.images?.orig?.url || item.images?.['736x']?.url || null;
            if (videoData.has_video) {
              return {
                status: true,
                creator: "Lann",
                type: 'video',
                title: item.title || item.grid_title || title,
                url: pinterestUrl,
                download_url: videoData.download_url,
                thumbnail: videoData.thumbnail,
                quality: "720p (HD)"
              };
            } else if (origImage) {
              return {
                status: true,
                creator: "Lann",
                type: 'image',
                title: item.title || item.grid_title || title,
                url: pinterestUrl,
                download_url: origImage,
                thumbnail: item.images?.['236x']?.url || origImage,
                quality: "Original HD"
              };
            }
          }
        }
      }

      return {
        status: false,
        creator: "Lann",
        message: "No media found in the URL"
      };
    }
  } catch (error) {
    return {
      status: false,
      creator: "Lann",
      message: error.message
    };
  }
}

// ==========================================
// 4. REST API SERVER SETUP
// ==========================================
function startApiServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(cors());
  app.use(express.json());

  // Root Docs
  app.get('/', (req, res) => {
    res.json({
      status: true,
      creator: "Lann",
      name: "Pinterest Media Scraper & Downloader API",
      version: "2.3.0",
      endpoints: {
        search_all: "/api/search?q=naruto&limit=10",
        search_image: "/api/search?q=naruto&type=image&limit=10",
        search_video: "/api/search?q=naruto&type=video&limit=10",
        download: "/api/download?url=https://pin.it/xxx"
      }
    });
  });


  // 1. Search Endpoint
  app.get('/api/search', async (req, res) => {
    const q = req.query.q || req.query.query;
    const type = req.query.type || 'all';
    const limit = req.query.limit || 10;
    const bookmark = req.query.bookmark;

    if (!q) {
      return res.status(400).json({
        status: false,
        message: "Parameter query 'q' dibutuhkan! Contoh: /api/search?q=naruto&type=image&limit=10"
      });
    }

    const result = await searchPinterest(q, { type, limit, bookmark });
    if (result.status) {
      res.status(200).json(result);
    } else {
      res.status(500).json(result);
    }
  });

  // 2. Download Media Info
  app.get('/api/download', async (req, res) => {
    const url = req.query.url;

    if (!url) {
      return res.status(400).json({
        status: false,
        message: "Parameter 'url' dibutuhkan! Contoh: /api/download?url=https://pin.it/xxx"
      });
    }

    const result = await downloadPinterestVideo(url);
    if (result.status) {
      res.status(200).json(result);
    } else {
      res.status(404).json(result);
    }
  });

  app.listen(PORT, () => {
    console.log(`\n\x1b[32m●\x1b[0m REST API server running on \x1b[1mhttp://localhost:${PORT}\x1b[0m`);
    console.log(`  \x1b[90mGET\x1b[0m /api/search?q=aesthetic&type=image|video&limit=10`);
    console.log(`  \x1b[90mGET\x1b[0m /api/download?url=https://pin.it/xxx`);
    console.log(`  \x1b[90mPress Ctrl+C to stop.\x1b[0m\n`);
  });
}


// ==========================================
// 5. CLI INTERACTIVE PROMPT (CLAUDE CODE STYLE)
// ==========================================
function startInteractiveCli() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  console.log(`\n  \x1b[1m1.\x1b[0m Download Media \x1b[90m(URL)\x1b[0m`);
  console.log(`  \x1b[1m2.\x1b[0m Search Pinterest \x1b[90m(Image / Video)\x1b[0m`);
  console.log(`  \x1b[1m3.\x1b[0m Start API Server`);
  console.log(`  \x1b[90m0. Exit\x1b[0m\n`);

  rl.question(`\x1b[36m>\x1b[0m Select \x1b[90m[1-3/0, or paste URL]\x1b[0m: `, async (choice) => {
    const input = choice ? choice.trim() : '';

    // Jika user langsung paste link URL
    if (input.startsWith('http://') || input.startsWith('https://') || input.includes('pin.it/')) {
      console.log(`\n\x1b[90mFetching media...\x1b[0m`);
      const result = await downloadPinterestVideo(input);
      console.log(JSON.stringify(result, null, 2));
      rl.close();
      return;
    }

    if (input === '1') {
      rl.question(`\x1b[36m>\x1b[0m Pinterest URL: `, async (url) => {
        if (!url || !url.trim()) {
          console.log(JSON.stringify({ status: false, message: "URL cannot be empty" }, null, 2));
        } else {
          console.log(`\n\x1b[90mFetching media...\x1b[0m`);
          const result = await downloadPinterestVideo(url.trim());
          console.log(JSON.stringify(result, null, 2));
        }
        rl.close();
      });
    } else if (input === '2') {
      rl.question(`\x1b[36m>\x1b[0m Search query: `, async (query) => {
        if (!query || !query.trim()) {
          console.log(JSON.stringify({ status: false, message: "Query cannot be empty" }, null, 2));
          rl.close();
          return;
        }

        rl.question(`\x1b[36m>\x1b[0m Media type \x1b[90m[1. Image / 2. Video / 3. All] (default: 1)\x1b[0m: `, async (typeInput) => {
          const raw = typeInput.trim();
          let type = 'image';
          if (raw === '2' || raw.toLowerCase().startsWith('v')) {
            type = 'video';
          } else if (raw === '3' || raw.toLowerCase() === 'all' || raw.toLowerCase() === 'semua') {
            type = 'all';
          } else {
            type = 'image';
          }

          rl.question(`\x1b[36m>\x1b[0m Limit \x1b[90m[default: 10]\x1b[0m: `, async (limitInput) => {
            const limit = parseInt(limitInput.trim(), 10) || 10;
            console.log(`\n\x1b[90mSearching ${type} for "${query.trim()}" (limit: ${limit})...\x1b[0m`);
            const result = await searchPinterest(query.trim(), { type, limit });
            console.log(JSON.stringify(result, null, 2));
            rl.close();
          });
        });
      });
    } else if (input === '3' || input.toLowerCase() === 'serve') {
      rl.close();
      startApiServer();
    } else {
      rl.close();
    }
  });
}



// ==========================================
// 6. MAIN ROUTER
// ==========================================
if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];

  if (command === 'serve' || command === '--server') {
    startApiServer();
  } else if (command === 'search') {
    let queryWords = [];
    let type = 'all';
    let limit = 10;

    for (let i = 1; i < args.length; i++) {
      const a = args[i];
      if (a.startsWith('--type=')) {
        type = a.split('=')[1];
      } else if (a.startsWith('--limit=')) {
        limit = parseInt(a.split('=')[1], 10) || 10;
      } else {
        queryWords.push(a);
      }
    }

    const query = queryWords.join(' ');
    if (!query) {
      console.log(JSON.stringify({
        status: false,
        message: "Query pencarian dibutuhkan! Contoh: node pin.js search 'cyberpunk' --type=image --limit=5"
      }, null, 2));
    } else {
      searchPinterest(query, { type, limit }).then(result => {
        console.log(JSON.stringify(result, null, 2));
      });
    }
  } else if (command === 'download' && args[1]) {
    downloadPinterestVideo(args[1].trim()).then(result => {
      console.log(JSON.stringify(result, null, 2));
    });
  } else if (command && command.startsWith('http')) {
    downloadPinterestVideo(command.trim()).then(result => {
      console.log(JSON.stringify(result, null, 2));
    });
  } else {
    startInteractiveCli();
  }
}

module.exports = {
  searchPinterest,
  downloadPinterestVideo,
  startApiServer
};

