// TwinDesk — GPL-3.0, see LICENSE.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Load the real bridge methods without starting Electron, adb or scrcpy.
function bridgeClass(dir) {
  const filename = path.join(__dirname, '..', '..', dir, 'phone-bridge.js');
  const mod = { exports: {} };
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    module: mod, console, process: { env: {} }, require(name) {
      if (name === 'fs' || name === 'path' || name === 'events') return require(name);
      if (name.endsWith('/protocol.js')) return { T: { ADB_ENABLE: 'adb.enable' }, OS: { ANDROID: 'android' } };
      if (name.endsWith('/hotspot-adb.js')) return require('../hotspot-adb');
      return {};
    },
  }, { filename });
  return mod.exports.PhoneBridge;
}
async function verify(dir) {
  const bridge = Object.create(bridgeClass(dir).prototype);
  const calls = [];
  const ip = '192.168.198.1';
  bridge.server = { current: { deviceId: 'phone', os: 'android', address: ip, transport: 'ip' }, sendToClient: m => calls.push(m) };
  bridge.phone = { adb: { wifi: false, net: false, hotspot: true, canEnable: true } };
  Object.defineProperty(bridge, 'need', { value: true });
  bridge._set = (state, message) => { bridge.state = state; bridge.message = message; };
  bridge._logOnce = () => {};
  bridge.adb = { available: true, wake() {}, devices: async () => [], connect: async (address, port) => {
    calls.push([address, port]); return { ok: true, text: 'connected' };
  } };
  await bridge._step();
  assert.equal(bridge.state, 'connecting', dir);
  assert.equal(JSON.stringify(calls), JSON.stringify([[ip, 5555]]));
  bridge.adb.connect = async () => ({ ok: false, text: 'connection refused' });
  await bridge._step();
  assert.equal(bridge.state, 'waitingWifi');
  assert.match(bridge.message, /Hotspot debugging needs USB setup/);
  bridge.adb.devices = async () => [{ serial: 'usb-phone', state: 'device' }];
  bridge.adb.shell = async (serial, cmd) => {
    assert.equal(serial, 'usb-phone');
    assert.equal(cmd, 'ip -o -4 addr show');
    return { code: 0, out: '4: ap0 inet ' + ip + '/24' };
  };
  assert.equal(await bridge._findDevice(ip), 'usb-phone');
  bridge.adb.shell = async () => ({ code: 0, out: '4: ap0 inet 192.168.198.11/24' });
  assert.equal(await bridge._findDevice(ip), null);
  console.log('hotspot bridge: ok (' + dir + ')');
}
(async () => {
  for (const dir of ['linux', 'linux/mesh']) await verify(dir);
})().catch(err => { console.error(err); process.exitCode = 1; });
