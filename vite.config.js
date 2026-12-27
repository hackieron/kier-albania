import { createServer, defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Render content at build time. Vite sees the finished HTML and fingerprints
// the screenshots. No React runtime is needed on the client.
function portfolio() {
  let dev;
  return {
    name: "portfolio",
    configureServer(server) { dev = server; },
    transformIndexHtml: {
      order: "pre",
      async handler(html) {
        const server = dev ?? await createServer({
          configFile: false,
          plugins: [react()],
          server: { middlewareMode: true, hmr: false, ws: false },
          appType: "custom",
        });
        try {
          const { render } = await server.ssrLoadModule("/src/cosmos/render.jsx");
          return html.replace("<!--cosmos:body-->", () => render());
        } finally {
          if (!dev) await server.close();
        }
      },
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), portfolio()],
});
