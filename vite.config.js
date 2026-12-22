import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three-core";
          if (
            id.includes("/node_modules/three-globe/") ||
            id.includes("/node_modules/three-render-objects/")
          ) {
            return "three-globe";
          }
          if (
            id.includes("/node_modules/topojson") ||
            id.includes("/node_modules/world-atlas/") ||
            id.includes("/node_modules/d3-")
          ) {
            return "earth-data";
          }
        }
      }
    }
  }
});
