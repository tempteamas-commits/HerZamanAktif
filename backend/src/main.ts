import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import pinoHttp from 'pino-http';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { randomUUID } from 'crypto';
import { Logger } from '@nestjs/common';
import { assertAuthConfig } from './auth/auth-config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // .env is loaded by ConfigModule at this point. Production refuses to start with a broken sign-in setup.
  const authLog = new Logger('AuthConfig');
  assertAuthConfig(process.env, (m) => authLog.warn(m));
  app.use(pinoHttp({serializers:{req:(req:{url?:string})=>({...req,url:req.url?.replace(/([?&](code|state|token|scope)=)[^&]*/g,'$1[Redacted]')})},redact:['res.headers.location','req.headers.authorization','req.headers.cookie','req.body.idToken','req.body.id_token','req.body.code','req.body.state','req.body.refreshToken','req.body.token'],genReqId:req=>req.headers['x-request-id']?.toString()??randomUUID()}));
  app.use(helmet());
  const allowedOrigins=(process.env.CORS_ORIGINS??'').split(',').map(x=>x.trim()).filter(Boolean);
  app.enableCors({origin:allowedOrigins.length?allowedOrigins:false,credentials:true,methods:['GET','POST','PATCH','DELETE']});
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter());
  const config = new DocumentBuilder().setTitle('Her Zaman Aktif Club API').setVersion('0.1').addBearerAuth().build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  await app.listen(Number(process.env.PORT ?? 3000));
}
void bootstrap();
