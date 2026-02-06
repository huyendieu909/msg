import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: configService.get<string>('CLIENT_URL', 'http://localhost:5173'),
    credentials: true,
  });

  const port = configService.get<number>('SERVER_PORT', 3000);
  await app.listen(port);
  console.log(`Server running on http://localhost:${port}`);
}

bootstrap();
