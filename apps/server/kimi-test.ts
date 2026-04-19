import { openaiChat } from './src/utils/openai-helpers.js';
import 'dotenv/config';

async function run() {
  console.log("Testing Kimi/HF fallback integration...");
  try {
    const res = await openaiChat([{ role: 'user', content: 'Say "Hi, the integration works!" and nothing else.' }], { max_tokens: 20 });
    console.log('\n--- SUCCESS ---');
    console.log('Response:', res?.content);
    console.log('---------------\n');
  } catch (err) {
    console.error('\n--- ERROR ---');
    console.error(err);
    console.error('-------------\n');
  }
}

run();