import { Injectable, signal, computed } from '@angular/core';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  streak: number;
  proCoins: number;
  level: number;
  guardian: string;
  focusCommitmentDays: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly STORAGE_KEY = 'cofu_user_session';

  private readonly _currentUser = signal<User | null>(this.loadStoredUser());
  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);

  constructor() {}

  private loadStoredUser(): User | null {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  login(email: string, _password?: string): boolean {
    // Mock user login
    const user: User = {
      id: 'usr_cofu_' + Math.random().toString(36).substring(2, 9),
      name: email.split('@')[0] || 'Guardián Cofu',
      email: email,
      avatar: '🐢',
      streak: 7,
      proCoins: 340,
      level: 12,
      guardian: 'Tortuga de la Constancia',
      focusCommitmentDays: 5
    };
    this.saveSession(user);
    return true;
  }

  register(name: string, email: string, _password?: string, commitmentDays: number = 5): boolean {
    const user: User = {
      id: 'usr_cofu_' + Math.random().toString(36).substring(2, 9),
      name: name.trim() || 'Guardián',
      email: email.trim(),
      avatar: '🐢',
      streak: 1,
      proCoins: 50, // Welcome gift
      level: 1,
      guardian: 'Tortuga de la Constancia (Nivel 1)',
      focusCommitmentDays: commitmentDays
    };
    this.saveSession(user);
    return true;
  }

  logout(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch {}
    this._currentUser.set(null);
  }

  private saveSession(user: User): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
    } catch {}
    this._currentUser.set(user);
  }
}
