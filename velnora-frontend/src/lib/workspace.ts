export function workspaceForRole(role: string) {
  switch (role) {
    case 'hr': return '/hr';
    case 'admin': return '/admin';
    case 'employee':
    case 'team': return '/employee';
    default: return '/dashboard';
  }
}

export function workspaceRoleLabel(role: string) {
  switch (role) {
    case 'admin': return 'Admin';
    case 'hr': return 'HR';
    case 'employee':
    case 'team': return 'Employee';
    case 'client': return 'Client';
    default: return role;
  }
}
