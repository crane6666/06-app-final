import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // history 模式 + 预渲染要求绝对基路径，资源以 / 开头，任意层级路由都能加载
  base: '/',
  plugins: [react()],
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      "@": path.resolve("./src"),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve('index.html'),
        glass: path.resolve('glass.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('scheduler') || id.includes('react-dom')) return 'react-vendor';
            if (id.includes('framer-motion')) return 'motion-vendor';
            return 'vendor';
          }
        },
      },
    },
  },
});
