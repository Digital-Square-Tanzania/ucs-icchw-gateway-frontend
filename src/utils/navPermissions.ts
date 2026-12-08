/** Must match backend `nav-menu-permissions.js` and seeded `menus.path` values. */
export const NAV_PATH_PERMISSION: Record<string, string> = {
  '/dashboard': 'menu:dashboard',
  '/users': 'menu:users',
  '/analytics': 'menu:analytics',
  '/settings': 'menu:settings',
  '/audit': 'menu:audit',
}

export function canAccessNavPath(permissions: string[], path: string): boolean {
  const code = NAV_PATH_PERMISSION[path]
  if (!code) return false
  return permissions.includes(code)
}
