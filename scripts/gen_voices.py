# 🔊 توليد صوت صقّور لرحلات الدروس (أصوات مايكروسوفت العصبية المجانية عن طريق edge-tts)
# بيقرا audio/manifest.json {بصمة: {t: النص, v: الصوت}} ويعمل audio/v/<بصمة>.mp3 للي ناقص بس، وبعدها audio/index.json
import asyncio, json, os, sys
import edge_tts

M = json.load(open('audio/manifest.json', encoding='utf-8'))
os.makedirs('audio/v', exist_ok=True)
todo = [(k, x) for k, x in M.items() if not os.path.exists(f'audio/v/{k}.mp3')]
print(f'clips: {len(M)}  todo: {len(todo)}', flush=True)
sem = asyncio.Semaphore(4)
fails = []

async def one(k, x):
    rate = '-8%' if x['v'].startswith('en') else '-4%'
    async with sem:
        for attempt in range(4):
            try:
                tmp = f'audio/v/{k}.part'
                await edge_tts.Communicate(x['t'], x['v'], rate=rate).save(tmp)
                if os.path.getsize(tmp) < 800: raise RuntimeError('too small')
                os.replace(tmp, f'audio/v/{k}.mp3'); return
            except Exception as e:
                await asyncio.sleep(2 + attempt * 3)
        fails.append(k)

async def main():
    await asyncio.gather(*(one(k, x) for k, x in todo))

asyncio.run(main())
have = sorted(f[:-4] for f in os.listdir('audio/v') if f.endswith('.mp3'))
json.dump(have, open('audio/index.json', 'w'), separators=(',', ':'))
print(f'done: {len(have)} files, fails: {len(fails)}', flush=True)
sys.exit(0)
