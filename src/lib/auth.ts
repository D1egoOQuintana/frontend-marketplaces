export function setAuthCookies(token: string, role: string, username?: string) {
  const maxAgeSeconds = 60 * 60 * 24 * 7; // 7 days
  document.cookie = `token=${token}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
  document.cookie = `role=${role}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
  if (username) {
    document.cookie = `username=${encodeURIComponent(username)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
  }
  try {
    // notify other components that auth changed
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { token, role, username } }));
  } catch (e) {
    // ignore in non-browser environments
  }
}

export function clearAuthCookies() {
  document.cookie = 'token=; Path=/; Max-Age=0';
  document.cookie = 'role=; Path=/; Max-Age=0';
  document.cookie = 'username=; Path=/; Max-Age=0';
  try {
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { token: null, role: null, username: null } }));
  } catch (e) {
    // ignore
  }
}

export function getCookie(name: string) {
  if (typeof document === 'undefined') return null;
  const m = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[2]) : null;
}

export function getAuthToken() {
  return getCookie('token');
}

export function getRole() {
  return getCookie('role');
}

// Return role from cookie, falling back to JWT payload if cookie missing
export function getRoleFallback() {
  const r = getRole();
  if (r) return String(r).toLowerCase();
  const t = getAuthToken();
  const p = parseJwt(t);
  if (!p) return null;
  const roleVal = p.role ?? p.roles ?? p.roleName ?? p.name ?? null;
  if (!roleVal) return null;
  // role might be a string or an array
  if (Array.isArray(roleVal)) {
    // find admin case-insensitive
    const found = roleVal.find((x) => String(x).toLowerCase() === 'admin');
    return found ? 'admin' : String(roleVal[0]).toLowerCase();
  }
  return String(roleVal).toLowerCase();
}

// Decode a JWT payload (no verification) to extract fields like username/role
export function parseJwt(token?: string | null) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const payload = parts[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodeURIComponent(escape(json)));
  } catch (e) {
    try {
      // fallback simple base64 decode
      const parts = token.split('.');
      const payload = parts[1];
      const json = atob(payload);
      return JSON.parse(json);
    } catch (err) {
      return null;
    }
  }
}

export function getUsername() {
  return getCookie('username') || (() => {
    const t = getAuthToken();
    const p = parseJwt(t);
    return p?.username || p?.usernname || null;
  })();
}
