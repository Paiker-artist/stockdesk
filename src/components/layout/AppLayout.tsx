import { Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Droplets } from 'lucide-react';
import { ensureStarterItems, seedDefaultData } from '@/lib/db';
import { APP_VERSION } from '@/lib/app-version';
import { SHOP_NAME_EN, SHOP_NAME_UR } from '@/lib/shop';
import BottomNav from './BottomNav';
import ShopBackdrop from '@/components/ShopBackdrop';

export default function AppLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const done = () => {
      if (alive) setReady(true);
    };
    const timer = window.setTimeout(done, 2000);
    seedDefaultData()
      .then(() => ensureStarterItems())
      .catch((error) => {
        console.error('[Stockdesk] setup failed', error);
      })
      .finally(() => {
        window.clearTimeout(timer);
        done();
      });
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-lg font-semibold text-muted-foreground">
        <Droplets className="h-10 w-10 text-primary" />
        Loading Stockdesk…
      </div>
    );
  }

  return (
    <div className="relative mx-auto min-h-screen w-full max-w-7xl">
      <ShopBackdrop />
      <div className="relative border-b border-primary/20 bg-card/90 px-4 py-2 backdrop-blur-sm">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="shop-title text-sm font-bold uppercase tracking-wide text-primary">{SHOP_NAME_EN}</p>
            <p dir="rtl" lang="ur" className="urdu text-xs font-bold text-primary">{SHOP_NAME_UR}</p>
          </div>
          <p className="text-[11px] font-semibold text-muted-foreground">v{APP_VERSION}</p>
        </div>
      </div>
      <main className="relative pb-28">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
