import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const upstreamPath = path.join(root, 'upstream/concordScriptLite.js');
const configPath = path.join(root, 'config.json');
const patchPath = path.join(root, 'patch/enhance.js');
const outPath = path.join(root, 'dist/concordScriptLite.js');

const upstream = fs.readFileSync(upstreamPath, 'utf8');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const patch = fs.readFileSync(patchPath, 'utf8');

const mainRe = /\bfunction\s+main\s*\(\s*config\s*\)\s*\{/g;
const matches = upstream.match(mainRe) || [];
if (matches.length !== 1) {
  throw new Error(`上游脚本应恰好包含 1 处 function main(config) 定义，实际找到 ${matches.length} 处`);
}

const renamed = upstream.replace(/\bfunction\s+main\s*\(\s*config\s*\)\s*\{/, 'function __upstreamMain(config) {');

const output = [
  '// 自动生成文件：由 upstream/concordScriptLite.js + patch/enhance.js + config.json 构建，请勿直接手改。',
  `const ENHANCEMENT_OPTIONS = ${JSON.stringify(config, null, 2)};`,
  '',
  renamed.trimEnd(),
  '',
  '// === 增强层 ===',
  patch.trim(),
  '',
  'function main(config) {',
  '  return applyConcordEnhancements(__upstreamMain(config), ENHANCEMENT_OPTIONS);',
  '}',
  '',
].join('\n');

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, output, 'utf8');
console.log(`Built ${path.relative(root, outPath)} (${output.length} chars)`);
