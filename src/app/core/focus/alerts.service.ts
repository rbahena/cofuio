import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AlertsService {
  /**
   * Plays a gentle two-note chime using the Web Audio API (no external audio assets).
   */
  playChime(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return;
    }

    try {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25]; // C5 -> E5 soft calm fifth-ish interval

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.18;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.8);
      });

      window.setTimeout(() => void ctx.close(), 1200);
    } catch {
      // Ignore autoplay/audio device restrictions quietly.
    }
  }

  /**
   * Sends a browser desktop notification if supported and permission is granted.
   */
  showNotification(title: string, body: string): void {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    if (Notification.permission !== 'granted') {
      return;
    }

    try {
      new Notification(title, {
        body,
        icon: '/favicon.svg',
      });
    } catch {
      // Ignore environments that block direct Notification construction.
    }
  }
}
