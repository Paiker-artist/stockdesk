import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { endOfMonth, format, startOfMonth } from 'date-fns';
import { db, isStockManaged, productMinStock } from '@/lib/db';
import { backupFileName, buildBackupJsonString, restoreFromBackupData, validateBackupData } from '@/lib/backup';
import { rs } from '@/lib/money';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import ProductName from '@/components/ProductName';
import { BiRow } from '@/components/BiText';
import { SHOP_ADDRESS_EN, SHOP_NAME_EN, SHOP_PHONE } from '@/lib/shop';

export default function AlertsReports() {
  const navigate = useNavigate();
  const products = useLiveQuery(() => db.products.filter((p) => p.isDeleted === 0).toArray());
  const transactions = useLiveQuery(() => db.transactions.where('status').equals('completed').toArray());
  const items = useLiveQuery(() => db.transactionItems.toArray());
  const storeSettings = useLiveQuery(() => db.storeSettings.toCollection().first());
  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopNtn, setShopNtn] = useState('');
  const [shopStrn, setShopStrn] = useState('');
  const [shopLoaded, setShopLoaded] = useState(false);
  const now = new Date();
  const [from, setFrom] = useState(format(startOfMonth(now), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(endOfMonth(now), 'yyyy-MM-dd'));

  const alerts = useMemo(() => {
    return (products ?? [])
      .filter((p) => isStockManaged(p) && p.stock <= productMinStock(p))
      .sort((a, b) => a.stock - b.stock);
  }, [products]);

  const range = useMemo(() => {
    const start = new Date(`${from}T00:00:00`).getTime();
    const end = new Date(`${to}T23:59:59`).getTime();
    const bills = (transactions ?? []).filter((tx) => {
      if (tx.kind === 'quote') return false;
      const t = new Date(tx.date).getTime();
      return t >= start && t <= end;
    });
    const kindById = new Map(bills.map((tx) => [tx.id, tx.kind]));
    const billIds = new Set(bills.map((tx) => tx.id));
    const sold = new Map<string, { name: string; qty: number; rupees: number }>();
    for (const item of items ?? []) {
      if (!billIds.has(item.transactionId)) continue;
      const prev = sold.get(item.productName) ?? { name: item.productName, qty: 0, rupees: 0 };
      const sign = kindById.get(item.transactionId) === 'return' ? -1 : 1;
      prev.qty += sign * item.quantity;
      prev.rupees += item.subtotal;
      sold.set(item.productName, prev);
    }
    return {
      count: bills.length,
      total: bills.reduce((sum, tx) => sum + tx.total, 0),
      items: [...sold.values()].sort((a, b) => b.rupees - a.rupees),
    };
  }, [from, to, transactions, items]);

  const thisMonth = useMemo(() => {
    const start = startOfMonth(now).getTime();
    const end = endOfMonth(now).getTime();
    const bills = (transactions ?? []).filter((tx) => {
      if (tx.kind === 'quote') return false;
      const t = new Date(tx.date).getTime();
      return t >= start && t <= end;
    });
    return {
      count: bills.length,
      total: bills.reduce((sum, tx) => sum + tx.total, 0),
    };
  }, [transactions, now]);

  const exportBackup = async () => {
    const json = await buildBackupJsonString();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup file saved');
  };

  const importBackup = async (file?: File) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      validateBackupData(data);
      await restoreFromBackupData(data);
      toast.success('Backup restored');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Backup file is not valid');
    }
  };

  const printReport = () => window.print();

  useEffect(() => {
    if (!storeSettings || shopLoaded) return;
    setShopName(storeSettings.storeName || '');
    setShopAddress(storeSettings.address || '');
    setShopPhone(storeSettings.phone || '');
    setShopNtn(storeSettings.ntn || '');
    setShopStrn(storeSettings.strn || '');
    setShopLoaded(true);
  }, [storeSettings, shopLoaded]);

  const saveShop = async () => {
    if (!storeSettings?.id) return;
    await db.storeSettings.update(storeSettings.id, {
      storeName: shopName.trim() || SHOP_NAME_EN,
      address: shopAddress.trim() || SHOP_ADDRESS_EN,
      phone: shopPhone.trim() || SHOP_PHONE,
      ntn: shopNtn.trim(),
      strn: shopStrn.trim(),
    });
    toast.success('Shop details saved');
  };

  return (
    <div className="px-4 pb-8 pt-5">
      <h1 className="text-3xl font-extrabold"><BiRow en="Alerts + Reports" ur="الرٹ اور رپورٹ" /></h1>
      <p className="text-muted-foreground"><BiRow en="Low stock and sales" ur="کم مال اور فروخت" /></p>

      <section className="mt-5 rounded-2xl border border-primary/15 bg-card p-4 print:hidden">
        <h2 className="text-xl font-extrabold">Notifications</h2>
        {alerts.length === 0 && <p className="mt-2 text-muted-foreground">Stock looks fine</p>}
        <div className="mt-3 space-y-2">
          {alerts.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => navigate('/stock')}
              className="flex w-full items-center justify-between rounded-xl bg-destructive/10 px-3 py-3 text-left"
            >
              <span className="font-bold">
                <span className="block">{product.stock <= 0 ? 'Out of stock' : 'Low stock'}</span>
                <ProductName name={product.name} nameUrdu={product.nameUrdu} />
              </span>
              <span className="font-extrabold">{product.stock} left</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-primary/15 bg-card p-4">
        <h2 className="text-xl font-extrabold">This month</h2>
        <p className="mt-2 text-3xl font-extrabold">{rs(thisMonth.total)}</p>
        <p className="text-muted-foreground">{thisMonth.count} bills</p>
      </section>

      <section className="mt-5 rounded-2xl border border-primary/15 bg-card p-4">
        <h2 className="text-xl font-extrabold">Custom report</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 print:hidden">
          <label className="text-sm font-bold">
            From
            <Input type="date" className="mt-1 h-12" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="text-sm font-bold">
            To
            <Input type="date" className="mt-1 h-12" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <div className="mt-4">
          <p className="text-2xl font-extrabold">{rs(range.total)}</p>
          <p className="text-muted-foreground">{range.count} bills · {from} → {to}</p>
        </div>
        <div className="mt-3 space-y-2">
          {range.items.map((row) => (
            <div key={row.name} className="flex justify-between gap-2 text-base">
              <span className="font-semibold">{row.name} × {row.qty}</span>
              <span className="font-bold">{rs(row.rupees)}</span>
            </div>
          ))}
        </div>
        <Button type="button" className="mt-4 h-12 w-full font-bold print:hidden" onClick={printReport}>
          Print report
        </Button>
      </section>

      <section className="mt-5 rounded-2xl border border-primary/15 bg-card p-4 print:hidden">
        <h2 className="text-xl font-extrabold">Shop details</h2>
        <p className="text-sm text-muted-foreground">Printed on every cash memo</p>
        <label className="mt-3 block text-sm font-bold">Shop name</label>
        <Input className="h-12" value={shopName} onChange={(e) => setShopName(e.target.value)} />
        <label className="mt-3 block text-sm font-bold">Address</label>
        <Input className="h-12" value={shopAddress} onChange={(e) => setShopAddress(e.target.value)} />
        <label className="mt-3 block text-sm font-bold">Phone</label>
        <Input className="h-12" value={shopPhone} onChange={(e) => setShopPhone(e.target.value)} />
        <label className="mt-3 block text-sm font-bold">NTN</label>
        <Input className="h-12" value={shopNtn} onChange={(e) => setShopNtn(e.target.value)} />
        <label className="mt-3 block text-sm font-bold">STRN</label>
        <Input className="h-12" value={shopStrn} onChange={(e) => setShopStrn(e.target.value)} />
        <Button type="button" className="mt-4 h-12 w-full font-bold" onClick={saveShop}>
          Save shop
        </Button>
      </section>

      <section className="mt-5 rounded-2xl border border-primary/15 bg-card p-4 print:hidden">
        <h2 className="text-xl font-extrabold">Backup</h2>
        <p className="text-sm text-muted-foreground">Save a JSON file to a USB drive</p>
        <Button type="button" className="mt-3 h-12 w-full font-bold" onClick={exportBackup}>
          Save backup
        </Button>
        <label className="mt-3 flex h-12 w-full cursor-pointer items-center justify-center rounded-md bg-secondary font-bold">
          Restore backup
          <input type="file" accept="application/json" className="hidden" onChange={(e) => importBackup(e.target.files?.[0])} />
        </label>
      </section>
    </div>
  );
}
