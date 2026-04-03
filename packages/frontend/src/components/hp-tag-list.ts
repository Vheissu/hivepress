import { bindable, resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';

export class HpTagList {
  @bindable tags: string[] = [];
  @bindable clickable: boolean = true;

  private readonly router: IRouter = resolve(IRouter);

  navigateToTag(tag: string): void {
    if (this.clickable) {
      const cleanTag = tag.replace('#', '');
      this.router.load(`/trending?tag=${cleanTag}`);
    }
  }
}
