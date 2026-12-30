
"use client";
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { apiClient } from '@/lib/api-client';
import { canAccess } from '@/lib/access';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/lib/types';
import {
  LayoutDashboard,
  Scissors,
  Calendar,
  Warehouse,
  MessageSquare,
  Users,
  User,
  ShoppingBag,
  Package,
  ShieldCheck,
  Clock,
  MessageCircle,
  Wallet,
  Settings,
  Landmark,
  ChevronDown,
  UsersRound,
  Store,
  Headphones,
} from 'lucide-react';

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
};

type AdminGroup = {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  items: NavItem[];
};

const adminHomeItem: NavItem = { href: '/dashboard', label: 'Inicio', icon: LayoutDashboard };
const adminSettingsItem: NavItem = { href: '/dashboard/settings', label: 'Configuración', icon: Settings };

const adminNavGroups: AdminGroup[] = [
  {
    id: 'agenda',
    label: 'Agenda',
    icon: Calendar,
    items: [
      { href: '/dashboard/appointments', label: 'Todas las Citas', icon: Calendar },
      { href: '/dashboard/clients', label: 'Clientes', icon: Users },
      { href: '/dashboard/reminders', label: 'Recordatorios', icon: Clock },
    ],
  },
  {
    id: 'equipo',
    label: 'Equipo',
    icon: UsersRound,
    items: [
      { href: '/dashboard/barbers', label: 'Barberos', icon: Users },
      { href: '/dashboard/hours', label: 'Horario', icon: Clock },
    ],
  },
  {
    id: 'negocio',
    label: 'Negocio',
    icon: Store,
    items: [
      { href: '/dashboard/cash', label: 'Caja / Finanzas', icon: Landmark },
      { href: '/dashboard/inventory', label: 'Inventario', icon: Warehouse },
      { href: '/dashboard/orders', label: 'Pedidos', icon: Package },
      { href: '/dashboard/credits', label: 'Crédito', icon: Wallet },
    ],
  },
  {
    id: 'atencion',
    label: 'Atención',
    icon: Headphones,
    items: [
      { href: '/dashboard/messages', label: 'Mensajes', icon: MessageCircle },
      { href: '/dashboard/feedback', label: 'Opiniones', icon: MessageSquare },
    ],
  },
];

const superAdminNavItems: NavItem[] = [
  { href: '/dashboard', label: 'Panel', icon: LayoutDashboard },
  { href: '/dashboard/admins', label: 'Gestionar Admins', icon: ShieldCheck },
  { href: '/dashboard/appointments', label: 'Citas', icon: Calendar },
  { href: '/dashboard/credits', label: 'Crédito', icon: Wallet },
  { href: '/dashboard/audit', label: 'Bitácora', icon: ShieldCheck },
  { href: '/dashboard/messages', label: 'Mensajes', icon: MessageCircle },
];

const clientNavItems: NavItem[] = [
  { href: '/dashboard/book', label: 'Reservar Cita', icon: Scissors },
  { href: '/dashboard/appointments', label: 'Mis Citas', icon: Calendar },
  { href: '/dashboard/credits', label: 'Crédito', icon: Wallet },
  { href: '/dashboard/opinions', label: 'Opiniones', icon: MessageSquare },
  { href: '/dashboard/messages', label: 'Mensajes', icon: MessageCircle },
  { href: '/dashboard/products', label: 'Productos', icon: ShoppingBag },
  { href: '/dashboard/profile', label: 'Mi Perfil', icon: User },
];

const barberNavItems: NavItem[] = [
  { href: '/dashboard', label: 'Panel', icon: LayoutDashboard },
  { href: '/dashboard/appointments', label: 'Mis Citas', icon: Calendar },
  { href: '/dashboard/credits', label: 'Crédito', icon: Wallet },
  { href: '/dashboard/schedule', label: 'Mi Horario', icon: Clock },
  { href: '/dashboard/turns', label: 'Turnos disponibles', icon: Calendar },
  { href: '/dashboard/month', label: 'Recortes del mes', icon: Scissors },
  { href: '/dashboard/messages', label: 'Mensajes', icon: MessageCircle },
  { href: '/dashboard/reminders', label: 'Recordatorios', icon: Clock },
  { href: '/dashboard/profile', label: 'Mi Perfil', icon: User },
];

function isNavActive(href: string, pathname: string) {
  return (href === '/dashboard' && pathname === href) || (href !== '/dashboard' && pathname.startsWith(href));
}

function findAdminGroupId(pathname: string) {
  return adminNavGroups.find((group) => group.items.some((item) => isNavActive(item.href, pathname)))?.id ?? null;
}

function UnreadBadge({ count }: { count: number }) {
  return (
    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
      {count}
    </span>
  );
}

function FlatNavLink({
  item,
  pathname,
  unread,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  unread: number;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const isActive = isNavActive(item.href, pathname);
  return (
    <Link
      href={item.href}
      aria-current={isActive ? 'page' : undefined}
      onClick={onNavigate}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
        isActive && 'bg-secondary text-primary',
        item.href === '/dashboard/messages' && unread > 0 && 'bg-accent font-semibold text-primary'
      )}
    >
      <Icon className="h-4 w-4" />
      <span className="flex-1">{item.label}</span>
      {item.href === '/dashboard/messages' && unread > 0 && <UnreadBadge count={unread} />}
    </Link>
  );
}

function AdminNavLink({
  item,
  pathname,
  unread,
  onNavigate,
  nested,
}: {
  item: NavItem;
  pathname: string;
  unread: number;
  onNavigate?: () => void;
  nested?: boolean;
}) {
  const Icon = item.icon;
  const isActive = isNavActive(item.href, pathname);
  return (
    <Link
      href={item.href}
      aria-current={isActive ? 'page' : undefined}
      onClick={onNavigate}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 transition-all',
        nested && 'pl-9',
        isActive
          ? 'bg-secondary font-medium text-primary'
          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
      )}
    >
      <Icon className="h-4 w-4" />
      <span className="flex-1">{item.label}</span>
      {item.href === '/dashboard/messages' && unread > 0 && <UnreadBadge count={unread} />}
    </Link>
  );
}

function filterByAccess<T extends { href: string }>(role: UserRole | null, items: T[]) {
  if (!role) return items;
  return items.filter((item) => canAccess(role, item.href));
}

export default function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
    const { role } = useAuth();
    const pathname = usePathname();
    const [unread, setUnread] = useState(0);
    const matchedGroupId = useMemo(() => (role === 'admin' ? findAdminGroupId(pathname) : null), [pathname, role]);
    const [openGroupId, setOpenGroupId] = useState<string | null>(matchedGroupId);

    useEffect(() => {
        if (matchedGroupId) setOpenGroupId(matchedGroupId);
    }, [matchedGroupId, pathname]);

    useEffect(() => {
        if (!role) return;
        let stopped = false;
        const load = async () => {
            if (document.hidden) return;
            try {
                const rows = await apiClient.get<{ id: string }[]>('/api/v1/messages/unread');
                if (!stopped) setUnread(rows.length);
            } catch {
                if (!stopped) setUnread(0);
            }
        };
        void load();
        const timer = window.setInterval(load, 3000);
        return () => {
            stopped = true;
            window.clearInterval(timer);
        };
    }, [role]);

    const getNavItems = () => {
        switch (role) {
            case 'superadmin':
                return superAdminNavItems;
            case 'barber':
                return barberNavItems;
            case 'client':
                return clientNavItems;
            default:
                return clientNavItems;
        }
    }
    const navItems = filterByAccess(role, getNavItems());
    const visibleAdminGroups = adminNavGroups
        .map((group) => ({ ...group, items: filterByAccess(role, group.items) }))
        .filter((group) => group.items.length > 0);
    const showAdminHome = !role || canAccess(role, adminHomeItem.href);
    const showAdminSettings = !role || canAccess(role, adminSettingsItem.href);
    const isAdmin = role === 'admin';

    const toggleGroup = (groupId: string) => {
        setOpenGroupId((current) => (current === groupId ? null : groupId));
    };

    return (
        <div className="flex h-full max-h-screen flex-col gap-2">
            <div className="flex h-16 items-center border-b px-6">
                <Link href="/dashboard" className="flex items-center gap-2 font-semibold font-headline">
                    <Scissors className="h-6 w-6 text-primary" />
                    <span className="">SGB Barberías</span>
                </Link>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto py-2">
                {isAdmin ? (
                    <>
                        <nav className="grid items-start gap-1 px-4 text-sm font-medium">
                            {showAdminHome && (
                                <AdminNavLink item={adminHomeItem} pathname={pathname} unread={unread} onNavigate={onNavigate} />
                            )}
                            {visibleAdminGroups.map((group) => {
                                const GroupIcon = group.icon;
                                const isOpen = openGroupId === group.id;
                                const showGroupBadge = group.id === 'atencion' && unread > 0 && !isOpen;
                                return (
                                    <div key={group.id}>
                                        <button
                                            type="button"
                                            aria-expanded={isOpen}
                                            onClick={() => toggleGroup(group.id)}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:bg-accent/60 hover:text-foreground"
                                        >
                                            <GroupIcon className="h-4 w-4" />
                                            <span className="flex-1 text-left">{group.label}</span>
                                            {showGroupBadge && <UnreadBadge count={unread} />}
                                            <ChevronDown
                                                className={cn(
                                                    'h-4 w-4 shrink-0 transition-transform duration-200',
                                                    isOpen && 'rotate-180'
                                                )}
                                            />
                                        </button>
                                        {isOpen && (
                                            <div className="mt-1 grid gap-1">
                                                {group.items.map((item) => (
                                                    <AdminNavLink
                                                        key={item.href}
                                                        item={item}
                                                        pathname={pathname}
                                                        unread={unread}
                                                        onNavigate={onNavigate}
                                                        nested
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </nav>
                        {showAdminSettings && (
                            <div className="mt-auto border-t border-border px-4 pt-3">
                                <AdminNavLink item={adminSettingsItem} pathname={pathname} unread={unread} onNavigate={onNavigate} />
                            </div>
                        )}
                    </>
                ) : (
                    <nav className="grid items-start px-4 text-sm font-medium">
                        {navItems.map((item) => (
                            <FlatNavLink
                                key={item.href}
                                item={item}
                                pathname={pathname}
                                unread={unread}
                                onNavigate={onNavigate}
                            />
                        ))}
                    </nav>
                )}
            </div>
        </div>
    );
}
