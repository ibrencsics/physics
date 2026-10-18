import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

import { katexOptions } from './src/lib/katex';

// Astro 7 defaults to the Sätteri processor, which does not take remark/rehype plugins.
// Math support requires opting back into unified for both .md and .mdx.
const mathProcessor = () =>
  unified({
    remarkPlugins: [remarkMath],
    rehypePlugins: [[rehypeKatex, katexOptions]],
  });

export default defineConfig({
  site: process.env.SITE_URL ?? 'http://localhost:4321',
  base: process.env.BASE_PATH ?? '/',
  output: 'static',
  markdown: {
    processor: mathProcessor(),
    shikiConfig: { theme: 'github-dark' },
  },
  integrations: [mdx({ processor: mathProcessor() }), react()],
  vite: {
    resolve: {
      alias: {
        '@': new URL('./src', import.meta.url).pathname,
      },
    },
  },
});
