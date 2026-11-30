import express from 'express';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.resolve(__dirname, 'dist');
const indexHtml = path.join(distDir, 'index.html');

// Automatically build production assets if dist/index.html is not present yet
if (!fs.existsSync(indexHtml)) {
  console.log('Building production bundle for Wasmer / Cloud deployment...');
  execSync('npx vite build', { stdio: 'inherit', cwd: __dirname });
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.use(
  express.static(distDir, {
    maxAge: '1h',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

// SPA fallback for client-side routing
app.get('*', (_req, res) => {
  res.sendFile(indexHtml);
});

app.listen(PORT, HOST, () => {
  console.log(`OmniVoice Studio running on http://${HOST}:${PORT}`);
});
