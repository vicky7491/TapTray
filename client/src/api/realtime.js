export function getSocketOrigin() {
  const configured = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_BASE_URL || window.location.origin;
  try { return new URL(configured, window.location.origin).origin; }
  catch { return window.location.origin; }
}
