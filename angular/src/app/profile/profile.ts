import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { JsonPipe } from '@angular/common';
import { AuthService } from '../auth.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-profile',
  imports: [JsonPipe],
  template: `
    <p>
      Signed in as <strong>{{ auth.user()?.name ?? auth.user()?.email }}</strong>
      ({{ auth.user()?.email }})
    </p>
    <button class="primary" (click)="callApi()">Call API</button>
    <button (click)="auth.signOut()">Sign out</button>

    @if (result(); as r) {
      <p>GET {{ url }}</p>
      <pre>{{ r }}</pre>
    }

    <h2>User</h2>
    <pre>{{ auth.user() | json }}</pre>
  `,
})
export class Profile {
  protected readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);

  protected readonly url = `${environment.API_URL.replace(/\/+$/, '')}/api/private`;
  protected readonly result = signal('');

  callApi() {
    this.result.set('Loading…');
    // No token handling here: authInterceptor adds the Authorization header.
    this.http.get(this.url).subscribe({
      next: (body) => this.result.set(`200 OK\n${JSON.stringify(body, null, 2)}`),
      error: (err: HttpErrorResponse) =>
        this.result.set(
          err.status
            ? `${err.status} ${err.statusText}\n${JSON.stringify(err.error, null, 2)}`
            : `Error: ${err.message}`,
        ),
    });
  }
}
