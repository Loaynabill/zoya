import { access, readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const distDir = fileURLToPath(new URL('../dist', import.meta.url));

async function findFiles(dir, ext) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = resolve(dir, entry.name);
    if (entry.isDirectory()) files.push(...await findFiles(fullPath, ext));
    else if (entry.name.endsWith(ext)) files.push(fullPath);
  }
  return files;
}

function isExternalOrFragment(ref) {
  return !ref || ref.startsWith('#') || /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(ref);
}

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

const missing = [];
let checkedRefs = 0;

async function verifyRef(sourceFile, rawRef) {
  if (isExternalOrFragment(rawRef)) return;
  const cleanRef = rawRef.split(/[?#]/)[0];
  if (!cleanRef) return;
  checkedRefs += 1;
  const target = cleanRef.startsWith('/')
    ? resolve(distDir, `.${cleanRef}`)
    : resolve(dirname(sourceFile), cleanRef);
  if (!await exists(target)) {
    missing.push({ sourceFile, ref: rawRef, target });
  }
}

const htmlFiles = await findFiles(distDir, '.html');
for (const htmlFile of htmlFiles) {
  const html = await readFile(htmlFile, 'utf8');
  for (const match of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    await verifyRef(htmlFile, match[1]);
  }
  for (const match of html.matchAll(/\bsrcset="([^"]+)"/g)) {
    for (const part of match[1].split(',')) {
      const url = part.trim().split(/\s+/)[0];
      if (url) await verifyRef(htmlFile, url);
    }
  }
  const galleryMatch = html.match(/<script[^>]*id="gallery-data"[^>]*>([\s\S]*?)<\/script>/);
  if (galleryMatch) {
    const projects = JSON.parse(galleryMatch[1]);
    for (const project of projects) {
      for (const photo of project.photos ?? []) {
        await verifyRef(htmlFile, photo.src);
      }
    }
  }
}

const cssFiles = await findFiles(distDir, '.css');
for (const cssFile of cssFiles) {
  const css = await readFile(cssFile, 'utf8');
  for (const match of css.matchAll(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/g)) {
    await verifyRef(cssFile, match[2]);
  }
}

const jsFiles = (await findFiles(distDir, '.js')).filter((file) => !file.includes(`${resolve(distDir, 'assets/vendor')}`));
for (const jsFile of jsFiles) {
  const js = await readFile(jsFile, 'utf8');
  for (const match of js.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
    await verifyRef(jsFile, match[1]);
  }
  for (const match of js.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    await verifyRef(jsFile, match[1]);
  }
}

if (missing.length > 0) {
  console.error('Missing asset/link references in dist/:');
  for (const item of missing) {
    console.error(`  ${item.sourceFile} -> ${item.ref} (resolved: ${item.target})`);
  }
  process.exit(1);
}

console.log(`Checked ${htmlFiles.length} HTML, ${cssFiles.length} CSS, ${jsFiles.length} JS files (${checkedRefs} references): all exist.`);
