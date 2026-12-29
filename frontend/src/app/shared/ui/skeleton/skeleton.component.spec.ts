import { TestBed } from '@angular/core/testing';
import { SkeletonComponent } from './skeleton.component';

describe('SkeletonComponent', () => {
  it('renders an aria-hidden animated placeholder with default dimensions', () => {
    const fixture = TestBed.createComponent(SkeletonComponent);
    fixture.detectChanges();
    const box = fixture.nativeElement.querySelector('div') as HTMLDivElement;

    expect(box).not.toBeNull();
    expect(box.getAttribute('aria-hidden')).toBe('true');
    expect(box.className).toContain('animate-pulse');
    expect(box.className).toContain('rounded-md');
    expect(box.style.height).toBe('24px');
    expect(box.style.width).toBe('100%');
  });

  it('applies custom height, width, and rounded inputs', () => {
    const fixture = TestBed.createComponent(SkeletonComponent);
    fixture.componentRef.setInput('height', 48);
    fixture.componentRef.setInput('width', '60%');
    fixture.componentRef.setInput('rounded', 'full');
    fixture.detectChanges();
    const box = fixture.nativeElement.querySelector('div') as HTMLDivElement;

    expect(box.className).toContain('rounded-full');
    expect(box.style.height).toBe('48px');
    expect(box.style.width).toBe('60%');
  });
});
