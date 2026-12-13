import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Địa chỉ backend; đổi được bằng biến môi trường API_URL khi chạy nhiều bản cùng lúc
const API_URL = process.env.API_URL ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': API_URL },
  },
  preview: {
    proxy: { '/api': API_URL },
  },
});
