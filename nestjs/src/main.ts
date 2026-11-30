import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import type { AuthConfig } from './config.js';

const app = await NestFactory.create(AppModule);

// Bearer tokens, no cookies: any origin may call the API, sending the Authorization header.
app.enableCors({ allowedHeaders: ['Authorization', 'Content-Type'] });

const config = app.get(ConfigService);
const port = config.get<number>('PORT', 8000);
const { issuer, audience } = config.getOrThrow<AuthConfig>('auth');

await app.listen(port);
Logger.log(`API listening on http://localhost:${port}`, 'Bootstrap');
Logger.log(
  `Accepting tokens from ${issuer} for audience ${audience}`,
  'Bootstrap',
);
