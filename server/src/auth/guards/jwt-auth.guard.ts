import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  getRequest(context: ExecutionContext) {
    // Support both HTTP and WebSocket contexts
    const contextType = context.getType();
    if (contextType === 'ws') {
      const client = context.switchToWs().getClient();
      return client.handshake;
    }
    return context.switchToHttp().getRequest();
  }
}
