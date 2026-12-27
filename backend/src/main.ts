import { NestFactory } from '@nestjs/core';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { requestIdMiddleware } from './common/errors/request-id.middleware';
import { CodigoError } from './common/errors/codigos-error';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.set('trust proxy', 1);
  app.setGlobalPrefix('api');
  app.use(requestIdMiddleware);
  const allowedOrigins = process.env.FRONTEND_URL?.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.enableCors({
    origin: allowedOrigins?.length ? allowedOrigins : false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Order-Token', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errores) => {
        const detalles = errores.flatMap((error) =>
          Object.values(error.constraints ?? {}).map((mensaje) => ({
            campo: error.property,
            mensaje,
          })),
        );
        return new BadRequestException({
          codigo: CodigoError.VALIDACION,
          mensaje: 'Revisa los datos enviados.',
          detalles,
        });
      },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('API Restaurante')
    .setDescription('Documentación de la API para el sistema de pedidos')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Ingresa tu access_token aquí',
        in: 'header',
      },
      'access-token',
    )
    .build();

  if (process.env.NODE_ENV !== 'production') {
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
void bootstrap();
