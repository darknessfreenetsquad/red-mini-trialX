'use strict';

const axios = require('axios');
const { redDragon } = require('../lib/response-style');
const configuredApi = require('../lib/configured-api');

function findMediaUrl(value) {
  if (typeof value === 'string' && /^https?:\/\//i.test(value)) return value;
  if (Array.isArray(value)) { for (const item of value) { const url = findMediaUrl(item); if (url) return url; } }
  if (value && typeof value === 'object') {
    for (const key of ['video', 'video_hd', 'hd', 'downloadUrl', 'download_url', 'download', 'url', 'audio']) {
      const url = findMediaUrl(value[key]); if (url) return url;
    }
    for (const key of ['data', 'result', 'media']) { const url = findMediaUrl(value[key]); if (url) return url; }
  }
  return null;
}

module.exports = {
  commands: ['download'],
  async run(ctx) {
    const { socket, from, msg, args, footer } = ctx;
    const url = args[0];
    if (!url) { await socket.sendMessage(from, { text: redDragon('UNIVERSAL DOWNLOADER', ['Usage: .download <url>'], footer) }, { quoted: msg }); return; }
    if (!/^https?:\/\//i.test(url)) { await socket.sendMessage(from, { text: redDragon('INVALID URL', ['Use a complete http or https link.'], footer) }, { quoted: msg }); return; }
    await socket.sendMessage(from, { react: { text: '📥', key: msg.key } });
    try {
      let mediaUrl = null;
      try {
        const response = await axios.get('https://omegatech-api.dixonomega.tech/downloader/all', { timeout: 12000, params: { url } });
        if (response.data?.success !== false) mediaUrl = findMediaUrl(response.data);
      } catch (primaryError) { console.warn('Primary downloader unavailable:', primaryError.message); }
      if (!mediaUrl) {
        const fallback = await configuredApi.requestConfiguredFallback(['/api/download/all', '/api/downloader/all', '/api/download'], { url });
        mediaUrl = fallback.url;
      }
      await socket.sendMessage(from, { video: { url: mediaUrl }, caption: redDragon('DOWNLOAD COMPLETE', ['Media sent successfully.'], footer) }, { quoted: msg });
    } catch (error) {
      console.error('universal downloader error:', error.message);
      await socket.sendMessage(from, { text: redDragon('DOWNLOAD FAILED', ['All configured download APIs failed. Try another link later.'], footer) }, { quoted: msg });
    }
  }
};
