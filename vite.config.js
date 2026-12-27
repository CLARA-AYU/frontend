import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                landing: resolve(__dirname, 'landing.html'), // <-- tambah baris ini
                main: resolve(__dirname, 'index.html'),
                login: resolve(__dirname, 'login.html'),
                katalog: resolve(__dirname, 'katalog_user.html')
            }
        }
    }
});