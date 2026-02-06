import { Module } from '@nestjs/common';
import { SyncController } from './sync.controller';
import { MessagesModule } from '../messages/messages.module';
import { ConversationsModule } from '../conversations/conversations.module';

@Module({
  imports: [MessagesModule, ConversationsModule],
  controllers: [SyncController],
})
export class SyncModule {}
