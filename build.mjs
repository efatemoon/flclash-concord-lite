import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const patch = fs.readFileSync(path.join(root, 'patch/enhance.js'), 'utf8');

function buildLite() {
  const upstreamPath = path.join(root, 'upstream/concordScriptLite.js');
  const outPath = path.join(root, 'dist/concordScriptLite.js');
  const upstream = fs.readFileSync(upstreamPath, 'utf8');

  const mainRe = /\bfunction\s+main\s*\(\s*config\s*\)\s*\{/g;
  const matches = upstream.match(mainRe) || [];
  if (matches.length !== 1) {
    throw new Error(`上游脚本应恰好包含 1 处 function main(config) 定义，实际找到 ${matches.length} 处`);
  }

  const renamed = upstream.replace(
    /\bfunction\s+main\s*\(\s*config\s*\)\s*\{/,
    'function __upstreamMain(config) {',
  );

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
}

function buildAdjustedIni(upstreamIni) {
  const lines = upstreamIni.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let insertedNote = false;

  for (const rawLine of lines) {
    const line = rawLine;
    const trimmed = line.trim();

    if (trimmed === '[custom]' && !insertedNote) {
      out.push(line);
      out.push('; Concord 内核适配版：规则集已切换为 gh-proxy.org 镜像；GEOIP 仅读 mmdb，GEOIP,LAN 保持注释；URL-REGEX 规则需开启 MITM');
      out.push('; 上游来源：https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online_Mini_MultiCountry.ini');
      insertedNote = true;
      continue;
    }

    if (trimmed.startsWith('ruleset=') && line.includes('https://raw.githubusercontent.com/')) {
      out.push(line.replaceAll('https://raw.githubusercontent.com/', 'https://gh-proxy.org/https://raw.githubusercontent.com/'));
      continue;
    }

    if (trimmed.startsWith(';ruleset=') && trimmed.includes('GEOIP,LAN')) {
      out.push('; Concord GEOIP 仅读 mmdb，不支持 LAN 代码；私有 IP 已由 LocalAreaNetwork.list 覆盖');
      out.push(line);
      continue;
    }

    out.push(line);
  }

  return out.join('\n').replace(/\n+$/, '\n');
}

function buildAcl4ssr() {
  const iniPath = path.join(root, 'upstream/ACL4SSR_Online_Mini_MultiCountry.ini');
  const srcPath = path.join(root, 'src/acl4ssrScript.js');
  const outPath = path.join(root, 'dist/acl4ssrScript.js');
  const iniOutPath = path.join(root, 'dist/ACL4SSR_Online_Mini_MultiCountry.ini');
  const upstreamIni = fs.readFileSync(iniPath, 'utf8');
  const aclSrc = fs.readFileSync(srcPath, 'utf8');

  if (!upstreamIni.includes('ruleset=') || !upstreamIni.includes('custom_proxy_group=')) {
    throw new Error('ACL4SSR 模板内容无效：缺少 ruleset= 或 custom_proxy_group=');
  }

  const adjustedIni = buildAdjustedIni(upstreamIni);

  fs.mkdirSync(path.dirname(iniOutPath), { recursive: true });
  fs.writeFileSync(iniOutPath, adjustedIni, 'utf8');
  console.log(`Built ${path.relative(root, iniOutPath)} (${adjustedIni.length} chars)`);

  const output = [
    '// 自动生成文件：由 upstream/ACL4SSR_Online_Mini_MultiCountry.ini + src/acl4ssrScript.js + patch/enhance.js + config.json 构建，请勿直接手改。',
    `const ENHANCEMENT_OPTIONS = ${JSON.stringify(config, null, 2)};`,
    `const ACL4SSR_INI = ${JSON.stringify(adjustedIni)};`,
    '',
    '// === 增强层 ===',
    patch.trim(),
    '',
    '// === ACL4SSR 模板优化脚本 ===',
    aclSrc.trim(),
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, output, 'utf8');
  console.log(`Built ${path.relative(root, outPath)} (${output.length} chars)`);
}

buildLite();
buildAcl4ssr();
