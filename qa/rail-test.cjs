'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict');
const nodeCrypto = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = nodeCrypto.webcrypto;
const src = ['cards', 'board', 'engine', 'actions', 'events', 'ai', 'match', 'sim-worker']
  .map(n => fs.readFileSync('destiny/dist/' + n + '.js', 'utf8')).join('\n');

new Function('assert', 'document', src + `
  // 1. Setup basic state in T1 AR1
  fresh(101);
  // Draft 4 fields & complete setup quickly
  while (now().type === 'draft' || now().type === 'setup') {
    if (now().type === 'setup' && !now().n) accept();
    else choose(0);
  }
  S.q = [turn(B), turn(R)];
  // Place B dice on 25 (蚌埠), 26 (南京), 27 (上海), and R die on 26 (南京)
  S.board[25] = [{c:B, n:2, uid:++S.uid}];
  S.board[26] = [{c:B, n:3, uid:++S.uid}, {c:R, n:1, uid:++S.uid}];
  S.board[27] = [{c:B, n:2, uid:++S.uid}];
  S.board[23] = [{c:B, n:3, uid:++S.uid}];
  S.hand.R = ['E19']; // 4 OP Red card
  S.hand.B = ['E05', 'E08']; // 0 OP, 2 OP
  S.alert = 3; // 華東/華北停火

  // 2. Endpoint requirement: Red has die only on 26 (connected to 25-26 and 26-27)
  const r4 = railEdges(R, 'breakRail', 4);
  assert(r4.includes('25-26') && r4.includes('26-27'));
  assert(!r4.includes('23-25'), '兩端皆無己骰不可破壞');
  // Works in ceasefire zone!
  assert(peace(26));
  assert(legalModes(R, 'E19').includes('breakRail'));
  assert(!legalModes(R, 'E19').includes('repairRail'));

  // 3. 4 OP breaks TWO segments!
  const alertBefore = S.alert;
  S.q = [turn(R), turn(B)];
  play(R, 'E19', 'breakRail');
  run();
  assert.equal(now().type, 'rail');
  assert.equal(now().n, 2);
  choose(options().findIndex(o => o.label.includes('25 蚌埠') && o.label.includes('26 南京')));
  assert.equal(S.brokenRails.length, 1);
  assert(S.brokenRails.includes('25-26'));
  // Still 1 segment left to break
  assert.equal(now().type, 'rail');
  assert.equal(now().n, 1);
  assert(options().some(o => o.label.includes('結束破壞鐵路')));
  choose(options().findIndex(o => o.label.includes('26 南京') && o.label.includes('27 上海')));
  assert.deepEqual(S.brokenRails.sort(), ['25-26', '26-27']);
  assert.equal(S.alert, alertBefore, '破壞鐵路不改變警戒');
  assert.equal(control(26), null, '不改變控制權');

  // 4. Only blocks railReach, NOT direct adjacency!
  assert(near[25].includes(26) && near[26].includes(27), '兩端仍直接相鄰');
  assert(!railReach(23, B).includes(26), '鐵路遠援 23→26 被阻斷');
  assert(!railReach(23, B).includes(27), '鐵路遠援 23→27 被阻斷');
  assert(railReach(23, B).includes(25), '未中斷路段 23→25 仍暢通');
  assert(link(26, B) && canPlace({p:B, n:2, bonus:[]}, 26), '不阻斷相鄰放置影響力');

  // 5. Persists across rounds (permanent until repaired!)
  startRound();
  assert.deepEqual(S.brokenRails.sort(), ['25-26', '26-27'], '跨回合永久保留');
  assert(cut('25-26') && cut('26-27'));

  // 6. Repair with 2 OP repairs 1 segment (3 OP also repairs 1)
  S.hand.B = ['E08']; // 2 OP
  S.q = [turn(B), turn(R)];
  assert(legalModes(B, 'E08').includes('repairRail'));
  play(B, 'E08', 'repairRail');
  run();
  assert.equal(now().type, 'rail');
  assert.equal(now().n, 1);
  choose(options().findIndex(o => o.label.includes('25 蚌埠') && o.label.includes('26 南京')));
  assert.deepEqual(S.brokenRails, ['26-27']);
  assert(railReach(23, B).includes(26), '修復後鐵路遠援立即恢復');
  assert(!railReach(23, B).includes(27), '另一段仍維持中斷');

  // 7. L43 clears all permanent broken rails too!
  S.round.cuts = ['20-23'];
  S.active.push('M35');
  assert(!railEdges(B, 'repairRail', 4).includes('23-34'), 'M35 鎖定路段不可用 OP 修復');
  effects('L43', B, B, false);
  assert.deepEqual(S.brokenRails, [], 'L43 清除全部永久破壞鐵路');
  assert.deepEqual(S.round.cuts, [], 'L43 清除當回合中斷');

  // 8. validRails validation
  assert(validRails({}));
  assert(validRails({brokenRails: ['25-26', '26-27']}));
  assert(!validRails({brokenRails: ['25-26', '25-26']}));
  assert(!validRails({brokenRails: ['1-2']})); // 1-2 is a road, not a track!

  // 9. Full simulation smoke test with AI (both sides rating 2)
  let railActs = 0;
  for (let k = 0; k < 10; k++) {
    const r = simulateMatch({R: 2, B: 2}, {seed: 1000 + k, full: true});
    assert(r.game.winner && !r.game.error);
    railActs += r.trace.events.filter(e => e.kind === 'rail').length;
  }
  console.log('PASS rail rules test (8 assertions + 10-game AI smoke test, rail edits:', railActs + ')');
`)(assert, {});
