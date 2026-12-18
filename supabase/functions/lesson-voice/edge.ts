// عميل صغير لخدمة «القراءة بصوت عالٍ» بتاعة Microsoft Edge (نفس بروتوكول edge-tts)
import WS from 'npm:ws@8.18.0';
// Sec-MS-GEC (الإصدار 2) بيتحسب مسبقاً لكل 5 دقايق وبيتخزن في جدول tts_tokens
const TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4', CHROME = '143.0.3650.75';
const uid = () => crypto.randomUUID().replace(/-/g, '');
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export async function synth(text: string, voice: string, gec: string, rate = '-4%'): Promise<Uint8Array> {
  const url = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TOKEN}&ConnectionId=${uid()}&Sec-MS-GEC=${gec}&Sec-MS-GEC-Version=2-${CHROME}`;
  const major = CHROME.split('.')[0];
  const ws = new WS(url, { headers: { 'Origin': 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold', 'Pragma': 'no-cache', 'Cache-Control': 'no-cache',
    'Accept-Language': 'en-US,en;q=0.9', 'Accept-Encoding': 'gzip, deflate, br, zstd', 'Cookie': `muid=${uid().toUpperCase()};`, 'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36 Edg/${major}.0.0.0` } });
  const chunks: Uint8Array[] = [];
  return await new Promise((resolve, reject) => {
    const to = setTimeout(() => { try { ws.terminate(); } catch (_) {} reject(new Error('timeout')); }, 25000);
    ws.on('open', () => {
      const ts = new Date().toString();
      ws.send(`X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n`);
      const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${voice.slice(0, 5)}'><voice name='${voice}'><prosody pitch='+0Hz' rate='${rate}' volume='+0%'>${esc(text)}</prosody></voice></speak>`;
      ws.send(`X-RequestId:${uid()}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}Z\r\nPath:ssml\r\n\r\n${ssml}`);
    });
    ws.on('message', (data: any, isBinary: boolean) => {
      const b: Uint8Array = data instanceof Uint8Array ? data : new Uint8Array(data);
      if (!isBinary) { if (new TextDecoder().decode(b).includes('Path:turn.end')) { clearTimeout(to); try { ws.close(); } catch (_) {}
          const n = chunks.reduce((a, c) => a + c.length, 0), out = new Uint8Array(n); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } resolve(out); } return; }
      if (b.length < 2) return; const hl = (b[0] << 8) | b[1];
      if (new TextDecoder().decode(b.slice(2, 2 + hl)).includes('Path:audio')) chunks.push(b.slice(2 + hl));
    });
    ws.on('unexpected-response', (_req: any, res: any) => { clearTimeout(to); reject(new Error('http ' + res.statusCode + ' date=' + res.headers?.date + ' now=' + new Date().toUTCString())); });
    ws.on('error', (e: any) => { clearTimeout(to); reject(new Error('ws ' + (e?.message || e))); });
    ws.on('close', (code: number) => { if (!chunks.length) { clearTimeout(to); reject(new Error('closed ' + code)); } });
  });
}
