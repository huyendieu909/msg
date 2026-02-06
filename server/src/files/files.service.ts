import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FileEntity } from '../entities/file.entity';

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(FileEntity)
    private readonly fileRepo: Repository<FileEntity>,
  ) {}

  async create(data: {
    uploaderId: string;
    originalName: string;
    storagePath: string;
    mimeType: string;
    size: number;
    messageId?: string;
  }): Promise<FileEntity> {
    const file = this.fileRepo.create({
      uploaderId: data.uploaderId,
      originalName: data.originalName,
      storagePath: data.storagePath,
      mimeType: data.mimeType,
      size: data.size,
      messageId: data.messageId || null,
    });
    return this.fileRepo.save(file);
  }

  async findById(id: string): Promise<FileEntity | null> {
    return this.fileRepo.findOne({ where: { id } });
  }

  async linkToMessage(fileId: string, messageId: string): Promise<void> {
    await this.fileRepo.update(fileId, { messageId });
  }
}
