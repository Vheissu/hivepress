import { valueConverter } from 'aurelia';

@valueConverter('truncate')
export class TruncateValueConverter {
  toView(value: string, maxLength: number = 150): string {
    if (!value) return '';
    if (value.length <= maxLength) return value;
    return value.substring(0, maxLength).trim() + '...';
  }
}
