// A local design sample. Times are seconds on the sample clock. Only public display data enters the model.
export const TTL = 300, APPROVAL = 120, REQUEST_LIMIT = 3;
const HUB = { host: "hub.example.org", port: "443", key: "hub-demo-01" };
export const LONG_SERVER = { host: "rendezvous." + "private-lab-".repeat(4) + "west.example.org", port: "443", key: "lab-demo-02" };
export const PHONES = [
  { deviceId: "2ba53e48" + "17".repeat(28), name: "Pixel", code: 4209 },
  { deviceId: "e70f2361" + "31".repeat(28), name: "Pixel", code: 612094 },
  { deviceId: "35bedf99" + "42".repeat(28), name: "Workshop-" + "Mobile".repeat(18), code: 5012 },
];
export const shortId = (id) => id.slice(0, 8);
export const formatCode = (value) => String(value).padStart(6, "0");

// Fixed artwork, even side length and no finder patterns. No input, encoder or invitation data.
export const QR_ROWS = [
  "11111100110010011111", "10000101000111010001", "10110101101001010101", "10110110010110010101",
  "10000100110001010001", "11111101101101011111", "00000001010010000000", "10101110100111100101",
  "00110001010100011010", "11101000110110111011", "01101101101011000010", "10110100001000101101",
  "00001011010110100110", "11111100011100011010", "10000101110111100101", "10110110001001011111",
  "10110100110110110001", "10000101001101010110", "11111100101110001101", "00000011101010110011",
];

export function initialPairing({ signedIn = true, custom = { host: "lab.example.org", port: "443", key: "lab-demo-01" } } = {}) {
  return {
    now: 0, serial: 0, signedIn, source: signedIn ? "hub" : "custom", custom, registration: "ready",
    invite: null, queue: [], checked: false, result: null, devices: [],
  };
}

export function canInvite(s) {
  if (s.registration !== "ready") return false;
  if (s.source === "hub") return s.signedIn;
  const { host, port, key } = s.custom;
  return !!host.trim() && !!key.trim() && /^\d+$/.test(port) && +port > 0 && +port <= 65535;
}

export function canApprove(s) {
  const request = s.queue[0];
  return !!request && s.checked && request.inviteId === s.invite?.id && !s.invite.end &&
    s.now < request.deadline && s.now < s.invite.expires;
}

export function nextAction(s) {
  if (["rejected", "approval_timeout", "ended", "silent"].includes(s.result)) {
    return !s.invite.end && s.invite.requests < REQUEST_LIMIT ? "retry" : "renew";
  }
  return ["expired", "consumed", "approved", "busy", "unknown_invitation", "tampered"].includes(s.result) ? "renew" : null;
}

function receive(s, a) {
  const invite = s.invite;
  if (!invite || invite.id !== a.inviteId) return s;
  if (invite.end) return { ...s, result: invite.end };
  if (s.devices.some((d) => d.deviceId === a.deviceId)) return s;
  if (a.error) return { ...s, result: a.error };
  if (invite.requests >= REQUEST_LIMIT) return { ...s, result: "busy" };
  const request = {
    id: s.serial + 1, inviteId: invite.id, deviceId: a.deviceId, name: a.name, code: formatCode(a.code),
    deadline: Math.min(s.now + APPROVAL, invite.expires),
  };
  return { ...s, serial: request.id, invite: { ...invite, requests: invite.requests + 1 },
    queue: [...s.queue, request], result: null };
}

function advance(s, seconds) {
  const now = s.now + seconds;
  if (!s.invite || s.invite.end) return { ...s, now };
  if (now >= s.invite.expires) {
    return { ...s, now, invite: { ...s.invite, end: "expired" }, result: "expired", queue: [], checked: false };
  }
  const queue = s.queue.filter((r) => now < r.deadline);
  if (queue.length === s.queue.length) return { ...s, now };
  return { ...s, now, queue, checked: false, result: "approval_timeout" };
}

function connection(s, a) {
  const device = s.devices.find((d) => d.deviceId === a.deviceId);
  if (!device) return s;
  const update = (patch, serial = s.serial) => ({
    ...s, serial, devices: s.devices.map((d) => d === device ? { ...d, ...patch } : d),
  });
  if (a.type === "connect") {
    const id = s.serial + 1;
    return update({ attempt: id, link: device.last == null ? "connecting" : "reconnecting", attach: "idle" }, id);
  }
  if (device.attempt == null || a.attempt !== device.attempt) return s;
  if (a.type === "attach") return device.link === "connected" ? update({ attach: a.status }) : s;
  if (a.type === "disconnect") {
    const last = device.link === "connected" ? s.now : device.last;
    return update({ attempt: null, link: last == null ? "none" : "disconnected", last, attach: "idle" });
  }
  if (device.link === "connected") return s;
  return update({ link: a.status, attempt: a.status === "connected" ? device.attempt : null });
}

export function pairingReducer(s, a) {
  const head = s.queue[0];
  switch (a.type) {
    case "reset": return { ...initialPairing(), serial: s.serial };
    case "source":
      if (a.source === "hub" && !s.signedIn) return s;
      return { ...s, source: a.source, registration: "ready" };
    case "field": return { ...s, custom: { ...s.custom, [a.field]: a.value }, registration: "ready" };
    case "registration": return { ...s, registration: a.status }; // sample switch, applies only to the next invitation
    case "retry_registration": return s.registration === "ready" ? s : { ...s, registration: "ready" };
    case "new": {
      if (!canInvite(s)) return s;
      const id = s.serial + 1;
      const server = { ...(s.source === "hub" ? HUB : s.custom) };
      return { ...s, serial: id, queue: [], checked: false, result: s.invite && !s.invite.end ? "replaced" : null,
        invite: { id, expires: s.now + TTL, requests: 0, server, end: null } };
    }
    case "close": return { ...s, invite: null, queue: [], checked: false, result: null };
    case "advance": return advance(s, a.seconds);
    case "request": return receive(s, a);
    case "check": return head && a.id === head.id ? { ...s, checked: a.checked } : s;
    case "ended":
    case "silent":
    case "reject": {
      if (!s.queue.some((r) => r.id === a.id) || (a.type === "reject" && head.id !== a.id)) return s;
      return { ...s, queue: s.queue.filter((r) => r.id !== a.id), checked: head.id !== a.id && s.checked,
        result: a.type === "reject" ? "rejected" : a.type };
    }
    case "approve": {
      if (!canApprove(s) || head.id !== a.id) return s;
      const device = { deviceId: head.deviceId, name: head.name, paired: s.now, server: s.invite.server,
        link: "none", attach: "idle", attempt: null, last: null };
      return { ...s, devices: [device, ...s.devices], queue: [], checked: false, result: "approved",
        invite: { ...s.invite, end: "consumed" } };
    }
    case "connect":
    case "disconnect":
    case "link":
    case "attach": return connection(s, a);
    case "unpair": return { ...s, devices: s.devices.filter((d) => d.deviceId !== a.deviceId) };
    default: return s;
  }
}

// Build frames through the same transitions as the live sample.
export function samplePairing(count = 0, options) {
  let s = initialPairing(options);
  for (const phone of PHONES.slice(0, count)) {
    s = pairingReducer(s, { type: "new" });
    s = pairingReducer(s, { type: "request", inviteId: s.invite.id, ...phone });
    s = pairingReducer(s, { type: "check", id: s.queue[0].id, checked: true });
    s = pairingReducer(s, { type: "approve", id: s.queue[0].id });
  }
  return s;
}
