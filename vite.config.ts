import path from "path"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import liveToken from "./api/gemini-live-token";
import assessment from "./api/assessment";
import generateExam from "./api/generate-exam";
import ttsProxy from "./api/tts-proxy";
import { defineConfig, loadEnv } from "vite"

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
  plugins: [react(), tailwindcss(), {
    name: "local-assessment",
    configureServer(server) {
      const key = env.OPENROUTER_API_KEY || env.VITE_OPENROUTER_API_KEY;
      if (key) process.env.OPENROUTER_API_KEY ||= key;
      const geminiKey = env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY;
      if (geminiKey) process.env.GEMINI_API_KEY ||= geminiKey;
      const deepgramKey = env.DEEPGRAM_API_KEY || env.VITE_DEEPGRAM_API_KEY;
      if (deepgramKey) process.env.DEEPGRAM_API_KEY ||= deepgramKey;
      server.middlewares.use("/api/gemini-live-token", async (req, res) => {
        const response = await liveToken(new Request(new URL(req.url || "/", "http://localhost"), {method:req.method}));
        res.writeHead(response.status, {"Content-Type":"application/json","Cache-Control":"no-store"}).end(await response.text());
      });
      server.middlewares.use("/api/assessment", async (req, res) => {
        if (req.method !== "POST") { res.writeHead(405).end(); return; }
        const chunks: Buffer[] = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 250000) { res.writeHead(413).end(); return; }
          chunks.push(Buffer.from(chunk));
        }
        const result = await assessment(new Request("http://localhost/api/assessment", {
          method: "POST", body: Buffer.concat(chunks).toString("utf8")
        }));
        res.writeHead(result.status, {"Content-Type":"application/json"}).end(await result.text());
      });
      server.middlewares.use("/api/generate-exam", async (req, res) => {
        if (req.method !== "POST") { res.writeHead(405).end(); return; }
        const chunks: Buffer[] = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 250000) { res.writeHead(413).end(); return; }
          chunks.push(Buffer.from(chunk));
        }
        const result = await generateExam(new Request("http://localhost/api/generate-exam", {
          method: "POST", body: Buffer.concat(chunks).toString("utf8")
        }));
        res.writeHead(result.status, {"Content-Type":"application/json","Cache-Control":"no-store"}).end(await result.text());
      });
      server.middlewares.use("/api/tts-proxy", async (req, res) => {
        if (req.method !== "POST") { res.writeHead(405).end(); return; }
        const chunks: Buffer[] = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 250000) { res.writeHead(413).end(); return; }
          chunks.push(Buffer.from(chunk));
        }
        const result = await ttsProxy(new Request("http://localhost/api/tts-proxy", {
          method: "POST", body: Buffer.concat(chunks).toString("utf8")
        }));
        const contentType = result.headers.get("Content-Type") || "application/octet-stream";
        const buf = Buffer.from(await result.arrayBuffer());
        res.writeHead(result.status, {"Content-Type": contentType, "Cache-Control": "no-cache"}).end(buf);
      });
    },
  }],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  };
})
