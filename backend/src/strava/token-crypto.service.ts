import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'crypto';
@Injectable()
export class TokenCryptoService{
  constructor(private readonly config:ConfigService){}
  encrypt(value:string){
    const key=this.key();
    const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',key,iv);const ciphertext=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);const tag=cipher.getAuthTag();
    return Buffer.concat([iv,tag,ciphertext]).toString('base64');
  }
  decrypt(value:string){const key=this.key();const packed=Buffer.from(value,'base64');if(packed.length<29)throw new ServiceUnavailableException('Encrypted token is invalid');const iv=packed.subarray(0,12),tag=packed.subarray(12,28),ciphertext=packed.subarray(28);const decipher=createDecipheriv('aes-256-gcm',key,iv);decipher.setAuthTag(tag);return Buffer.concat([decipher.update(ciphertext),decipher.final()]).toString('utf8');}
  blindIndex(scope:string,value:string){return createHmac('sha256',this.key()).update(scope).update('\0').update(value).digest('hex');}
  private key(){const encoded=this.config.get<string>('DATA_ENCRYPTION_KEY');const key=encoded?Buffer.from(encoded,'base64'):null;if(!key||key.length!==32)throw new ServiceUnavailableException('DATA_ENCRYPTION_KEY must be a base64 encoded 32-byte key');return key;}
}
