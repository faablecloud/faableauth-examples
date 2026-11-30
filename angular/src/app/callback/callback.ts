import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-callback',
  template: `<p>{{ message() }}</p>`,
})
export class Callback implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly message = signal('Signing you in…');

  async ngOnInit() {
    // The client already started the code exchange when it was created;
    // this awaits it and returns where to go next (set by the guard).
    const { error, returnTo } = await this.auth.handleCallback();
    if (error) this.message.set(error.message);
    else this.router.navigateByUrl(returnTo ?? '/', { replaceUrl: true });
  }
}
