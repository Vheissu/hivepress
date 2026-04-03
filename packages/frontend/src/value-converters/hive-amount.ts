import { valueConverter } from 'aurelia';

@valueConverter('hiveAmount')
export class HiveAmountValueConverter {
  toView(value: string | number, currency?: string): string {
    if (value === null || value === undefined) return '0.000';

    let amount: number;
    let unit: string = currency || '';

    if (typeof value === 'string') {
      const parts = value.trim().split(' ');
      amount = parseFloat(parts[0]) || 0;
      if (parts[1] && !unit) {
        unit = parts[1];
      }
    } else {
      amount = value;
    }

    const formatted = amount.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });

    return unit ? `${formatted} ${unit}` : formatted;
  }
}
