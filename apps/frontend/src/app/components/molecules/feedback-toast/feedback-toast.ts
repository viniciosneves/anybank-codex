import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';

const displayTime = 6000;

@Component({
  selector: 'app-feedback-toast',
  templateUrl: './feedback-toast.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedbackToast {
  readonly message = input.required<string>();
  readonly tone = input<'success' | 'error'>('success');
  readonly dismissed = output<void>();

  private remaining = displayTime;
  private startedAt = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private hovered = false;
  private focused = false;

  constructor() {
    this.resume();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected setHovered(hovered: boolean): void {
    this.hovered = hovered;
    this.updateTimer();
  }

  protected setFocused(focused: boolean): void {
    this.focused = focused;
    this.updateTimer();
  }

  private updateTimer(): void {
    if (!this.hovered && !this.focused) {
      this.resume();
    } else if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
      this.remaining = Math.max(0, this.remaining - (performance.now() - this.startedAt));
    }
  }

  private resume(): void {
    if (this.timer !== undefined) return;
    this.startedAt = performance.now();
    this.timer = setTimeout(() => this.dismissed.emit(), this.remaining);
  }
}
