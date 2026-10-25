import fs from 'fs';
import path from 'path';

const API_KEY = process.env.VITE_DEEPGRAM_API_KEY || '';
const OUT_DIR = path.resolve('public/audio/xray');

const ITEMS = [
  {
    name: 'focus_gap_1.mp3',
    text: "Let's see if you can answer this question... or not!"
  },
  {
    name: 'focus_gap_2.mp3',
    text: "Can you figure this one out, or are you stuck?"
  },
  {
    name: 'focus_gap_3.mp3',
    text: "Let's see if you can crack this one... or not!"
  },
  {
    name: 'focus_gap_4.mp3',
    text: "Think you can get this right? Let's see!"
  },
  {
    name: 'focus_gap_5.mp3',
    text: "Can you solve this question, or will you give up?"
  },
  {
    name: 'focus_gap_6.mp3',
    text: "Final round! Can you answer this one... or not?"
  }
];

async function generate() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  for (const item of ITEMS) {
    const filePath = path.join(OUT_DIR, item.name);
    console.log(`Generating ${item.name} for: "${item.text}"...`);
    const res = await fetch('https://api.deepgram.com/v2/speak?model=flux-kelsey-en&expressivity=2', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: item.text })
    });

    if (!res.ok) {
      const err = await res.text();
      console.error(`Failed ${item.name}: ${res.status} ${err}`);
      continue;
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(filePath, buffer);
    console.log(`Saved ${item.name} (${buffer.length} bytes)`);
  }
}

generate().catch(console.error);
