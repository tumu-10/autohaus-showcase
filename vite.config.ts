import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(async ({ command }) => {
  const deploymentPlugins = command === "build"
    ? [(await import("@netlify/vite-plugin-tanstack-start")).default({ dev: { edgeFunctions: { enabled: false } } })]
    : [];
  return {
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    tanstackStart({ server: { entry: "server" } }),
    ...deploymentPlugins,
    react(),
    tailwindcss(),
  ],
  };
});
