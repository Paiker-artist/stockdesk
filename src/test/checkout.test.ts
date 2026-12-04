import { beforeEach, describe, expect, it } from 'vitest';
import { db, seedDefaultData } from '@/lib/db';
import { completeQuote, completeReturn, completeSale } from '@/lib/checkout';

describe('completeSale', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await seedDefaultData();
  });

  it('writes a bill and subtracts stock in one go', async () => {
    const category = await db.categories.toCollection().first();
    const id = await db.products.add({
      name: 'Chai',
      sku: 'TEST-1',
      categoryId: category!.id!,
      price: 100,
      hpp: 0,
      stock: 10,
      minStock: 5,
      trackStock: true,
      unit: 'pcs',
      createdAt: new Date(),
      updatedAt: new Date(),
      isDeleted: 0,
      deletedAt: null,
    });
    const product = await db.products.get(id);
    const result = await completeSale(
      [{ product: product!, qty: 3, discountType: 'nominal', discountValue: 10 }],
      { type: 'nominal', value: 20 },
    );
    expect(result.transaction.total).toBe(270);
    const after = await db.products.get(id);
    expect(after?.stock).toBe(7);
  });

  it('applies percent discount on the bill after item discount', async () => {
    const category = await db.categories.toCollection().first();
    const id = await db.products.add({
      name: 'Pipe',
      sku: 'TEST-3',
      categoryId: category!.id!,
      price: 1000,
      hpp: 0,
      stock: 5,
      minStock: 1,
      trackStock: true,
      unit: 'ft',
      createdAt: new Date(),
      updatedAt: new Date(),
      isDeleted: 0,
      deletedAt: null,
    });
    const product = await db.products.get(id);
    const result = await completeSale(
      [{ product: product!, qty: 2, discountType: 'percentage', discountValue: 10 }],
      { type: 'percentage', value: 10 },
    );
    expect(result.transaction.subtotal).toBe(1800);
    expect(result.transaction.total).toBe(1620);
  });

  it('refuses when stock is not enough', async () => {
    const category = await db.categories.toCollection().first();
    const id = await db.products.add({
      name: 'Biscuit',
      sku: 'TEST-2',
      categoryId: category!.id!,
      price: 50,
      hpp: 0,
      stock: 1,
      minStock: 5,
      trackStock: true,
      unit: 'pcs',
      createdAt: new Date(),
      updatedAt: new Date(),
      isDeleted: 0,
      deletedAt: null,
    });
    const product = await db.products.get(id);
    await expect(
      completeSale(
        [{ product: product!, qty: 2, discountType: 'nominal', discountValue: 0 }],
        { type: 'nominal', value: 0 },
      ),
    ).rejects.toThrow(/stock/);
    const after = await db.products.get(id);
    expect(after?.stock).toBe(1);
  });
});

describe('completeReturn', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await seedDefaultData();
  });

  it('puts stock back and writes a return memo for leftover qty only', async () => {
    const category = await db.categories.toCollection().first();
    const id = await db.products.add({
      name: 'Tap',
      sku: 'TEST-R1',
      categoryId: category!.id!,
      price: 100,
      hpp: 0,
      stock: 10,
      minStock: 1,
      trackStock: true,
      unit: 'pcs',
      createdAt: new Date(),
      updatedAt: new Date(),
      isDeleted: 0,
      deletedAt: null,
    });
    const product = await db.products.get(id);
    const sale = await completeSale(
      [{ product: product!, qty: 3, discountType: 'nominal', discountValue: 10 }],
      { type: 'nominal', value: 20 },
    );
    expect(sale.transaction.total).toBe(270);
    const first = await completeReturn(sale.transaction, sale.items, { [id]: 1 });
    expect(first.transaction.kind).toBe('return');
    expect(first.transaction.receiptNumber.startsWith('RET-')).toBe(true);
    expect(first.transaction.total).toBe(-90);
    expect((await db.products.get(id))?.stock).toBe(8);

    await completeReturn(sale.transaction, sale.items, { [id]: 99 });
    expect((await db.products.get(id))?.stock).toBe(10);

    await expect(completeReturn(sale.transaction, sale.items, { [id]: 1 })).rejects.toThrow(/Select items/);
  });
});

describe('completeQuote', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await seedDefaultData();
  });

  it('saves a quote without taking stock', async () => {
    const category = await db.categories.toCollection().first();
    const id = await db.products.add({
      name: 'Elbow',
      sku: 'TEST-Q1',
      categoryId: category!.id!,
      price: 200,
      hpp: 0,
      stock: 4,
      minStock: 1,
      trackStock: true,
      unit: 'pcs',
      createdAt: new Date(),
      updatedAt: new Date(),
      isDeleted: 0,
      deletedAt: null,
    });
    const product = await db.products.get(id);
    const quote = await completeQuote(
      [{ product: product!, qty: 2, discountType: 'nominal', discountValue: 0 }],
      { type: 'nominal', value: 0 },
    );
    expect(quote.transaction.kind).toBe('quote');
    expect(quote.transaction.receiptNumber.startsWith('QTN-')).toBe(true);
    expect(quote.transaction.total).toBe(400);
    expect((await db.products.get(id))?.stock).toBe(4);
  });
});
