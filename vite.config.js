import { defineConfig, loadEnv } from 'vite';
import vercel from './vercel.json' with { type: 'json' };
import { resolve } from 'node:path';

import { hasAgentId, validVoiceId } from './js/config.js';

export default defineConfig(({ mode }) => {
  const pages = mode === 'pages';
  const android = mode === 'android';
  // A local development ID must never implicitly enable live calls on Pages.
  const env = (pages || android) ? process.env : loadEnv(mode, import.meta.dirname, 'VITE_ELEVENLABS_');
  const id = env.VITE_ELEVENLABS_AGENT_ID?.trim();
  const voice = value => JSON.stringify(validVoiceId(value?.trim()) ? value.trim() : '');
  const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]));
  return {
    base: pages ? '/voice-core/' : '/',
    envDir: (pages || android) ? false : import.meta.dirname,
    plugins: (pages || android) ? [{
      name: 'pages-document-policy',
      apply: 'build',
      transformIndexHtml() {
        // frame-ancestors can only be delivered as a response header.
        const content = headers['Content-Security-Policy'].replace("frame-ancestors 'none'; ", '');
        return [
          { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' },
          { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
        ];
      },
    }] : [],
    // Expose only validated public IDs, even if a key was pasted by mistake.
    envPrefix: [],
    define: {
      'import.meta.env.VITE_ELEVENLABS_INDIAN_MALE_VOICE_ID': voice(env.VITE_ELEVENLABS_INDIAN_MALE_VOICE_ID),
      'import.meta.env.VITE_ELEVENLABS_INDIAN_FEMALE_VOICE_ID': voice(env.VITE_ELEVENLABS_INDIAN_FEMALE_VOICE_ID),
      'import.meta.env.VITE_ELEVENLABS_AGENT_ID': JSON.stringify(hasAgentId(id) ? id : ''),
    },
    // Pages preview must not depend on the old host's response headers.
    preview: (pages || android) ? {} : { headers },
    build: {
      outDir: android ? 'dist-android' : 'dist',
      // Keep max-width media queries readable by older Android WebViews.
      cssTarget: android ? 'chrome101' : undefined,
      rollupOptions: {
        input: {
          home: resolve(import.meta.dirname, 'index.html'),
          assistant: resolve(import.meta.dirname, 'assistant.html'),
        },
      },
    },
  };
});
