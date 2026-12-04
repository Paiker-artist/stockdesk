import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { startOfDay } from 'date-fns';
import { toast } from 'sonner';
import { db, type Transaction, type TransactionItemRecord } from '@/lib/db';
import { completeReturn, netUnitPrice } from '@/lib/checkout';
import { rs } from '@/lib/money';
import { formatShopDateTime } from '@/lib/dates';
import SimpleReceipt from '@/components/SimpleReceipt';
import ProductName from '@/components/ProductName';
import QtyStepper from '@/components/QtyStepper';
import { BiLine, BiRow } from '@/components/BiText';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type OpenBill = { tx: Transaction; items: TransactionItemRecord[] };

function isReturn(tx: Transaction) {
  return tx.kind === 'return';
}

function isQuote(tx: Transaction) {
  return tx.kind === 'quote';
}

export default function Bills() {
  const [todayOnly, setTodayOnly] = useState(true);
  const [showQuotes, setShowQuotes] = useState(false);
  const [open, setOpen] = useState<OpenBill | null>(null);
  const [returning, setReturning] = useState<OpenBill | null>(null);
  const [qtyByProduct, setQtyByProduct] = useState<Record<number, number>>({});
  const [saving, setSaving] = useState(false);
  const storeSettings = useLiveQuery(() => db.storeSettings.toCollection().first());
  const bills = useLiveQuery(() => db.transactions.where('status').equals('completed').reverse().sortBy('date'));
  const items = useLiveQuery(() => db.transactionItems.toArray());

  const visible = useMemo(() => {
    const start = startOfDay(new Date()).getTime();
    return (bills ?? []).filter((tx) => {
      if (todayOnly && new Date(tx.date).getTime() < start) return false;
      return showQuotes ? isQuote(tx) : !isQuote(tx);
    });
  }, [bills, todayOnly, showQuotes]);

  const remainingLines = useMemo(() => {
    if (!returning) return [];
    const returnIds = new Set(
      (bills ?? [])
        .filter((tx) => tx.kind === 'return' && tx.originalTransactionId === returning.tx.id)
        .map((tx) => tx.id),
    );
    const already = new Map<number, number>();
    for (const item of items ?? []) {
      if (!returnIds.has(item.transactionId)) continue;
      already.set(item.productId, (already.get(item.productId) ?? 0) + item.quantity);
    }
    return returning.items.map((item) => ({
      item,
      remaining: Math.max(0, item.quantity - (already.get(item.productId) ?? 0)),
      unitRefund: netUnitPrice(item, returning.tx),
    }));
  }, [returning, bills, items]);

  const refundTotal = remainingLines.reduce(
    (sum, line) => sum + line.unitRefund * (qtyByProduct[line.item.productId] ?? 0),
    0,
  );

  const openBill = (tx: Transaction) => {
    const txItems = (items ?? []).filter((item) => item.transactionId === tx.id);
    setOpen({ tx, items: txItems });
  };

  const startReturn = (bill: OpenBill) => {
    setOpen(null);
    setReturning(bill);
    const returnIds = new Set(
      (bills ?? [])
        .filter((tx) => tx.kind === 'return' && tx.originalTransactionId === bill.tx.id)
        .map((tx) => tx.id),
    );
    const already = new Map<number, number>();
    for (const item of items ?? []) {
      if (!returnIds.has(item.transactionId)) continue;
      already.set(item.productId, (already.get(item.productId) ?? 0) + item.quantity);
    }
    const next: Record<number, number> = {};
    for (const item of bill.items) {
      next[item.productId] = Math.max(0, item.quantity - (already.get(item.productId) ?? 0));
    }
    setQtyByProduct(next);
  };

  const canReturn = (tx: Transaction) => {
    if (isReturn(tx) || isQuote(tx) || !tx.id) return false;
    const origItems = (items ?? []).filter((item) => item.transactionId === tx.id);
    const returnIds = new Set(
      (bills ?? [])
        .filter((other) => other.kind === 'return' && other.originalTransactionId === tx.id)
        .map((other) => other.id),
    );
    const already = new Map<number, number>();
    for (const item of items ?? []) {
      if (!returnIds.has(item.transactionId)) continue;
      already.set(item.productId, (already.get(item.productId) ?? 0) + item.quantity);
    }
    return origItems.some((item) => item.quantity > (already.get(item.productId) ?? 0));
  };

  const handleReturn = async () => {
    if (!returning) return;
    setSaving(true);
    try {
      const result = await completeReturn(returning.tx, returning.items, qtyByProduct);
      setReturning(null);
      setOpen({ tx: result.transaction, items: result.items });
      toast.success('Return saved. Stock put back.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Return failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 pb-8 pt-5">
      <h1 className="text-3xl font-extrabold"><BiRow en="Bills" ur="بل" /></h1>
      <p className="text-muted-foreground"><BiRow en="Tap to print, quote, or return" ur="پرنٹ، کوٹیشن یا واپسی" /></p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button type="button" variant={!showQuotes ? 'default' : 'secondary'} className="h-12 font-bold" onClick={() => setShowQuotes(false)}>
          <BiLine en="Bills" ur="بل" />
        </Button>
        <Button type="button" variant={showQuotes ? 'default' : 'secondary'} className="h-12 font-bold" onClick={() => setShowQuotes(true)}>
          <BiLine en="Quotes" ur="کوٹیشن" />
        </Button>
        <Button type="button" variant={todayOnly ? 'default' : 'secondary'} className="h-12 font-bold" onClick={() => setTodayOnly(true)}>
          <BiLine en="Today" ur="آج" />
        </Button>
        <Button type="button" variant={!todayOnly ? 'default' : 'secondary'} className="h-12 font-bold" onClick={() => setTodayOnly(false)}>
          <BiLine en="All" ur="سب" />
        </Button>
      </div>
      <div className="mt-4 space-y-3">
        {bills && visible.length === 0 && (
          <p className="py-10 text-center text-lg text-muted-foreground">
            {showQuotes
              ? <BiLine en="No quotes yet" ur="ابھی کوٹیشن نہیں" />
              : <BiLine en="No bills yet" ur="ابھی بل نہیں" />}
          </p>
        )}
        {visible.map((tx) => (
          <button
            key={tx.id}
            type="button"
            onClick={() => openBill(tx)}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl border bg-card p-4 text-left shadow-sm',
              isReturn(tx) && 'border-amber-400/60',
              isQuote(tx) && 'border-primary/40',
            )}
          >
            <div>
              <p className="font-extrabold">{tx.receiptNumber}</p>
              <p className="text-sm text-muted-foreground">
                {formatShopDateTime(tx.date)}
                {tx.customerName ? ` · ${tx.customerName}` : ''}
                {isReturn(tx) && tx.originalReceiptNumber ? ` · Return of ${tx.originalReceiptNumber}` : ''}
                {isQuote(tx) ? <BiLine en="Quote" ur="کوٹیشن" /> : ''}
              </p>
            </div>
            <p className={cn('text-xl font-extrabold', isReturn(tx) && 'text-amber-800')}>{rs(tx.total)}</p>
          </button>
        ))}
      </div>

      {open && (
        <SimpleReceipt
          open
          onClose={() => setOpen(null)}
          transaction={open.tx}
          items={open.items}
          storeSettings={storeSettings}
          onReturn={canReturn(open.tx) ? () => startReturn(open) : undefined}
        />
      )}

      {returning && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-card">
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <h2 className="text-2xl font-extrabold"><BiLine en="Return items" ur="مال واپس" /></h2>
              <p className="mt-1 text-muted-foreground">
                <BiLine en={`From ${returning.tx.receiptNumber}. Stock goes back.`} ur="مال واپس ہوگا۔" />
              </p>
              <div className="mt-4 space-y-4">
                {remainingLines.map((line) => (
                  <div key={line.item.productId} className="rounded-xl border p-3">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div>
                        <ProductName productName={line.item.productName} productNameUrdu={line.item.productNameUrdu} className="font-bold" />
                        <p className="text-sm text-muted-foreground">
                          {line.remaining} left to return · {rs(line.unitRefund)} each
                        </p>
                      </div>
                    </div>
                    {line.remaining > 0 ? (
                      <QtyStepper
                        value={qtyByProduct[line.item.productId] ?? 0}
                        min={0}
                        max={line.remaining}
                        size="md"
                        onChange={(qty) => setQtyByProduct((prev) => ({ ...prev, [line.item.productId]: qty }))}
                      />
                    ) : (
                      <p className="text-sm font-bold text-muted-foreground">Already returned</p>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xl font-extrabold"><BiLine en={`Refund: ${rs(refundTotal)}`} ur="واپسی" /></p>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-3 border-t bg-card p-4">
              <Button type="button" variant="secondary" className="h-14 text-lg" onClick={() => setReturning(null)}>
                <BiLine en="Cancel" ur="منسوخ" />
              </Button>
              <Button type="button" className="h-14 text-lg font-extrabold" disabled={saving || refundTotal <= 0} onClick={handleReturn}>
                <BiLine en="Confirm" ur="ٹھیک ہے" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
