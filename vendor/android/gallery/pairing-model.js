// Only public display values. The sample clock advances in seconds on demand.
export const COMPUTERS = [
  { deviceId: "4af01b9e" + "21".repeat(28), name: "Studio", server: "hub.example.org:443", kind: "hub", credentialRequired: true, code: 4209 },
  { deviceId: "b352670d" + "65".repeat(28), name: "Studio", server: "[2001:db8::42]:443", kind: "custom", credentialRequired: false, code: 612094 },
  { deviceId: "982dd620" + "ab".repeat(28), name: "Lab-" + "East".repeat(31),
    server: "rendezvous." + "research-west.".repeat(6) + "example.org:443", kind: "custom", credentialRequired: false, code: 5204 },
];

export const shortId = id => id.slice(0, 8);
export const formatCode = code => String(code).padStart(6, "0");
export const remaining = state => Math.max(0, state.invite.expires - state.now);
export const selected = state => state.computers.find(c => c.deviceId === state.deviceId);
export const scanFailures = ["no_qr", "image_error", "not_invitation", "corrupt", "version", "field", "malformed", "other", "self", "expired"];
export const connectFailures = [
  "peer_missing", "request_timeout", "server_lost", "server_busy", "punch_cancelled", "nat_unsupported", "punch_failed",
  "declined", "identity_mismatch", "tampered", "refused_tampered", "expired", "consumed", "unknown_invitation", "busy",
  "unsupported_version", "alpn", "other_server", "no_p2p", "unavailable", "credential_rejected", "access_denied",
  "device_timeout", "protocol", "io", "disabled", "server_unavailable", "peer_limits", "server_limits", "self",
];
export const codeFailures = [
  "rejected", "approval_timeout", "expired", "consumed", "unknown_invitation",
  "code_not_shown", "timeout", "exchange_protocol", "exchange_io", "cancelled",
];
export const linkFailures = ["unanswered", "nat", "not_paired", "credential_rejected", "access_denied"];
export const mayBeListed = result => result === "device_timeout" || result === "io";

export function nextStep(result) {
  if (["expired", "consumed", "busy", "unknown_invitation", "tampered", "refused_tampered", "declined", "identity_mismatch"].includes(result)) return "renew";
  if (["version", "field", "self", "unsupported_version", "alpn", "other_server", "no_p2p", "unavailable",
    "credential_rejected", "access_denied", "disabled", "peer_limits", "server_limits", "not_paired",
    "code_not_shown", "timeout", "exchange_protocol", "exchange_io", "cancelled"].includes(result)) return "fix";
  return "retry";
}

export function access({ invite, hubSignedIn }) {
  if (!invite.credentialRequired) return "no_access_needed";
  if (invite.kind === "custom") return "missing_access";
  return hubSignedIn ? "hub_access" : "sign_in";
}

export function initialPairing() {
  return { screen: "list", camera: "allowed", hubSignedIn: true, now: Date.UTC(2026, 11, 28, 14) / 1000,
    invite: null, attempt: 0, result: null, computers: [], deviceId: null, confirm: null, late: null };
}

function page(state, screen, patch) {
  return { ...state, screen, result: null, confirm: null, deviceId: null, ...patch };
}

function finish(state, result) {
  const late = result === "cancelled" ? state.attempt : state.late;
  const canReuse = nextStep(result) === "retry" || (state.screen === "connecting" && nextStep(result) === "fix");
  return page(state, state.screen, { result, late, invite: canReuse ? state.invite : null });
}

function back(state) {
  if (state.confirm) return { ...state, confirm: null };
  switch (state.screen) {
    case "list": return page(state, "remote");
    case "more": return page(state, "remote");
    case "computer":
    case "scan": return page(state, "list", { invite: null });
    case "review": return page(state, "scan");
    case "connecting": return page(state, state.invite ? "review" : "scan");
    case "code": return state.result ? page(state, "scan") : { ...state, confirm: { cancel: true } };
    default: return state;
  }
}

function connection(state, action) {
  const computer = state.computers.find(c => c.deviceId === action.deviceId);
  if (!computer) return state;
  const update = (patch, attempt = state.attempt) => ({
    ...state, attempt, computers: state.computers.map(c => c === computer ? { ...c, ...patch } : c),
  });
  if (action.type === "connect") {
    if (computer.attempt != null) return state;
    const attempt = state.attempt + 1;
    return update({ link: computer.link === "none" ? "connecting" : "reconnecting", attempt, attach: "idle" }, attempt);
  }
  if (computer.attempt == null || computer.attempt !== action.attempt) return state;
  if (action.type === "attach") return computer.link === "connected" ? update({ attach: action.status }) : state;
  if (action.status === "disconnected") {
    return update({ link: "disconnected", disconnectedAt: state.now, attach: "idle", attempt: null });
  }
  if (computer.link === "connected") return state;
  return update({ link: action.status, attempt: action.status === "connected" ? action.attempt : null });
}

export function pairingReducer(state, action) {
  const { screen, invite, attempt, result } = state;
  switch (action.type) {
    case "reset": return { ...initialPairing(), attempt };
    case "back": return back(state);
    case "more": return page(state, "more");
    case "list": return page(state, "list", { invite: null });
    case "dismiss": return ["scan", "list"].includes(screen) ? { ...state, result: null } : state;
    case "camera": return { ...state, camera: action.status };
    case "hub": return { ...state, hubSignedIn: action.signedIn };
    case "scan": return page(state, "scan");
    case "read": {
      if (screen !== "scan" || action.error === "cancelled" || (!action.image && state.camera !== "allowed")) return state;
      if (action.error) return page(state, "scan", { result: action.error, invite: action.error === "expired" ? null : invite });
      // A second scan of the same invitation keeps its original expiry.
      const next = action.computer ? { ...action.computer, expires: state.now + (action.ttl ?? 300) } : invite;
      if (!next || next.expires <= state.now) return page(state, "scan", { result: "expired", invite: null });
      return page(state, "review", { invite: next });
    }
    case "start":
      if (!invite || (screen !== "review" && !(screen === "connecting" && result && nextStep(result) === "retry"))) return state;
      if (!remaining(state)) return page(state, "scan", { result: "expired", invite: null });
      if (["missing_access", "sign_in"].includes(access(state))) return state;
      return page(state, "connecting", { attempt: attempt + 1 });
    case "code":
      if (screen !== "connecting" || result || action.attempt !== attempt) return state;
      return page(state, "code", { codeAt: state.now });
    case "cancel":
      return state.confirm?.cancel ? finish(state, "cancelled") : state;
    case "result": {
      if (action.attempt !== attempt || result || !["connecting", "code"].includes(screen)) return state;
      if (action.status !== "ok") {
        const failures = screen === "code" ? codeFailures : connectFailures;
        return failures.includes(action.status) ? finish(state, action.status) : state;
      }
      if (screen !== "code" || state.confirm || !remaining(state)) return state;
      const { deviceId, name, server, credentialRequired } = invite;
      const computer = { deviceId, name, server, credentialRequired, pairedAt: state.now, link: "none", attach: "idle", attempt: null };
      return page(state, "list", { invite: null, result: "approved", computers: [computer, ...state.computers.filter(c => c.deviceId !== deviceId)] });
    }
    case "advance": {
      const next = { ...state, now: state.now + action.seconds };
      if (!invite || result || !["review", "connecting", "code"].includes(screen)) return next;
      // Simulate the computer's reply. The phone receives no approval deadline in on_code.
      const timeout = screen === "code" ? state.codeAt + 120 : Infinity;
      if (next.now >= timeout && timeout < invite.expires) return finish(next, "approval_timeout");
      if (!remaining(next)) return screen === "review" ? page(next, "scan", { result: "expired", invite: null }) : finish(next, "expired");
      return next;
    }
    case "select": return state.computers.some(c => c.deviceId === action.deviceId)
      ? page(state, "computer", { deviceId: action.deviceId }) : state;
    case "confirm": return selected(state) ? { ...state, confirm: { deviceId: state.deviceId } } : state;
    case "unpair": {
      const id = state.confirm?.deviceId;
      if (!id || screen !== "computer" || state.deviceId !== id || action.deviceId !== id) return state;
      return page(state, "list", { result: "removed", removed: shortId(id), computers: state.computers.filter(c => c.deviceId !== id) });
    }
    case "connect":
    case "link":
    case "attach": return connection(state, action);
    default: return state;
  }
}
