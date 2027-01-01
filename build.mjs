import {build} from 'esbuild';
import {copyFile} from 'node:fs/promises';
await build({entryPoints:['app/main.tsx'],bundle:true,format:'esm',target:'es2022',jsx:'automatic',minify:true,outfile:'bloom.js',define:{'process.env.NODE_ENV':'"production"'},legalComments:"eof"});
await copyFile("app/globals.css","bloom.css");
