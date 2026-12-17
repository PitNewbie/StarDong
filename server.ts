import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fetchDonghiveImage,
  getCatalog,
  getDetail,
  getHomeData,
  getSchedule,
  getStream,
  searchDonghua,
} from './server/donghive.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/home', async (_req, res) => {
    try {
      const data = await getHomeData();
      res.json(data);
    } catch (error) {
      console.error('Error /api/home:', error);
      res.status(502).json({ error: 'Gagal memuat data beranda dari Donghive.' });
    }
  });

  app.get('/api/catalog', async (req, res) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : '';
      const order = typeof req.query.order === 'string' ? req.query.order : 'update';
      const genre = typeof req.query.genre === 'string' ? req.query.genre : '';
      const page = Number(req.query.page) || 1;
      const data = await getCatalog({ status, order, genre, page });
      res.json(data);
    } catch (error) {
      console.error('Error /api/catalog:', error);
      res.status(502).json({ error: 'Gagal memuat katalog donghua.' });
    }
  });

  app.get('/api/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const data = await searchDonghua(q);
      res.json(data);
    } catch (error) {
      console.error('Error /api/search:', error);
      res.status(502).json({ error: 'Gagal mencari donghua.' });
    }
  });

  app.get('/api/detail/:slug', async (req, res) => {
    try {
      const slug = req.params.slug;
      if (!slug || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
        res.status(400).json({ error: 'Slug donghua tidak valid.' });
        return;
      }
      const data = await getDetail(slug);
      res.json(data);
    } catch (error) {
      console.error('Error /api/detail:', error);
      res.status(404).json({ error: 'Informasi donghua tidak ditemukan.' });
    }
  });

  app.get('/api/stream', async (req, res) => {
    try {
      const url = typeof req.query.url === 'string' ? req.query.url : '';
      if (!url) {
        res.status(400).json({ error: 'Parameter URL episode wajib diisi.' });
        return;
      }
      const parsed = new URL(url, 'https://donghive.vip');
      if (!parsed.hostname.endsWith('donghive.vip')) {
        res.status(400).json({ error: 'Host URL tidak diizinkan.' });
        return;
      }
      const data = await getStream(parsed.href);
      res.json(data);
    } catch (error) {
      console.error('Error /api/stream:', error);
      res.status(502).json({ error: 'Gagal mengambil server stream episode.' });
    }
  });

  app.get('/api/schedule', async (_req, res) => {
    try {
      const data = await getSchedule();
      res.json(data);
    } catch (error) {
      console.error('Error /api/schedule:', error);
      res.status(502).json({ error: 'Gagal memuat jadwal rilis donghua.' });
    }
  });

  app.get('/api/image', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
      if (!rawUrl) {
        res.status(400).end();
        return;
      }
      const parsed = new URL(rawUrl);
      const allowedHost =
        parsed.hostname === 'donghive.vip' ||
        parsed.hostname.endsWith('.donghive.vip') ||
        parsed.hostname.endsWith('.wp.com');
      if (!allowedHost) {
        res.status(403).end();
        return;
      }
      const { buffer, contentType } = await fetchDonghiveImage(parsed.href);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(404).end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DonghuaFlix server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
