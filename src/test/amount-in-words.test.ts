import { describe, expect, it } from 'vitest';
import { amountInWords, amountInWordsUrdu } from '@/lib/amount-in-words';

describe('amountInWords', () => {
  it('uses Pakistani crore/lakh wording', () => {
    expect(amountInWords(50)).toBe('Rupees Fifty only');
    expect(amountInWords(125000)).toBe('Rupees One Lakh Twenty Five Thousand only');
  });

  it('writes the same amount in Urdu', () => {
    expect(amountInWordsUrdu(50)).toBe('روپے پچاس صرف');
    expect(amountInWordsUrdu(125000)).toBe('روپے ایک لاکھ پچیس ہزار صرف');
  });
});
