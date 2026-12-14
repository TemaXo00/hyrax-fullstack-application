import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@org/database';

import { FileAdminController } from './file-admin.controller';
import { FileController } from './file.controller';
import { FileService } from './file.service';
import { CloudinaryFileStorageService } from './storage/cloudinary-file.storage';
import { LocalFileStorageService } from './storage/local-file.storage';

@Module({
  imports: [ConfigModule, DatabaseModule],
  controllers: [FileController, FileAdminController],
  providers: [
    FileService,
    LocalFileStorageService,
    CloudinaryFileStorageService,
  ],
  exports: [FileService],
})
export class FileFeatureModule {}
