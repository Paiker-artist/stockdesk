import {
  db,
  isStockManaged,
  type Product,
  type Transaction,
  type TransactionItemRecord,
} from '@/lib/db';
import { shopYmd } from '@/lib/dates';
import { bilingualName } from '@/lib/product-names';

export type DiscountKind = 'percentage' | 'nominal';

export type CartLine = {
  product: Product;
  qty: number;
  discountType: DiscountKind;
  discountValue: number;
};

export type BillDiscount = {
  type: DiscountKind;
  value: number;
};

export function lineGross(line: CartLine): number {
  return line.product.price * line.qty;
}

export function applyDiscount(gross: number, type: DiscountKind, value: number): number {
  const safe = Math.max(0, value);
  const amount = type === 'percentage' ? (gross * Math.min(100, safe)) / 100 : safe;
  return Math.min(Math.max(0, amount), Math.max(0, gross));
}

export function lineDiscountAmount(line: CartLine): number {
  return applyDiscount(lineGross(line), line.discountType, line.discountValue);
}

export function lineSubtotal(line: CartLine): number {
  return Math.max(0, lineGross(line) - lineDiscountAmount(line));
}

export function cartSubtotal(cart: CartLine[]): number {
  return cart.reduce((sum, line) => sum + lineSubtotal(line), 0);
}

export function billDiscountAmount(cart: CartLine[], bill: BillDiscount): number {
  return applyDiscount(cartSubtotal(cart), bill.type, bill.value);
}

export function billTotal(cart: CartLine[], bill: BillDiscount): number {
  return Math.max(0, cartSubtotal(cart) - billDiscountAmount(cart, bill));
}

function lineNames(product: Product) {
  const { en, ur } = bilingualName(product);
  return {
    productName: en || ur,
    productNameUrdu: ur || undefined,
  };
}

async function nextInvoiceNumber(now: Date): Promise<string> {
  const prefix = `INV-${shopYmd(now)}-`;
  const todays = await db.transactions.filter((tx) => (tx.receiptNumber ?? '').startsWith(prefix)).count();
  return `${prefix}${String(todays + 1).padStart(4, '0')}`;
}

export async function completeSale(
  cart: CartLine[],
  bill: BillDiscount,
  extras: { customerName?: string; customerPhone?: string } = {},
) {
  if (cart.length === 0) {
    throw new Error('Cart is empty');
  }

  const cash = await db.paymentMethods.filter((pm) => pm.isDefault).first()
    ?? (await db.paymentMethods.toCollection().first());
  if (!cash?.id) {
    throw new Error('Payment method missing');
  }

  const subtotal = cartSubtotal(cart);
  const discountAmount = billDiscountAmount(cart, bill);
  const total = subtotal - discountAmount;
  const now = new Date();
  const receiptNumber = await nextInvoiceNumber(now);
  const customerName = extras.customerName?.trim() || 'Walk-in';
  const customerPhone = extras.customerPhone?.trim();

  return db.transaction('rw', db.products, db.transactions, db.transactionItems, async () => {
    for (const line of cart) {
      const fresh = await db.products.get(line.product.id!);
      if (!fresh || fresh.isDeleted === 1) {
        throw new Error(`${line.product.name} was not found`);
      }
      if (isStockManaged(fresh) && fresh.stock < line.qty) {
        throw new Error(`Not enough stock for ${fresh.name} — ${fresh.stock} left`);
      }
    }

    const tx: Transaction = {
      subtotal,
      discountType: discountAmount > 0 ? bill.type : null,
      discountValue: bill.value,
      discountAmount,
      total,
      paymentMethodId: cash.id!,
      paymentAmount: total,
      change: 0,
      profit: cart.reduce((sum, line) => sum + (line.product.price - (line.product.hpp || 0)) * line.qty, 0) - discountAmount,
      date: now,
      receiptNumber,
      status: 'completed',
      kind: 'sale',
      closedAt: now,
      customerName,
      remarks: customerPhone || undefined,
    };

    const txId = await db.transactions.add(tx) as number;

    const items: TransactionItemRecord[] = cart.map((line) => ({
      transactionId: txId,
      productId: line.product.id!,
      ...lineNames(line.product),
      quantity: line.qty,
      price: line.product.price,
      hpp: line.product.hpp || 0,
      discountType: lineDiscountAmount(line) > 0 ? line.discountType : null,
      discountValue: line.discountValue,
      discountAmount: lineDiscountAmount(line),
      subtotal: lineSubtotal(line),
      unit: line.product.unit || 'pcs',
    }));
    await db.transactionItems.bulkAdd(items);

    for (const line of cart) {
      const fresh = await db.products.get(line.product.id!);
      if (!fresh || !isStockManaged(fresh)) continue;
      await db.products.update(fresh.id!, {
        stock: fresh.stock - line.qty,
        updatedAt: now,
      });
    }

    return { transaction: { ...tx, id: txId }, items };
  });
}

async function nextQuoteNumber(now: Date): Promise<string> {
  const prefix = `QTN-${shopYmd(now)}-`;
  const todays = await db.transactions.filter((tx) => (tx.receiptNumber ?? '').startsWith(prefix)).count();
  return `${prefix}${String(todays + 1).padStart(4, '0')}`;
}

export async function completeQuote(
  cart: CartLine[],
  bill: BillDiscount,
  extras: { customerName?: string; customerPhone?: string } = {},
) {
  if (cart.length === 0) {
    throw new Error('Cart is empty');
  }

  const cash = await db.paymentMethods.filter((pm) => pm.isDefault).first()
    ?? (await db.paymentMethods.toCollection().first());
  const subtotal = cartSubtotal(cart);
  const discountAmount = billDiscountAmount(cart, bill);
  const total = subtotal - discountAmount;
  const now = new Date();
  const receiptNumber = await nextQuoteNumber(now);
  const customerName = extras.customerName?.trim() || 'Walk-in';
  const customerPhone = extras.customerPhone?.trim();

  const tx: Transaction = {
    subtotal,
    discountType: discountAmount > 0 ? bill.type : null,
    discountValue: bill.value,
    discountAmount,
    total,
    paymentMethodId: cash?.id ?? 0,
    paymentAmount: 0,
    change: 0,
    profit: 0,
    date: now,
    receiptNumber,
    status: 'completed',
    kind: 'quote',
    closedAt: now,
    customerName,
    remarks: customerPhone || undefined,
  };

  const txId = await db.transactions.add(tx) as number;
  const items: TransactionItemRecord[] = cart.map((line) => ({
    transactionId: txId,
    productId: line.product.id!,
    ...lineNames(line.product),
    quantity: line.qty,
    price: line.product.price,
    hpp: line.product.hpp || 0,
    discountType: lineDiscountAmount(line) > 0 ? line.discountType : null,
    discountValue: line.discountValue,
    discountAmount: lineDiscountAmount(line),
    subtotal: lineSubtotal(line),
    unit: line.product.unit || 'pcs',
  }));
  await db.transactionItems.bulkAdd(items);
  return { transaction: { ...tx, id: txId }, items };
}

export function netUnitPrice(item: TransactionItemRecord, bill: Transaction): number {
  if (!item.quantity) return 0;
  const lineShare = bill.subtotal > 0 ? item.subtotal / bill.subtotal : 0;
  const billDiscShare = lineShare * (bill.discountAmount || 0);
  return (item.subtotal - billDiscShare) / item.quantity;
}

export async function returnedQtyByProduct(originalTxId: number): Promise<Map<number, number>> {
  const returns = await db.transactions
    .filter((tx) => tx.kind === 'return' && tx.originalTransactionId === originalTxId)
    .toArray();
  const map = new Map<number, number>();
  for (const ret of returns) {
    if (!ret.id) continue;
    const lines = await db.transactionItems.where('transactionId').equals(ret.id).toArray();
    for (const line of lines) {
      map.set(line.productId, (map.get(line.productId) ?? 0) + line.quantity);
    }
  }
  return map;
}

async function nextReturnNumber(now: Date): Promise<string> {
  const prefix = `RET-${shopYmd(now)}-`;
  const todays = await db.transactions.filter((tx) => (tx.receiptNumber ?? '').startsWith(prefix)).count();
  return `${prefix}${String(todays + 1).padStart(4, '0')}`;
}

export async function completeReturn(
  original: Transaction,
  originalItems: TransactionItemRecord[],
  qtyByProductId: Record<number, number>,
) {
  if (!original.id) throw new Error('Bill not found');
  if (original.kind === 'return' || original.kind === 'quote') {
    throw new Error('Cannot return a return memo');
  }

  const already = await returnedQtyByProduct(original.id);
  const lines = originalItems
    .map((item) => {
      const want = Math.max(0, qtyByProductId[item.productId] ?? 0);
      const left = Math.max(0, item.quantity - (already.get(item.productId) ?? 0));
      const qty = Math.min(want, left);
      const unit = netUnitPrice(item, original);
      return { item, qty, refund: unit * qty };
    })
    .filter((line) => line.qty > 0);

  if (lines.length === 0) {
    throw new Error('Select items to return');
  }

  const refundTotal = lines.reduce((sum, line) => sum + line.refund, 0);
  const now = new Date();
  const receiptNumber = await nextReturnNumber(now);
  const cash = await db.paymentMethods.filter((pm) => pm.isDefault).first()
    ?? (await db.paymentMethods.toCollection().first());

  return db.transaction('rw', db.products, db.transactions, db.transactionItems, db.stockIns, async () => {
    const tx: Transaction = {
      subtotal: -refundTotal,
      discountType: null,
      discountValue: 0,
      discountAmount: 0,
      total: -refundTotal,
      paymentMethodId: cash?.id ?? 0,
      paymentAmount: -refundTotal,
      change: 0,
      profit: -refundTotal,
      date: now,
      receiptNumber,
      status: 'completed',
      kind: 'return',
      originalTransactionId: original.id,
      originalReceiptNumber: original.receiptNumber,
      closedAt: now,
      customerName: original.customerName,
      remarks: original.remarks,
    };

    const txId = await db.transactions.add(tx) as number;
    const items: TransactionItemRecord[] = lines.map((line) => ({
      transactionId: txId,
      productId: line.item.productId,
      productName: line.item.productName,
      productNameUrdu: line.item.productNameUrdu,
      quantity: line.qty,
      price: line.item.quantity ? Math.abs(line.refund / line.qty) : line.item.price,
      hpp: line.item.hpp || 0,
      discountType: null,
      discountValue: 0,
      discountAmount: 0,
      subtotal: -line.refund,
      unit: line.item.unit || 'pcs',
      notes: `Return of ${original.receiptNumber}`,
    }));
    await db.transactionItems.bulkAdd(items);

    for (const line of lines) {
      const product = await db.products.get(line.item.productId);
      if (!product) continue;
      await db.products.update(product.id!, {
        stock: product.stock + line.qty,
        updatedAt: now,
      });
      await db.stockIns.add({
        productId: product.id!,
        supplierId: 0,
        quantity: line.qty,
        buyPrice: 0,
        totalPrice: 0,
        date: now,
        notes: `Return ${receiptNumber} from ${original.receiptNumber}`,
      });
    }

    return { transaction: { ...tx, id: txId }, items };
  });
}
