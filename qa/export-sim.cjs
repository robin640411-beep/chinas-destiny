#!/usr/bin/env node
'use strict';
// 批次執行 AI 自動對戰並輸出與網頁版「對戰資訊」相同結構的 JSON 檔案至 simulations/ 資料夾。
const fs = require('node:fs');
const path = require('node:path');
const nodeCrypto = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = nodeCrypto.webcrypto;

function parseArgs(argv) {
  const opts = { count: 200, red: 2, blue: 2, seed: 0, full: false, label: '', out: '', dir: 'simulations' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--count' || a === '-n') opts.count = Number(argv[++i]);
    else if (a === '--red' || a === '-r') opts.red = Number(argv[++i]);
    else if (a === '--blue' || a === '-b') opts.blue = Number(argv[++i]);
    else if (a === '--seed' || a === '-s') opts.seed = Number(argv[++i]);
    else if (a === '--full') opts.full = argv[i + 1] === 'true' ? (i++, true) : argv[i + 1] === 'false' ? (i++, false) : true;
    else if (a === '--label' || a === '-l') opts.label = String(argv[++i] || '').trim();
    else if (a === '--out' || a === '-o') opts.out = String(argv[++i] || '').trim();
    else if (a === '--dir') opts.dir = String(argv[++i] || 'simulations').trim();
    else if (/^\d+$/.test(a) && i === 0) opts.count = Number(a);
  }
  if (!Number.isInteger(opts.count) || opts.count < 1 || opts.count > 10000) {
    throw new Error('count 須為 1–10000 的整數');
  }
  if (![0, 1, 2, 3].includes(opts.red) || ![0, 1, 2, 3].includes(opts.blue)) {
    throw new Error('red / blue AI 難度須為 0（入門）、1（標準）、2（進階）或 3（大師）');
  }
  return opts;
}

function taipeiStamp(ms = Date.now()) {
  const iso = new Date(ms + 8 * 3600 * 1000).toISOString();
  return {
    date: iso.slice(0, 10),
    time: iso.slice(11, 19).replace(/:/g, ''),
    display: iso.slice(0, 19).replace('T', ' ') + ' (UTC+8)'
  };
}

function sanitizeSlug(str) {
  return str.replace(/[^a-zA-Z0-9_\u4e00-\u9fff-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

const opts = parseArgs(process.argv.slice(2));
const rootDir = path.resolve(__dirname, '..');
process.chdir(rootDir);

const coreFiles = ['cards', 'board', 'engine', 'actions', 'events', 'ai', 'match', 'sim-worker'];
const engineCode = coreFiles.map(n => fs.readFileSync(path.join('destiny/dist', n + '.js'), 'utf8')).join('\n');

const runEngine = new Function('document', 'opts', engineCode + `
  fresh();
  const batchId = Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');
  const ratings = { R: opts.red, B: opts.blue };
  const games = [];
  const wins = { R: 0, B: 0 };
  const reasons = {};
  const turnDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  let totalTurns = 0, totalMargin = 0, comebacks = 0;
  let battleCount = 0, coupCount = 0, coupSuccess = 0, starCoups = 0, coupVPGifted = 0, editCount = 0;
  const startedAt = Date.now();

  for (let k = 0; k < opts.count; k++) {
    const seed = opts.seed > 0 ? ((opts.seed + k) >>> 0) : undefined;
    const entry = simulateMatch(ratings, { seed, full: opts.full });
    const g = entry.game;
    if (!g || !g.winner || g.error) {
      throw new Error('第 ' + (k + 1) + ' 局模擬異常：' + (g?.error || '未知錯誤'));
    }
    g.batch = batchId;
    games.push(entry);

    wins[g.winner] = (wins[g.winner] || 0) + 1;
    reasons[g.reason] = (reasons[g.reason] || 0) + 1;
    turnDist[g.turn] = (turnDist[g.turn] || 0) + 1;
    totalTurns += g.turn;
    totalMargin += Math.abs(g.vp);
    if (g.behind > 0) comebacks++;
    battleCount += g.battles.length;
    editCount += g.edits.length;
    for (const c of g.coups) {
      coupCount++;
      if (c.A > c.D) coupSuccess++;
      if (c.star) starCoups++;
      coupVPGifted += (c.vp || 0);
    }
  }

  const elapsedMs = Date.now() - startedAt;
  const pct = n => Number((100 * n / opts.count).toFixed(2));
  const lateWarGames = (turnDist[5] || 0) + (turnDist[6] || 0) + (turnDist[7] || 0);

  return {
    meta: {
      rules: Match.rules,
      ai: Match.ai,
      levels: [levels[opts.red], levels[opts.blue]],
      ratings: [opts.red, opts.blue],
      batch: batchId,
      count: opts.count,
      seedMode: opts.seed > 0 ? 'sequential:' + opts.seed : 'random-crypto',
      fullLogsAll: !!opts.full,
      elapsedMs,
      msPerGame: Number((elapsedMs / opts.count).toFixed(2)),
      wins,
      winRatePct: { R: pct(wins.R), B: pct(wins.B) },
      reasons,
      turnDistribution: turnDist,
      avgEndTurn: Number((totalTurns / opts.count).toFixed(2)),
      lateWarReachGames: lateWarGames,
      lateWarReachPct: pct(lateWarGames),
      avgFinalAbsVP: Number((totalMargin / opts.count).toFixed(2)),
      comebackGames: comebacks,
      comebackPct: pct(comebacks),
      totals: {
        battles: battleCount,
        coups: coupCount,
        coupSuccess,
        coupSuccessPct: coupCount ? Number((100 * coupSuccess / coupCount).toFixed(2)) : 0,
        starCoups,
        coupVPGifted,
        layoutEdits: editCount
      }
    },
    games
  };
`);

const result = runEngine({}, opts);
const stamp = taipeiStamp();
const outDir = path.resolve(rootDir, opts.dir);
fs.mkdirSync(outDir, { recursive: true });

const slug = opts.label ? '_' + sanitizeSlug(opts.label) : '_' + stamp.time;
const defaultName = `${stamp.date}_R${opts.red}vB${opts.blue}_${opts.count}g${slug}.json`;
const outPath = opts.out ? path.resolve(rootDir, opts.out) : path.join(outDir, defaultName);
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const summary = {
  file: path.basename(outPath),
  generatedAt: new Date().toISOString(),
  taipeiTime: stamp.display,
  label: opts.label || null,
  ...result.meta
};

const payload = {
  version: 1,
  summary,
  games: result.games
};

fs.writeFileSync(outPath, JSON.stringify(payload));

// 更新 simulations/index.json 與 simulations/README.md 索引表
function rebuildCatalog(dir) {
  const files = fs.readdirSync(dir)
    .filter(f => f.endsWith('.json') && f !== 'index.json')
    .sort()
    .reverse();

  const entries = [];
  for (const f of files) {
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (raw?.version === 1 && Array.isArray(raw.games)) {
        if (raw.summary) {
          entries.push({ ...raw.summary, file: f });
        } else {
          entries.push({
            file: f,
            taipeiTime: '—',
            rules: raw.games[0]?.game?.rules || '—',
            ai: raw.games[0]?.game?.ai || '—',
            levels: ['—', '—'],
            count: raw.games.length,
            wins: {
              R: raw.games.filter(x => x.game?.winner === 'R').length,
              B: raw.games.filter(x => x.game?.winner === 'B').length
            }
          });
        }
      }
    } catch (e) {
      console.warn('略過無法解析的 JSON:', f, e.message);
    }
  }

  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ updatedAt: new Date().toISOString(), count: entries.length, runs: entries }, null, 2) + '\n');

  const mdLines = [
    '# AI 模擬對戰存檔資料庫（Simulations Archive）',
    '',
    '本資料夾存放《中國之命運：1927–1949》批次 AI 自動對戰產出的結構化 JSON 紀錄，欄位格式與網頁版「對戰資訊」匯出的 JSON 完全一致（詳見 [`../qa/對戰資訊.md`](../qa/對戰資訊.md)），可直接用於後續統計、平衡性與牌力分析。',
    '',
    '## 如何新增模擬存檔',
    '',
    '1. **透過 GitHub 雲端自動跑模擬並存檔**：前往本儲存庫的 **Actions → `AI 模擬對戰並存檔 JSON` → `Run workflow`**，輸入局數、紅藍 AI 難度與標籤即可自動執行並將 JSON 提交回本資料夾。',
    '2. **於本機終端機執行**：',
    '   ```bash',
    '   node qa/export-sim.cjs --count 200 --red 2 --blue 2 --label baseline',
    '   ```',
    '',
    '## 已存檔模擬批次總覽',
    '',
    '| 檔案 | 台北時間 | 規則版本 | AI 版本 | 難度 (紅/藍) | 局數 | 紅勝 (勝率) | 藍勝 (勝率) | 平均回合 | 進入決戰期 (T5–7) | 政變送出 VP | 主要結束方式 |',
    '| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |'
  ];

  for (const s of entries) {
    const rWin = s.wins?.R ?? 0, bWin = s.wins?.B ?? 0;
    const rPct = s.winRatePct?.R ?? (s.count ? (100 * rWin / s.count).toFixed(1) : '0');
    const bPct = s.winRatePct?.B ?? (s.count ? (100 * bWin / s.count).toFixed(1) : '0');
    const topReasons = s.reasons
      ? Object.entries(s.reasons).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join('、')
      : '—';
    mdLines.push(
      `| [\`${s.file}\`](./${s.file}) | ${s.taipeiTime || '—'} | ${s.rules || '—'} | ${s.ai || '—'} | ${(s.levels || []).join(' / ')} | ${s.count} | ${rWin} (${rPct}%) | ${bWin} (${bPct}%) | ${s.avgEndTurn ?? '—'} | ${s.lateWarReachPct != null ? s.lateWarReachPct + '%' : '—'} | ${s.totals?.coupVPGifted ?? '—'} | ${topReasons} |`
    );
  }
  mdLines.push('');
  fs.writeFileSync(path.join(dir, 'README.md'), mdLines.join('\n'));
}

if (path.dirname(outPath) === outDir) {
  rebuildCatalog(outDir);
}

console.log(JSON.stringify(summary, null, 2));
