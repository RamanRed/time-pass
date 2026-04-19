import { OpenAI } from "openai";
import "dotenv/config";

async function run() {
  console.log("Testing Hugging Face Vision API with google/gemma-4-31B-it:novita...");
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
          content: [
            {
              type: "text",
              text: "Describe this image in one sentence.",
            },
            {
              type: "image_url",
              image_url: {
                url: "https://cdn.britannica.com/61/93061-050-99147DCE/Statue-of-Liberty-Island-New-York-Bay.jpg",
              } as any, // type assertion in case the specific TS types don't officially support this format locally yet
            },
          ],
        },
      ],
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