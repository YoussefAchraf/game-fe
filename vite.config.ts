import path from 'node:path';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import type { Plugin } from 'vite';

/**
 * The game page (game.html, next to index.html) is a self-contained page with inline <style>, inline
 * <script> blocks and style="" attributes. The site CSP (docker/nginx/security-headers.conf, Render headers)
 * only allows same-origin files, so the build copies the page to dist/game.html with every inline block
 * moved to a hashed file under assets/: one stylesheet, one classic script per block (same order, same
 * global scope as inline scripts). The source file stays untouched; the dev server serves it as is.
 */
function gamePage(source = 'game.html'): Plugin {
  return {
    name: 'game-page',
    apply: 'build',
    generateBundle() {
      const css: string[] = [];
      let html = readFileSync(path.resolve(import.meta.dirname, source), 'utf8');
      // Case-insensitive and attribute-tolerant; the final check below refuses anything left inline.
      // Repeated until stable so a block nested in another cannot survive one pass.
      let previous: string;
      do {
        previous = html;
        html = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (_match, body: string) => {
          css.push(body);
          return '';
        });
      } while (html !== previous);
      let attribute = 0;
      html = html.replace(/\sstyle\s*=\s*"([^"]*)"/gi, (_match, rules: string) => {
        attribute += 1;
        const important = rules.split(';').map((rule) => rule.trim()).filter(Boolean).map((rule) => `${rule} !important;`);
        css.push(`[data-game-style="${attribute}"] { ${important.join(' ')} }`);
        return ` data-game-style="${attribute}"`;
      });
      html = html.replace(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script\s*>/gi, (_match, body: string) => {
        const ref = this.emitFile({ type: 'asset', name: 'game.js', source: body });
        return `<script src="/${this.getFileName(ref)}"></script>`;
      });
      const sheet = this.emitFile({ type: 'asset', name: 'game.css', source: css.join('\n') });
      html = html.replace('</head>', `  <link rel="stylesheet" href="/${this.getFileName(sheet)}">\n</head>`);
      if (/<style\b|<script\b(?![^>]*\bsrc\s*=)|\sstyle\s*=|\son[a-z]+\s*=/i.test(html)) this.error(`${source} still has inline code the CSP would block`);
      this.emitFile({ type: 'asset', fileName: 'game.html', source: html });
    },
  };
}

// Dev/preview proxy:
//   /api/*      -> backend (et-be, :4000). The /api prefix is stripped, so /api/v1/hello -> <upstream>/v1/hello
//                  (same rewrite as docker/nginx/default.conf.template - keep them identical).
//   /socket.io  -> the backend; only used by the optional Realtime module.
// CSS: PostCSS (postcss.config.js) enables @custom-media breakpoints from src/styles/breakpoints.css.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendUpstream = env.VITE_BACKEND_UPSTREAM || 'http://localhost:4000';

  const proxy = {
    '/api': {
      target: backendUpstream,
      changeOrigin: true,
      rewrite: (requestPath: string): string => requestPath.replace(/^\/api/, ''),
    },
    '/socket.io': {
      target: backendUpstream,
      changeOrigin: true,
      ws: true,
    },
  };

  return {
    plugins: [react(), gamePage()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    css: {
      modules: {
        // Class names stay camelCase in CSS and are accessed as styles.someClass.
        localsConvention: 'camelCaseOnly',
      },
    },
    build: {
      sourcemap: 'hidden',
      rollupOptions: {
        output: {
          manualChunks(id: string): string | undefined {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router')) return 'vendor-react';
            if (id.includes('/@tanstack/')) return 'vendor-query';
            return undefined;
          },
        },
      },
    },
    server: {
      port: 3000,
      strictPort: true,
      proxy,
    },
    preview: {
      port: 3000,
      strictPort: true,
      proxy,
    },
  };
});
