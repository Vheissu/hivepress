import { valueConverter } from 'aurelia';

@valueConverter('reputation')
export class ReputationValueConverter {
  toView(value: string | number): string {
    if (!value) return '25';

    const reputation = typeof value === 'string' ? parseInt(value, 10) : value;
    if (reputation === 0) return '25';

    const neg = reputation < 0;
    const absRep = Math.abs(reputation);
    let log = Math.log10(absRep);

    if (isNaN(log)) log = 0;
    log = Math.max(log - 9, 0);
    if (log < 0) log = 0;

    const out = (neg ? -1 : 1) * log * 9 + 25;
    return (Math.round(out * 10) / 10).toString();
  }
}
