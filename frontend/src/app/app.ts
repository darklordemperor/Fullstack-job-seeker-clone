import { Component, ElementRef, effect, inject } from '@angular/core';
import { LanguageService } from './core/i18n/language.service';
import { TranslatePipe } from './core/i18n/translate.pipe';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from './core/layout/footer/footer.component';
import { NavbarComponent } from './core/layout/navbar/navbar.component';
import { AnnouncementBannerComponent } from './core/layout/announcement-banner.component';
import { ToastComponent } from './shared/ui/toast/toast.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [TranslatePipe, FooterComponent, NavbarComponent, AnnouncementBannerComponent, RouterOutlet, ToastComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly language=inject(LanguageService);
  constructor(){effect(()=>{this.element.ownerDocument.documentElement.lang=this.language.current()==='TH'?'th':'en';});}

  protected skipToContent(event: Event): void {
    event.preventDefault();
    const main = this.element.querySelector('main');
    if (!main) return;
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    main.focus();
    main.scrollIntoView({ block: 'start' });
  }
}
