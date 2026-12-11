import { Bell, CalendarClock, ClipboardCheck, FilePlus2, FlaskConical, History, LayoutDashboard, ListChecks, PackageCheck, Stethoscope, TestTubes, UserCog, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Role } from '@/types';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
}

export const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'receptionist', 'technician', 'doctor', 'patient'] },
  { href: '/orders/new', label: 'New registration', icon: FilePlus2, roles: ['receptionist', 'admin'] },
  { href: '/queue/collection', label: 'Sample collection', icon: TestTubes, roles: ['receptionist', 'admin'] },
  { href: '/queue/lab', label: 'Lab work queue', icon: FlaskConical, roles: ['technician', 'admin'] },
  { href: '/queue/approval', label: 'Pending approval', icon: ClipboardCheck, roles: ['doctor', 'admin'] },
  { href: '/queue/ready', label: 'Reports ready', icon: PackageCheck, roles: ['receptionist', 'admin'] },
  { href: '/orders', label: 'All orders', icon: ListChecks, roles: ['admin', 'receptionist', 'technician', 'doctor'] },
  { href: '/orders', label: 'My reports', icon: ListChecks, roles: ['patient'] },
  { href: '/patients', label: 'Patients', icon: Users, roles: ['admin', 'receptionist'] },
  { href: '/appointments', label: 'Appointments', icon: CalendarClock, roles: ['admin', 'receptionist', 'patient'] },
  { href: '/tests', label: 'Test catalog', icon: Stethoscope, roles: ['admin'] },
  { href: '/users', label: 'Staff & users', icon: UserCog, roles: ['admin'] },
  { href: '/audit', label: 'Audit log', icon: History, roles: ['admin'] },
  { href: '/notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'receptionist', 'technician', 'doctor', 'patient'] },
];

// Which roles may open which page (first matching prefix wins)
export const ROUTE_ROLES: { prefix: string; roles: Role[] }[] = [
  { prefix: '/orders/new', roles: ['receptionist', 'admin'] },
  { prefix: '/queue/collection', roles: ['receptionist', 'technician', 'admin'] },
  { prefix: '/queue/lab', roles: ['technician', 'admin'] },
  { prefix: '/queue/approval', roles: ['doctor', 'admin'] },
  { prefix: '/queue/ready', roles: ['receptionist', 'admin'] },
  { prefix: '/patients', roles: ['admin', 'receptionist', 'doctor', 'technician'] },
  { prefix: '/tests', roles: ['admin'] },
  { prefix: '/users', roles: ['admin'] },
  { prefix: '/audit', roles: ['admin'] },
];

export const canOpen = (path: string, role: Role) => {
  const rule = ROUTE_ROLES.find((r) => path.startsWith(r.prefix));
  return !rule || rule.roles.includes(role);
};


export const navFor = (role: Role) => NAV.filter((n) => n.roles.includes(role));

// shortcuts shown inside the user card
export const QUICK_LINKS: Record<Role, string[]> = {
  admin: ['/orders', '/patients', '/tests', '/users'],
  receptionist: ['/orders/new', '/queue/collection', '/queue/ready', '/patients'],
  technician: ['/queue/lab', '/orders'],
  doctor: ['/queue/approval', '/orders'],
  patient: ['/orders', '/appointments'],
};
