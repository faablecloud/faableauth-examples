import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApiController } from './api.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { authConfig } from './config.js';

@Module({
  imports: [
    // Reads .env when there is one; variables already set in the environment win.
    ConfigModule.forRoot({ isGlobal: true, load: [authConfig] }),
    AuthModule,
  ],
  controllers: [ApiController],
})
export class AppModule {}
