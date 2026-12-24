import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

/** What the built site may load and where from. Left out while developing, where Vite needs to run scripts of its own. */
const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://a.ltrbxd.com",
  "media-src 'self' blob:",
  "connect-src 'self' data: blob: https://city-backend.city-backend.workers.dev",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");
const policy = { name: "policy", apply: "build" as const, transformIndexHtml: (html: string) => html.replace("<title>", `<meta http-equiv="Content-Security-Policy" content="${POLICY}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />\n    <title>`) };

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    policy,
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
