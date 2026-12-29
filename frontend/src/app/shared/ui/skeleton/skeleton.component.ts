import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      aria-hidden="true"
      class="animate-pulse bg-slate-200/80"
      [class]="roundedClass()"
      [style.height.px]="height()"
      [style.width]="width()"
    ></div>
  `,
})
export class SkeletonComponent {
  readonly height = input(24);
  readonly width = input('100%');
  readonly rounded = input<'md' | 'lg' | 'full'>('md');
  protected readonly roundedClass = computed(() =>
    this.rounded() === 'full' ? 'rounded-full' : this.rounded() === 'lg' ? 'rounded-lg' : 'rounded-md',
  );
}
