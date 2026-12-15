const ADMIN_SESSION_KEY = 'mangalashtak_admin_credentials';

export interface AdminCredentials {
  username: string;
  password: string;
}

export function saveAdminCredentials(username: string, password: string): void {
  const encoded = btoa(`${username}:${password}`);
  sessionStorage.setItem(ADMIN_SESSION_KEY, encoded);
}

export function clearAdminCredentials(): void {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

export function getAdminCredentials(): AdminCredentials | null {
  const encoded = sessionStorage.getItem(ADMIN_SESSION_KEY);
  if (!encoded) return null;
  try {
    const decoded = atob(encoded);
    const sep = decoded.indexOf(':');
    if (sep <= 0) return null;
    return {
      username: decoded.slice(0, sep),
      password: decoded.slice(sep + 1),
    };
  } catch {
    return null;
  }
}

export function getAdminAuthHeaders(): Record<string, string> {
  const creds = getAdminCredentials();
  if (!creds) return {};
  return {
    Authorization: `Basic ${btoa(`${creds.username}:${creds.password}`)}`,
  };
}
