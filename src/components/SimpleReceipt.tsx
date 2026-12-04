import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BiLine, BiRow } from '@/components/BiText';
import type { StoreSettings, Transaction, TransactionItemRecord } from '@/lib/db';
import { rs } from '@/lib/money';
import { formatShopDate, formatShopTime } from '@/lib/dates';
import { amountInWords, amountInWordsUrdu } from '@/lib/amount-in-words';
import { SHOP_ADDRESS_EN, SHOP_ADDRESS_UR, SHOP_NAME_EN, SHOP_NAME_UR, SHOP_PHONE } from '@/lib/shop';
import ProductName from '@/components/ProductName';

type SimpleReceiptProps = {
  open: boolean;
  onClose: () => void;
  transaction: Transaction;
  items: TransactionItemRecord[];
  storeSettings?: StoreSettings;
  onReturn?: () => void;
};

function docKind(kind?: Transaction['kind']) {
  if (kind === 'return') {
    return { en: 'Return Memo', ur: 'واپسی میمو', box: 'RETURN' };
  }
  if (kind === 'quote') {
    return { en: 'Quotation', ur: 'کوٹیشن', box: 'QUOTE' };
  }
  return { en: 'Sales Invoice', ur: 'سیلز انوائس', box: 'INVOICE' };
}

function Field({
  en,
  ur,
  value,
  valueUr,
}: {
  en: string;
  ur: string;
  value: string;
  valueUr?: string;
}) {
  return (
    <div>
      <p className="font-bold leading-tight">
        <BiRow en={en} ur={ur} urClassName="text-[11px] font-normal leading-tight" />
      </p>
      {valueUr ? (
        <p><BiRow en={value} ur={valueUr} /></p>
      ) : (
        <p>{value}</p>
      )}
    </div>
  );
}

function TotRow({ labelEn, labelUr, value, strong }: { labelEn: string; labelUr: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 border-b border-dotted border-black/50 py-0.5 ${strong ? 'font-extrabold' : ''}`}>
      <span className="min-w-0 flex-1">
        <BiRow en={labelEn} ur={labelUr} urClassName={strong ? 'text-[11px] font-normal' : 'text-[11px]'} />
      </span>
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

export default function SimpleReceipt({ open, onClose, transaction, items, storeSettings, onReturn }: SimpleReceiptProps) {
  if (!open) return null;

  const printBill = () => window.print();
  const shop = storeSettings?.storeName || SHOP_NAME_EN;
  const customer = transaction.customerName?.trim() || 'Walk-in';
  const customerLabel = customer === 'Walk-in' ? 'Walk-in' : customer;
  const customerUrdu = customer === 'Walk-in' ? 'گاہک' : '';
  const isReturn = transaction.kind === 'return';
  const isQuote = transaction.kind === 'quote';
  const kind = docKind(transaction.kind);
  const words = amountInWords(Math.abs(transaction.total));
  const wordsUr = amountInWordsUrdu(transaction.total);
  const net = Math.abs(transaction.total);
  const paid = isQuote ? 0 : Math.abs(transaction.paymentAmount || transaction.total);
  const balance = Math.max(0, net - paid);
  const qtyTotal = items.reduce((sum, item) => sum + item.quantity, 0);

  return createPortal(
    <div className="invoice-print-root fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-[210mm] overflow-auto bg-white p-4 text-black shadow-xl">
        <div className="print-hide mb-3 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            <X className="h-5 w-5" /> <BiLine en="Close" ur="بند" />
          </Button>
          {onReturn && (
            <Button type="button" variant="secondary" onClick={onReturn}>
              <BiLine en="Return" ur="واپسی" />
            </Button>
          )}
          <Button type="button" onClick={printBill}>
            <Printer className="h-5 w-5" /> <BiLine en="Print" ur="پرنٹ" />
          </Button>
        </div>

        <div className="invoice-sheet p-3 font-sans text-[12px] leading-snug text-black">
          <div className="flex items-start justify-between gap-3 border-b-2 border-black pb-2">
            <div className="min-w-0 flex-1">
              <h2 className="font-sans text-[22px] font-extrabold uppercase leading-tight tracking-wide">{shop}</h2>
              <p dir="rtl" lang="ur" className="urdu mt-1 text-[16px] font-bold">{SHOP_NAME_UR}</p>
              <p className="mt-1">
                <BiRow en="Sanitary · Pipes · Fittings · Hardware" ur="سینٹری · پائپ · فٹنگز · ہارڈویئر" />
              </p>
              <p>
                <BiRow en={storeSettings?.address || SHOP_ADDRESS_EN} ur={SHOP_ADDRESS_UR} />
              </p>
              <p>Tel: {storeSettings?.phone || SHOP_PHONE}</p>
              {(storeSettings?.ntn || storeSettings?.strn) && (
                <p className="text-[11px]">
                  {storeSettings.ntn ? `NTN: ${storeSettings.ntn}` : null}
                  {storeSettings.ntn && storeSettings.strn ? '  ·  ' : null}
                  {storeSettings.strn ? `STRN: ${storeSettings.strn}` : null}
                </p>
              )}
            </div>
            <div className="shrink-0 border-2 border-black px-3 py-2 text-center">
              <p className="text-lg font-extrabold tracking-widest">{kind.box}</p>
              <p dir="rtl" lang="ur" className="urdu text-sm">{kind.ur}</p>
              <p className="mt-1 font-bold">{transaction.receiptNumber}</p>
              <p>{formatShopDate(transaction.date)}</p>
              <p>{formatShopTime(transaction.date)}</p>
            </div>
          </div>

          <div className="mt-2 space-y-0.5 border-y border-dotted border-black py-1.5">
            <Field en="Invoice #" ur="بل نمبر" value={transaction.receiptNumber} />
            <Field en="Name" ur="نام خریدار" value={customerLabel} valueUr={customerUrdu || undefined} />
            {isReturn && transaction.originalReceiptNumber && (
              <Field en="Against" ur="بمقابلہ" value={transaction.originalReceiptNumber} />
            )}
          </div>

          <table className="mt-2 w-full border-collapse text-left">
            <thead>
              <tr className="border-y-2 border-black bg-neutral-100">
                <th className="w-8 px-1 py-1">Sr#</th>
                <th className="px-1 py-1">
                  Particulars
                  <span dir="rtl" lang="ur" className="urdu block text-[11px] font-normal">تفصیل</span>
                </th>
                <th className="w-14 px-1 py-1 text-right">
                  Qty
                  <span dir="rtl" lang="ur" className="urdu block text-[11px] font-normal">تعداد</span>
                </th>
                <th className="w-12 px-1 py-1">
                  Unit
                  <span dir="rtl" lang="ur" className="urdu block text-[11px] font-normal">اکائی</span>
                </th>
                <th className="w-20 px-1 py-1 text-right">
                  Rate
                  <span dir="rtl" lang="ur" className="urdu block text-[11px] font-normal">ریٹ</span>
                </th>
                <th className="w-24 px-1 py-1 text-right">
                  Amount
                  <span dir="rtl" lang="ur" className="urdu block text-[11px] font-normal">رقم</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.id ?? `${item.productName}-${index}`} className="border-b border-dotted border-black/40">
                  <td className="px-1 py-1">{index + 1}</td>
                  <td className="px-1 py-1">
                    <ProductName productName={item.productName} productNameUrdu={item.productNameUrdu} full />
                    {item.discountAmount > 0 && (
                      <div className="text-[10px]">
                        <span className="block">Disc</span>
                        <span dir="rtl" lang="ur" className="urdu">رعایت</span>{' '}
                        {item.discountType === 'percentage' ? `${item.discountValue}%` : rs(item.discountAmount)}
                      </div>
                    )}
                  </td>
                  <td className="px-1 py-1 text-right tabular-nums">{item.quantity}</td>
                  <td className="px-1 py-1">{item.unit || 'pcs'}</td>
                  <td className="px-1 py-1 text-right tabular-nums">{rs(item.price)}</td>
                  <td className="px-1 py-1 text-right tabular-nums">{rs(isReturn ? Math.abs(item.subtotal) : item.subtotal)}</td>
                </tr>
              ))}
              <tr className="border-y-2 border-black font-bold">
                <td className="px-1 py-1" colSpan={2}>
                  <span className="flex w-full flex-col items-stretch">
                    <span className="block">Total</span>
                    <span dir="rtl" lang="ur" className="urdu block text-right">کل</span>
                  </span>
                </td>
                <td className="px-1 py-1 text-right tabular-nums">{qtyTotal}</td>
                <td />
                <td />
                <td className="px-1 py-1 text-right tabular-nums">{rs(Math.abs(transaction.subtotal))}</td>
              </tr>
            </tbody>
          </table>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="font-bold">Amount in words</p>
              <p className="text-[11px] italic">{isReturn ? `Refund of ${words}` : words}</p>
              <p dir="rtl" lang="ur" className="urdu mt-1 text-[12px]">{isReturn ? `واپسی ${wordsUr}` : wordsUr}</p>
            </div>
            <div className="border border-black p-2">
              {!isReturn && (
                <TotRow
                  labelEn="Inv Discount"
                  labelUr="رعایت"
                  value={rs(transaction.discountAmount || 0)}
                />
              )}
              <TotRow
                labelEn={isReturn ? 'Refund' : isQuote ? 'Quote Total' : 'Net Total'}
                labelUr={isReturn ? 'واپسی' : isQuote ? 'کل کوٹیشن' : 'رقم'}
                value={rs(net)}
                strong
              />
              {!isQuote && (
                <>
                  <TotRow
                    labelEn={isReturn ? 'Refunded' : 'Paid'}
                    labelUr={isReturn ? 'واپس' : 'ادا شدہ'}
                    value={rs(paid)}
                  />
                  {!isReturn && <TotRow labelEn="Inv Balance" labelUr="باقی" value={rs(balance)} />}
                </>
              )}
            </div>
          </div>

          <div className="mt-3 border-t border-dotted border-black pt-2">
            {isQuote ? (
              <>
                <p className="invoice-note-en">This is a quotation, not a bill. Prices may change. Stock is not reserved.</p>
                <p dir="rtl" lang="ur" className="urdu invoice-note-ur">
                  نوٹ: یہ کوٹیشن ہے، بل نہیں۔ قیمت بدل سکتی ہے۔ مال محفوظ نہیں۔
                </p>
              </>
            ) : (
              <>
                <p className="invoice-note-en">Please check all goods at the time of delivery. Unused goods in good condition may be returned or exchanged. Please contact the shop in case of any complaint.</p>
                <p dir="rtl" lang="ur" className="urdu invoice-note-ur">
                  نوٹ: سامان چیک کر کے وصول کریں۔ فروخت شدہ سامان صحیح حالت میں بغیر استعمال کے قابل واپسی و تبدیل کیا جائے گا۔ شکایت کی صورت میں دکان سے رابطہ کریں۔
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
