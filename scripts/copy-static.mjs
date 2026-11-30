// The site's pages are kept in dist/ (source of truth, also used by the
// ChatGPT Sites copy). Next.js serves static files from public/, so copy them in.
import { cpSync, rmSync, existsSync } from 'node:fs';
if (existsSync('public')) rmSync('public', { recursive: true, force: true });
cpSync('dist', 'public', { recursive: true });
console.log('Copied dist/ -> public/');
