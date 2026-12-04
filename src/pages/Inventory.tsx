import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Camera } from 'lucide-react';
import ItemGlyph from '@/components/ItemGlyph';
import { toast } from 'sonner';
import { db, productMinStock, type Product } from '@/lib/db';
import { compressImage } from '@/lib/image-utils';
import { rs } from '@/lib/money';
import NumberField from '@/components/NumberField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { isKnownUnit, OTHER_UNIT, PRODUCT_UNITS } from '@/lib/units';
import { bilingualName, matchesProductQuery } from '@/lib/product-names';
import ProductName from '@/components/ProductName';
import ItemSearch from '@/components/ItemSearch';
import { BiLine, BiRow } from '@/components/BiText';

type Draft = {
  name: string;
  nameUrdu: string;
  price: number;
  stock: number;
  minStock: number;
  unit: string;
  photo?: string;
};

const emptyDraft = (): Draft => ({ name: '', nameUrdu: '', price: 0, stock: 0, minStock: 5, unit: 'pcs' });

export default function Inventory() {
  const products = useLiveQuery(() => db.products.filter((p) => p.isDeleted !== 1).sortBy('name'));
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [stockTarget, setStockTarget] = useState<Product | null>(null);
  const [addQty, setAddQty] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const openNew = () => {
    setEditingId(null);
    setConfirmDelete(false);
    setDraft(emptyDraft());
  };

  const openEdit = (product: Product) => {
    setConfirmDelete(false);
    setEditingId(product.id!);
    const names = bilingualName(product);
    setDraft({
      name: names.en,
      nameUrdu: names.ur,
      price: product.price,
      stock: product.stock,
      minStock: productMinStock(product),
      unit: product.unit || 'pcs',
      photo: product.photo,
    });
  };

  const onPhoto = async (file?: File) => {
    if (!file || !draft) return;
    const photo = await compressImage(file, 400, 0.75);
    setDraft({ ...draft, photo });
  };

  const saveProduct = async () => {
    const name = draft?.name.trim() ?? '';
    const nameUrdu = draft?.nameUrdu.trim() ?? '';
    if (!draft || (!name && !nameUrdu)) {
      toast.error('Enter English or Urdu name / انگریزی یا اردو نام لکھیں');
      return;
    }
    const now = new Date();
    const category = await db.categories.filter((c) => c.isDeleted === 0).first();
    if (editingId) {
      await db.products.update(editingId, {
        name: name || nameUrdu,
        nameUrdu: nameUrdu || undefined,
        price: draft.price,
        stock: draft.stock,
        minStock: draft.minStock,
        unit: draft.unit || 'pcs',
        photo: draft.photo,
        updatedAt: now,
      });
    } else {
      await db.products.add({
        name: name || nameUrdu,
        nameUrdu: nameUrdu || undefined,
        sku: `SD-${Date.now()}`,
        categoryId: category?.id ?? 1,
        price: draft.price,
        hpp: 0,
        stock: draft.stock,
        minStock: draft.minStock,
        trackStock: true,
        unit: draft.unit || 'pcs',
        photo: draft.photo,
        createdAt: now,
        updatedAt: now,
        isDeleted: 0,
        deletedAt: null,
      });
    }
    setDraft(null);
    setEditingId(null);
    setConfirmDelete(false);
  };

  const deleteProduct = async () => {
    if (!editingId) return;
    await db.products.update(editingId, {
      isDeleted: 1,
      deletedAt: new Date(),
      updatedAt: new Date(),
    });
    toast.success('Item deleted');
    setDraft(null);
    setEditingId(null);
    setConfirmDelete(false);
  };

  const visible = useMemo(
    () => (products ?? []).filter((product) => matchesProductQuery(product, query)),
    [products, query],
  );

  const saveStockIn = async () => {
    if (!stockTarget?.id || addQty <= 0) return;
    const now = new Date();
    await db.transaction('rw', db.products, db.stockIns, async () => {
      const fresh = await db.products.get(stockTarget.id!);
      if (!fresh) return;
      await db.products.update(fresh.id!, { stock: fresh.stock + addQty, updatedAt: now });
      await db.stockIns.add({
        productId: fresh.id!,
        supplierId: 0,
        quantity: addQty,
        buyPrice: 0,
        totalPrice: 0,
        date: now,
        notes: 'Stock in',
      });
    });
    setStockTarget(null);
    setAddQty(1);
  };

  return (
    <div className="px-4 pb-8 pt-5">
      <div className="mb-4">
        <h1 className="text-3xl font-extrabold"><BiRow en="Stock" ur="مال" /></h1>
        <p className="mt-2 text-muted-foreground"><BiRow en="Pipes, fittings, sanitary" ur="پائپ، فٹنگز، سینٹری" /></p>
        <div className="mt-3">
          <ItemSearch value={query} onChange={setQuery} />
        </div>
        <div className="mt-3 flex justify-end">
          <Button className="h-14 shrink-0 px-5 text-lg font-extrabold" onClick={openNew}>
            New item
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {products && visible.length === 0 && (
          <p className="col-span-full py-10 text-center text-lg text-muted-foreground">
            {query.trim()
              ? <BiLine en="No matching items" ur="کوئی آئٹم نہیں ملا" />
              : <BiLine en="No items yet" ur="ابھی آئٹم نہیں" />}
          </p>
        )}
        {visible.map((product) => {
          const min = productMinStock(product);
          const kam = product.stock <= min;
          return (
            <div key={product.id} className="flex gap-3 rounded-2xl border border-primary/15 bg-card p-3 shadow-sm">
              <button type="button" className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[hsl(32_12%_90%)]" onClick={() => openEdit(product)}>
                {product.photo ? (
                  <img src={product.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <ItemGlyph className="h-10 w-10" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <ProductName name={product.name} nameUrdu={product.nameUrdu} full className="text-lg font-extrabold" />
                <p className="text-base font-bold">{rs(product.price)}</p>
                <p className={cn('text-sm font-semibold', kam ? 'text-destructive' : 'text-muted-foreground')}>
                  {product.stock} {product.unit || 'pcs'} {kam ? (product.stock <= 0 ? '· Out of stock' : '· Low stock') : ''}
                </p>
                <Button
                  type="button"
                  className="mt-2 h-11 w-full font-bold"
                  onClick={() => {
                    setStockTarget(product);
                    setAddQty(1);
                  }}
                >
                  Add stock
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {draft && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-md overflow-auto rounded-2xl bg-card p-5">
            <h2 className="text-2xl font-extrabold">{editingId ? 'Edit item' : 'New item'}</h2>
            <label className="mt-4 flex h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-muted">
              {draft.photo ? (
                <img src={draft.photo} alt="" className="h-full w-full rounded-2xl object-cover" />
              ) : (
                <>
                  <Camera className="h-8 w-8" />
                  <span className="mt-1 font-semibold">Add photo</span>
                </>
              )}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
            <label className="mt-4 block text-sm font-bold"><BiLine en="English name" ur="انگریزی نام" /></label>
            <Input className="h-12 text-lg" placeholder="Socket" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <label className="mt-3 block text-sm font-bold"><BiLine en="Urdu name" ur="اردو نام" /></label>
            <Input dir="rtl" lang="ur" className="urdu h-12 text-lg" placeholder="ساکٹ" value={draft.nameUrdu} onChange={(e) => setDraft({ ...draft, nameUrdu: e.target.value })} />
            <p className="mt-1 text-xs text-muted-foreground"><BiLine en="Fill at least one" ur="کم از کم ایک نام" /></p>
            <label className="mt-4 block text-sm font-bold">Price (Rs)</label>
            <Input
              type="number"
              min={0}
              className="h-14 text-2xl font-bold"
              value={draft.price || ''}
              onChange={(e) => setDraft({ ...draft, price: Math.max(0, Number(e.target.value) || 0) })}
            />
            <label className="mt-4 block text-sm font-bold">Unit</label>
            <select
              className="h-12 w-full rounded-md border border-input bg-background px-3 text-lg"
              value={isKnownUnit(draft.unit) ? draft.unit : OTHER_UNIT}
              onChange={(e) => {
                const next = e.target.value;
                setDraft({ ...draft, unit: next === OTHER_UNIT ? '' : next });
              }}
            >
              {PRODUCT_UNITS.map((unit) => (
                <option key={unit.value} value={unit.value}>{unit.label}</option>
              ))}
              <option value={OTHER_UNIT}>Other…</option>
            </select>
            {!isKnownUnit(draft.unit) && (
              <Input
                className="mt-2 h-12 text-lg"
                placeholder="Type unit"
                value={draft.unit}
                onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
              />
            )}
            <label className="mt-4 block text-sm font-bold">Stock</label>
            <NumberField value={draft.stock} min={0} onChange={(stock) => setDraft({ ...draft, stock })} />
            <label className="mt-4 block text-sm font-bold">Low stock alert</label>
            <NumberField value={draft.minStock} min={0} onChange={(minStock) => setDraft({ ...draft, minStock })} />
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button type="button" variant="secondary" className="h-14 text-lg" onClick={() => { setDraft(null); setConfirmDelete(false); }}>
                Cancel
              </Button>
              <Button type="button" className="h-14 text-lg font-extrabold" onClick={saveProduct}>
                Save
              </Button>
            </div>
            {editingId && !confirmDelete && (
              <Button type="button" variant="destructive" className="mt-3 h-12 w-full text-lg" onClick={() => setConfirmDelete(true)}>
                Delete item
              </Button>
            )}
            {editingId && confirmDelete && (
              <div className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3">
                <p className="font-bold">Delete this item?</p>
                <p className="text-sm text-muted-foreground">Old bills keep the name. It will leave Sell and Stock.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button type="button" variant="secondary" className="h-12" onClick={() => setConfirmDelete(false)}>
                    No
                  </Button>
                  <Button type="button" variant="destructive" className="h-12 font-extrabold" onClick={deleteProduct}>
                    Yes, delete
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {stockTarget && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-card p-5">
            <h2 className="text-2xl font-extrabold">Add stock</h2>
            <p className="text-muted-foreground">
              <ProductName name={stockTarget.name} nameUrdu={stockTarget.nameUrdu} /> — now {stockTarget.stock} {stockTarget.unit || 'pcs'}
            </p>
            <label className="mt-4 block text-sm font-bold">Add quantity</label>
            <NumberField value={addQty} min={0} onChange={setAddQty} />
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button type="button" variant="secondary" className="h-14 text-lg" onClick={() => setStockTarget(null)}>
                Cancel
              </Button>
              <Button type="button" className="h-14 text-lg font-extrabold" onClick={saveStockIn}>
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
