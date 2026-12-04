import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import ItemGlyph from '@/components/ItemGlyph';
import { toast } from 'sonner';
import { db, isStockManaged, type Product, type StoreSettings, type Transaction, type TransactionItemRecord } from '@/lib/db';
import {
  billDiscountAmount,
  billTotal,
  cartSubtotal,
  completeQuote,
  completeSale,
  lineDiscountAmount,
  lineSubtotal,
  type BillDiscount,
  type CartLine,
  type DiscountKind,
} from '@/lib/checkout';
import { rs } from '@/lib/money';
import QtyStepper from '@/components/QtyStepper';
import DiscountField from '@/components/DiscountField';
import SimpleReceipt from '@/components/SimpleReceipt';
import { BiLine, BiRow } from '@/components/BiText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import ProductName from '@/components/ProductName';
import ItemSearch from '@/components/ItemSearch';
import { matchesProductQuery } from '@/lib/product-names';

export default function Sell() {
  const products = useLiveQuery(() => db.products.filter((p) => p.isDeleted !== 1).sortBy('name'));
  const storeSettings = useLiveQuery(() => db.storeSettings.toCollection().first());
  const [cart, setCart] = useState<CartLine[]>([]);
  const [billDiscount, setBillDiscount] = useState<BillDiscount>({ type: 'nominal', value: 0 });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState<{
    transaction: Transaction;
    items: TransactionItemRecord[];
    store?: StoreSettings;
  } | null>(null);

  const addProduct = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((line) => line.product.id === product.id);
      if (!existing) return [...prev, { product, qty: 1, discountType: 'nominal', discountValue: 0 }];
      return prev.map((line) => (line.product.id === product.id ? { ...line, qty: line.qty + 1 } : line));
    });
  };

  const updateQty = (productId: number, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((line) => line.product.id !== productId);
      return prev.map((line) => (line.product.id === productId ? { ...line, qty } : line));
    });
  };

  const updateLineDiscount = (productId: number, patch: Partial<Pick<CartLine, 'discountType' | 'discountValue'>>) => {
    setCart((prev) => prev.map((line) => (line.product.id === productId ? { ...line, ...patch } : line)));
  };

  const subtotal = cartSubtotal(cart);
  const billOff = billDiscountAmount(cart, billDiscount);
  const total = billTotal(cart, billDiscount);

  const finishCart = async (mode: 'sale' | 'quote') => {
    setSaving(true);
    try {
      const extras = { customerName, customerPhone };
      const result = mode === 'quote'
        ? await completeQuote(cart, billDiscount, extras)
        : await completeSale(cart, billDiscount, extras);
      setReceipt({ ...result, store: storeSettings });
      setCart([]);
      setBillDiscount({ type: 'nominal', value: 0 });
      setCustomerName('');
      setCustomerPhone('');
      setConfirmOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : mode === 'quote' ? 'Could not save the quote' : 'Could not save the bill');
    } finally {
      setSaving(false);
    }
  };

  const tiles = useMemo(
    () => (products ?? []).filter((product) => matchesProductQuery(product, query)),
    [products, query],
  );

  return (
    <div>
      <header className="px-4 pb-2 pt-5">
        <h1 className="text-3xl font-extrabold"><BiRow en="Sell" ur="فروخت" /></h1>
        <p className="text-muted-foreground"><BiRow en="Tap an item to add it" ur="آئٹم دبائیں" /></p>
        <div className="mt-3">
          <ItemSearch value={query} onChange={setQuery} />
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 px-4 pb-40 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {products && tiles.length === 0 && (
          <p className="col-span-full py-12 text-center text-lg text-muted-foreground">
            {query.trim()
              ? <BiLine en="No matching items" ur="کوئی آئٹم نہیں ملا" />
              : <BiLine en="Add items in Stock first" ur="پہلے مال میں آئٹم لگائیں" />}
          </p>
        )}
        {tiles.map((product) => {
          const out = isStockManaged(product) && product.stock <= 0;
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => addProduct(product)}
              className={cn(
                'flex min-h-[260px] flex-col overflow-hidden rounded-2xl border border-primary/15 bg-card text-left shadow-sm active:scale-[0.98]',
                out && 'opacity-70',
              )}
            >
              <div className="flex h-24 shrink-0 items-center justify-center overflow-hidden bg-[hsl(32_12%_90%)]">
                {product.photo ? (
                  <img src={product.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <ItemGlyph />
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <ProductName name={product.name} nameUrdu={product.nameUrdu} full className="text-base font-bold" />
                <p className="text-lg font-extrabold leading-none text-primary">{rs(product.price)}</p>
                {out ? (
                  <BiLine en="Out of stock" ur="ختم" className="mt-auto text-sm text-muted-foreground" urClassName="text-sm" />
                ) : (
                  <p className="mt-auto text-sm text-muted-foreground">{product.stock} {product.unit || 'pcs'}</p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {cart.length > 0 && (
        <div className="fixed bottom-24 left-0 right-0 z-40 mx-auto max-w-7xl border-t bg-card p-4 shadow-2xl">
          <div className="mb-3 max-h-40 space-y-2 overflow-auto">
            {cart.map((line) => (
              <div key={line.product.id} className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <ProductName name={line.product.name} nameUrdu={line.product.nameUrdu} compact />
                  <p className="text-sm text-muted-foreground">{rs(lineSubtotal(line))}</p>
                </div>
                <QtyStepper
                  size="md"
                  value={line.qty}
                  min={0}
                  onChange={(qty) => updateQty(line.product.id!, qty)}
                />
              </div>
            ))}
          </div>
          <Button className="h-14 w-full text-lg font-extrabold" onClick={() => setConfirmOpen(true)}>
            <BiLine en={`Bill / Quote · ${rs(total)}`} ur="بل / کوٹیشن" />
          </Button>
        </div>
      )}

      {confirmOpen && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-card">
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <h2 className="text-2xl font-extrabold"><BiLine en={`Total ${rs(total)}`} ur="کل" /></h2>
              <p className="mt-1 text-muted-foreground"><BiLine en={`After item discounts: ${rs(subtotal)}`} ur="رعایت کے بعد" /></p>
              <label className="mt-4 block text-sm font-bold"><BiLine en="Customer name" ur="گاہک کا نام" /></label>
              <Input className="h-12 text-lg" placeholder="Walk-in / گاہک" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
              <label className="mt-3 block text-sm font-bold"><BiLine en="Customer phone" ur="گاہک کا فون" /></label>
              <Input className="h-12 text-lg" inputMode="tel" placeholder="Optional / اختیاری" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />

              <p className="mt-5 text-sm font-extrabold uppercase tracking-wide text-muted-foreground"><BiLine en="Item discount" ur="آئٹم رعایت" /></p>
              <div className="mt-2 space-y-4">
                {cart.map((line) => (
                  <div key={line.product.id} className="rounded-xl border border-primary/15 p-3">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <ProductName name={line.product.name} nameUrdu={line.product.nameUrdu} className="font-bold" />
                      <p className="text-sm font-semibold">{rs(lineSubtotal(line))}</p>
                    </div>
                    <DiscountField
                      kind={line.discountType}
                      value={line.discountValue}
                      rupeesOff={lineDiscountAmount(line)}
                      onKindChange={(discountType: DiscountKind) => updateLineDiscount(line.product.id!, { discountType, discountValue: 0 })}
                      onValueChange={(discountValue) => updateLineDiscount(line.product.id!, { discountValue })}
                    />
                  </div>
                ))}
              </div>

              <p className="mt-5 text-sm font-extrabold uppercase tracking-wide text-muted-foreground"><BiLine en="Bill discount" ur="بل رعایت" /></p>
              <div className="mt-2 pb-2">
                <DiscountField
                  kind={billDiscount.type}
                  value={billDiscount.value}
                  rupeesOff={billOff}
                  onKindChange={(type) => setBillDiscount({ type, value: 0 })}
                  onValueChange={(value) => setBillDiscount((prev) => ({ ...prev, value }))}
                />
              </div>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-3 border-t bg-card p-4">
              <Button type="button" variant="secondary" className="h-14 text-lg" onClick={() => setConfirmOpen(false)}>
                <BiLine en="Cancel" ur="منسوخ" />
              </Button>
              <Button type="button" variant="secondary" className="h-14 text-lg font-extrabold" disabled={saving} onClick={() => finishCart('quote')}>
                <BiLine en="Quote" ur="کوٹیشن" />
              </Button>
              <Button type="button" className="col-span-2 h-14 text-lg font-extrabold" disabled={saving} onClick={() => finishCart('sale')}>
                <BiLine en="Make bill" ur="بل بنائیں" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {receipt && (
        <SimpleReceipt
          open
          onClose={() => setReceipt(null)}
          transaction={receipt.transaction}
          items={receipt.items}
          storeSettings={receipt.store}
        />
      )}
    </div>
  );
}
