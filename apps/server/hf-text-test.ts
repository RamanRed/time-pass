import { OpenAI } from "openai";
import "dotenv/config";

async function run() {
  console.log("Testing Hugging Face API with a small 'hi' prompt...");
  const client = new OpenAI({
    baseURL: "https://router.huggingface.co/v1",
    apiKey: process.env.HF_TOKEN,
  });

  try {
    const chatCompletion = await client.chat.completions.create({
      model: "google/gemma-4-31B-it:novita",
      messages: [
        {
          role: "user",
          content: "hi",
        },
      ],
      max_tokens: 20,
    });

    console.log("\n--- SUCCESS ---");
    console.log(chatCompletion.choices[0].message);
    console.log("---------------\n");
  } catch (err) {
    console.error("\n--- ERROR ---");
    console.error(err);
    console.error("-------------\n");
  }
}

run();