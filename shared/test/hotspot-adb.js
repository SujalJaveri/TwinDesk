// TwinDesk — GPL-3.0, see LICENSE.
'use strict';
const assert = require('node:assert/strict');
const { sessionAddress, connectLegacy, hasAddress } = require('../hotspot-adb');
const ip = '192.168.198.1';
const serial = ip + ':5555';
function mock(before, after, result) {
  const calls = [];
  const lists = [before, after];
  return { calls, devices: async (opts) => { assert.equal(opts.fresh, true); return lists.shift() || []; },
    connect: async (address, port) => { calls.push(['connect', address, port]); return result; },
    disconnect: async (s) => calls.push(['disconnect', s]) };
}
(async () => {
  assert.equal(sessionAddress({ address: '::ffff:' + ip }), ip);
  for (const address of ['127.0.0.2', '::ffff:127.0.0.1', '::1', '0.0.0.0', 'bad']) assert.equal(sessionAddress({ address }), '');
  assert.equal(sessionAddress({ address: ip, transport: 'ble' }), '');
  assert.equal(hasAddress('7: ap0 inet ' + ip + '/24 brd 192.168.198.255', ip), true);
  assert.equal(hasAddress('7: swlan0 inet 192.168.198.11/24', ip), false);
  let a = mock([], [], { ok: true, text: 'connected to ' + serial });
  assert.equal(await connectLegacy(a, ip), 'pending');
  assert.deepEqual(a.calls, [['connect', ip, 5555]]);
  a = mock([], [{ serial, state: 'device' }], { ok: true, text: '' });
  assert.equal(await connectLegacy(a, ip), 'ready');
  a = mock([{ serial, state: 'unauthorized' }], [], {});
  assert.equal(await connectLegacy(a, ip), 'authorize'); assert.deepEqual(a.calls, []);
  a = mock([], [{ serial, state: 'unauthorized' }], { ok: false, text: 'failed to authenticate' });
  assert.equal(await connectLegacy(a, ip), 'authorize'); assert.equal(a.calls.length, 1);
  a = mock([], [{ serial, state: 'offline' }], { ok: false, text: 'failed to connect' });
  assert.equal(await connectLegacy(a, ip), 'unreachable'); assert.deepEqual(a.calls.at(-1), ['disconnect', serial]);
  a = mock([], [{ serial: '192.168.198.2:5555', state: 'device' }], { ok: false, text: 'failed' });
  assert.equal(await connectLegacy(a, ip), 'unreachable'); assert.equal(a.calls.length, 1);
  console.log('hotspot-adb: ok');
})().catch(e => { console.error(e); process.exitCode = 1; });
