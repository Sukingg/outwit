// Compact signalling text for the offline (phone-to-phone) prototype.
// A full WebRTC data-channel SDP is ~500 characters of mostly boilerplate. Only four things differ between
// phones: the ICE user fragment and password, the DTLS fingerprint and the host candidates (ip + port).
// We send just those, and rebuild a standard SDP on the other side. Works in Node (tests) and in the browser.
const PREFIX = 'OW1';

const toB64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

// kind: 'o' (offer) or 'a' (answer). Returns e.g. "OW1o~ufrag~pwd~fingerprint~192.168.1.5/50312,10.0.0.2/50313"
function pack(kind, sdp) {
  const one = re => { const m = sdp.match(re); if (!m) throw new Error('SDP is missing ' + re); return m[1]; };
  const ufrag = one(/^a=ice-ufrag:(\S+)/m), pwd = one(/^a=ice-pwd:(\S+)/m);
  const fp = one(/^a=fingerprint:sha-256 ([0-9A-Fa-f:]+)/m);
  const fpBytes = fp.split(':').map(h => parseInt(h, 16));
  const seen = new Set(), cands = [];
  for (const m of sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gm)) {
    if (/^fe80:/i.test(m[1])) continue; // link-local IPv6 is useless to another phone
    const c = m[1] + '/' + m[2];
    if (!seen.has(c)) { seen.add(c); cands.push(c); }
  }
  if (!cands.length) throw new Error('No network address found. Turn on Wi-Fi or the hotspot and try again.');
  return [PREFIX + kind, ufrag, pwd, toB64u(fpBytes), cands.slice(0, 6).join(',')].join('~');
}

// Returns { kind, sdp }. Tolerates stray whitespace from copy and paste.
function unpack(text) {
  const parts = String(text || '').replace(/\s+/g, '').split('~');
  if (parts.length !== 5 || (parts[0] !== PREFIX + 'o' && parts[0] !== PREFIX + 'a')) throw new Error('That is not an Outwit connection code.');
  const kind = parts[0].slice(-1), [, ufrag, pwd, fpB, cs] = parts;
  const fp = Array.from(fromB64u(fpB), b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
  if (fp.length !== 95) throw new Error('The connection code is damaged.');
  const lines = [
    'v=0', 'o=- 4611731400430051336 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    'a=ice-ufrag:' + ufrag, 'a=ice-pwd:' + pwd, 'a=fingerprint:sha-256 ' + fp,
    'a=setup:' + (kind === 'o' ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144',
  ];
  cs.split(',').filter(Boolean).forEach((c, i) => {
    const at = c.lastIndexOf('/');
    lines.push(`a=candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${c.slice(0, at)} ${c.slice(at + 1)} typ host generation 0`);
  });
  lines.push('a=end-of-candidates');
  return { kind, sdp: lines.join('\r\n') + '\r\n' };
}

module.exports = { pack, unpack, PREFIX };
