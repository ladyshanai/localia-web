import { Injectable, OnDestroy, signal } from '@angular/core';

const MUTED_KEY = 'order_sound_muted';

/** El aviso de pedido nuevo. El navegador no deja sonar nada hasta que alguien toca la página. */
@Injectable()
export class OrderSoundService implements OnDestroy {
  private readonly context = new AudioContext();
  private muted = localStorage.getItem(MUTED_KEY) !== null;

  /** Si un pedido nuevo va a sonar de verdad. */
  readonly active = signal(false);

  constructor() {
    this.context.onstatechange = () => this.refresh();
    this.refresh();
    // Si ya tocó otra pantalla del panel, arranca sin tener que pedírselo.
    if (!this.muted) void this.context.resume().catch(() => undefined);
  }

  ngOnDestroy(): void {
    this.context.onstatechange = null;
    void this.context.close();
  }

  async enable(): Promise<void> {
    this.muted = false;
    localStorage.removeItem(MUTED_KEY);
    await this.context.resume();
    this.refresh();
    this.play();
  }

  mute(): void {
    this.muted = true;
    localStorage.setItem(MUTED_KEY, '1');
    this.refresh();
  }

  play(): void {
    if (!this.active()) return;

    [880, 1175, 880, 1175].forEach((frequency, index) => {
      const start = this.context.currentTime + index * 0.25;
      const oscillator = this.context.createOscillator();
      const volume = this.context.createGain();
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0.6, start);
      volume.gain.exponentialRampToValueAtTime(0.01, start + 0.24);
      oscillator.connect(volume).connect(this.context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.25);
    });
  }

  private refresh(): void {
    this.active.set(!this.muted && this.context.state === 'running');
  }
}
