import { bindable } from 'aurelia';

export class HpWidgetZone {
  @bindable zone: string = '';
  @bindable widgets: any[] = [];
}
