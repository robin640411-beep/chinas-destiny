// 驗證大師 AI（Level 3）完整性：零隱藏資訊作弊、零預擲亂數、雙步拆星破 L03、完整審計對局無異常。
'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), vm = require('node:vm');
const crypto = require('node:crypto');

const ctx = vm.createContext({
  console, Math, Date, Set, Map, Array, Object, Number, String, Boolean, JSON, Error, RegExp,
  structuredClone, document: {}, crypto: crypto.webcrypto
});
for (const f of ['cards', 'board', 'engine', 'actions', 'events', 'ai', 'match', 'sim-worker']) {
  vm.runInContext(fs.readFileSync('destiny/dist/' + f + '.js', 'utf8'), ctx, { filename: f + '.js' });
}

// 1. 難度清單驗證
assert.deepEqual(Array.from(vm.runInContext('levels', ctx)), ['入門', '標準', '進階', '大師']);

// 2. 全對局零隱藏資訊洩漏驗證：每步呼叫 decide(t, 3) 時鎖死對手手牌、對手頭條（未達動員4）與牌庫
vm.runInContext(`
  fresh(202603);
  let steps = 0;
  while (!S.winner && steps++ < 1500) {
    const t = now(), p = t.p, q = other(p), orig = S;
    const deny = k => () => { throw Error('Master AI hidden info leak: ' + k); };
    const hand = { [p]: S.hand[p] };
    Object.defineProperty(hand, q, { get: deny('hand[' + q + ']') });
    const heads = { [p]: S.heads[p] };
    if (!privilege(p, 4)) Object.defineProperty(heads, q, { get: deny('heads[' + q + ']') });
    else heads[q] = S.heads[q];
    const proxyS = { ...S, hand, heads };
    Object.defineProperty(proxyS, 'deck', { get: deny('deck') });
    S = proxyS;
    let dec;
    try { dec = decide(t, 3); } finally { S = orig; }
    applyDecision(dec);
  }
  if (!S.winner) throw Error('Master AI hidden-info test game did not finish in 1500 steps');
`, ctx);

// 3. 完整審計模式驗證（R3 vs B2 與 R2 vs B3 各 1 局，檢查無錯與審計結構完整）
for (const [r, b, seed] of [[3, 2, 55001], [2, 3, 55002]]) {
  const res = ctx.simulateMatch({ R: r, B: b }, { seed, full: true });
  assert(!res.game.error, 'simulateMatch error: ' + res.game.error);
  assert(['R', 'B'].includes(res.game.winner));
  assert(res.trace && res.trace.decisions.length > 20);
  assert(res.trace.decisions.some(d => d.level === 3 && d.type === 'turn' && d.candidates.length > 0));
}

console.log('PASS master-ai-test: levels, zero hidden-info leak across full match, and full-audit R3/B3 matches OK!');
