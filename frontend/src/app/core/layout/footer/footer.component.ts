import { TranslatePipe } from '../../i18n/translate.pipe';
import { Component } from '@angular/core';

@Component({imports:[TranslatePipe],
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="mt-16 border-t border-slate-200 bg-white py-8 text-xs text-slate-500">
      <div class="shell flex flex-col justify-between gap-3 sm:flex-row">
        <span>{{ ('JobsDB Clone · Portfolio project' | t) }}</span>
        <span>{{ ('Find your next opportunity. Build your next team.' | t) }}</span>
      </div>
    </footer>
  `,
})
export class FooterComponent {
}
