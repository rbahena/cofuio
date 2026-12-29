import { Injectable, computed, effect, signal } from '@angular/core';
import { Language, TRANSLATIONS } from './translations';

const STORAGE_KEY = 'cofuio_lang';

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Language>(this.readInitialLanguage());
  readonly t = computed(() => TRANSLATIONS[this.lang()]);

  constructor() {
    effect(() => {
      const current = this.lang();
      if (typeof document !== 'undefined') {
        document.documentElement.lang = current;
        document.title = TRANSLATIONS[current].meta.title;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, current);
      }
    });
  }

  setLanguage(language: Language): void {
    this.lang.set(language);
  }

  toggle(): void {
    this.lang.update((current) => (current === 'en' ? 'es' : 'en'));
  }

  private readInitialLanguage(): Language {
    if (typeof localStorage === 'undefined') {
      return 'en';
    }
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'es' ? 'es' : 'en';
  }
}
