// Makes code shorter for build.py: node shrink.mjs js|css, text in, text out.
import fs from 'fs';
import { transformSync } from 'esbuild';
process.stdout.write(transformSync(fs.readFileSync(0, 'utf8'), { loader: process.argv[2], minify: true, charset: 'utf8', target: ['chrome90', 'safari15'] }).code);
