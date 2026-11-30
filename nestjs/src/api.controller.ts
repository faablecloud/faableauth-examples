import { Controller, Get } from '@nestjs/common';
import type { AccessToken } from './auth/access-token.js';
import { Public, RequireScope, User } from './auth/decorators.js';

@Controller('api')
export class ApiController {
  @Public()
  @Get('public')
  getPublic() {
    return { message: 'Public endpoint: no token needed.' };
  }

  // Protected by the global AuthGuard: any valid access token for this API.
  @Get('private')
  getPrivate(@User() user: AccessToken) {
    const { sub, scope, permissions, client_id } = user;
    return {
      message: 'Private endpoint: your access token is valid.',
      sub,
      scope,
      permissions,
      client_id,
    };
  }

  @RequireScope('read:orders')
  @Get('orders')
  getOrders(@User('sub') sub: string) {
    return {
      orders: [
        { id: 'ord_1001', item: 'Notebook', quantity: 2 },
        { id: 'ord_1002', item: 'Pen', quantity: 10 },
      ],
      sub,
    };
  }
}
