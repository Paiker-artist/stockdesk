import { Bell, Receipt, ShoppingCart, Wrench } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { cn } from '@/lib/utils';
import { db, isStockManaged, productMinStock } from '@/lib/db';
import { BiStack } from '@/components/BiText';

const navItems = [
  { to: '/', icon: ShoppingCart, label: 'Sell', ur: 'فروخت', end: true },
  { to: '/stock', icon: Wrench, label: 'Stock', ur: 'مال' },
  { to: '/bills', icon: Receipt, label: 'Bills', ur: 'بل' },
  { to: '/alerts', icon: Bell, label: 'Alerts', ur: 'الرٹ' },
];

export default function BottomNav() {
  const alertCount = useLiveQuery(async () => {
    const products = await db.products.filter((p) => p.isDeleted === 0 && isStockManaged(p)).toArray();
    return products.filter((p) => p.stock <= productMinStock(p)).length;
  }, []) ?? 0;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-primary/20 bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm">
      <div className="mx-auto flex h-24 max-w-7xl items-stretch justify-around px-2">
        {navItems.map(({ to, icon: Icon, label, ur, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'relative flex min-w-[72px] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 text-sm font-bold',
                isActive ? 'text-primary' : 'text-muted-foreground',
              )
            }
          >
            {({ isActive }) => (
              <>
                <div className={cn('relative flex h-11 w-11 items-center justify-center rounded-full', isActive && 'bg-primary/10')}>
                  <Icon className="h-7 w-7" strokeWidth={isActive ? 2.5 : 2} />
                  {label === 'Alerts' && alertCount > 0 && (
                    <span className="absolute -right-1 -top-1 min-w-[1.25rem] rounded-full bg-destructive px-1 text-center text-[11px] font-bold text-destructive-foreground">
                      {alertCount}
                    </span>
                  )}
                </div>
                <BiStack en={label} ur={ur} className="items-center text-center text-xs" urClassName="text-[11px] font-semibold" />
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
