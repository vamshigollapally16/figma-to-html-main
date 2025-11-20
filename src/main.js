import fs from "fs-extra";
import dotenv from "dotenv";
import OpenAI from "openai";
import open from "open";
import { getFigmaFile } from "./figmaApi.js";  // 👈 Import your Figma API function

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function main() {
  try {
    console.log("🚀 Fetching Figma design file...");
    const figmaJSON = await getFigmaFile(); // 👈 Fetch live data using your Figma token & file key
    await fs.writeJson("output/figma_raw.json", figmaJSON); // 👈 Save it locally

    console.log("✅ Latest Figma JSON saved to output/figma_raw.json");
    console.log("🤖 Sending design to ChatGPT...");

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are an expert frontend developer. Convert provided Figma JSON into clean, semantic HTML and CSS. Match layout, colors, gradients, borders, and spacing exactly. Use modern CSS.",
        },
        {
          role: "user",
          content: JSON.stringify(figmaJSON),
        },
      ],
      temperature: 0.2,
    });

    const result = completion.choices[0].message.content;

    // Extract HTML and CSS
    const htmlMatch = result.match(/<html[\s\S]*<\/html>/i);
    const cssMatch = result.match(/```css([\s\S]*?)```/i);

    const html = htmlMatch ? htmlMatch[0] : "<p>No HTML found.</p>";
    const css = cssMatch ? cssMatch[1].trim() : "/* No CSS found */";

    // Save to files
    await fs.writeFile("output/index.html", html);
    await fs.writeFile("output/style.css", css);

    console.log("✅ HTML & CSS generated successfully in /output");
    console.log("🌐 Opening in browser...");

    await open("output/index.html");
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

main();
