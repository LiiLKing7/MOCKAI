import fs from 'fs';
import path from 'path';

const API_KEY = process.env.VITE_DEEPGRAM_API_KEY || '';
const OUT_DIR = path.resolve('public/audio/xray');

const ITEMS = [
  {
    name: 'tutorial_step_1.mp3',
    text: "Step one: type your answer into the active gap!"
  },
  {
    name: 'tutorial_step_2.mp3',
    text: "Step two: if you're right, prove it by finding the clue in the text!"
  },
  {
    name: 'tutorial_step_3.mp3',
    text: "Step three: if it's wrong, don't worry, try again!"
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
