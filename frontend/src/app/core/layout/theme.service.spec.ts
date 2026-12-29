import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  it('toggles and persists light/dark theme mode on documentElement', () => {
    const service = new ThemeService();
    expect(service.mode()).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    service.toggle();
    expect(service.mode()).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('jobsdb-theme')).toBe('dark');

    service.toggle();
    expect(service.mode()).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
