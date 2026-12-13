import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

export function configureApp(app: INestApplication) {
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  return app;
}
