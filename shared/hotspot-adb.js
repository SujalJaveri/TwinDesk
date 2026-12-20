// TwinDesk — GPL-3.0, see LICENSE.
'use strict';

const { isIP } = require('net');
const TCPIP_PORT = 5555;

// Use the authenticated TwinDesk session, never guess a gateway or scan the network.
function sessionAddress(c) {
  if (!c || c.transport === 'ble' || !c.address) return '';
  const address = c.address.replace(/^::ffff:/i, '');
  return isIP(address) === 4 && !/^127\./.test(address) && address !== '0.0.0.0' ? address : '';
}

// Legacy ADB does not use Android's Wi-Fi-only TLS pairing. The adb command and
// asynchronous track-devices feed can race: do not disconnect a successful
// connection just because the feed has not announced it yet.
async function connectLegacy(adb, address) {
  const serial = `${address}:${TCPIP_PORT}`;
  const state = async () => (await adb.devices({ fresh: true })).find(d => d.serial === serial)?.state;
  const before = await state();
  if (before === 'device') return 'ready';
  if (before === 'unauthorized') return 'authorize';
  const result = await adb.connect(address, TCPIP_PORT);
  const after = await state();
  if (after === 'device') return 'ready';
  if (after === 'unauthorized' || /failed to authenticate|unauthorized/i.test(result.text)) return 'authorize';
  if (result.ok) return 'pending';
  if (after === 'offline') await adb.disconnect(serial);
  return 'unreachable';
}

// Android vendors use ap0, swlan0, wlan1 and other interface names for tethering.
// Match the linked phone's exact IPv4 address, not just the first USB device.
function hasAddress(output, address) {
  return isIP(address) === 4 && String(output).split(/\r?\n/).some(line => {
    const match = /\binet\s+([\d.]+)\/\d+\b/.exec(line);
    return match && match[1] === address;
  });
}

module.exports = { sessionAddress, connectLegacy, hasAddress };
