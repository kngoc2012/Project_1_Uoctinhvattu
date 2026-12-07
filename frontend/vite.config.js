import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Địa chỉ backend; đổi được bằng biến môi trường API_URL khi chạy nhiều bản cùng lúc
const API_URL = process.env.API_URL ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [
    react(),
    // PWA: cài được lên màn hình điện thoại như app (US13)
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Ước tính Vật tư Xây dựng',
        short_name: 'Ước tính VT',
        description: 'Ước tính vật tư và chi phí xây dựng nhà ở dân dụng',
        lang: 'vi',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#A0620F',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Không cache API: số liệu luôn lấy mới từ máy chủ
      workbox: { navigateFallbackDenylist: [/^\/api/] },
    }),
  ],
  server: {
    port: 5173,
    proxy: { '/api': API_URL },
  },
  preview: {
    proxy: { '/api': API_URL },
  },
});
