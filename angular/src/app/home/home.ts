import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    @if (!auth.ready()) {
      <p>Loading…</p>
    } @else if (auth.user(); as user) {
      <p>Signed in as <strong>{{ user.name ?? user.email }}</strong> ({{ user.email }})</p>
      <a class="button primary" routerLink="/profile">Open profile and call the API</a>
      <button (click)="auth.signOut()">Sign out</button>
    } @else {
      <p>You are signed out.</p>
      <button class="primary" (click)="auth.signIn()">Sign in</button>
    }
  `,
})
export class Home {
  protected readonly auth = inject(AuthService);
}
