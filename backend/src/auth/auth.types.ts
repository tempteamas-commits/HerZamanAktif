export type VerifiedIdentity={provider:'GOOGLE'|'APPLE';subject:string;email:string;emailVerified:boolean};
export interface IdentityVerifier { readonly provider:'GOOGLE'|'APPLE';verify(idToken:string,expectedNonce?:string):Promise<VerifiedIdentity>; }
export const IDENTITY_VERIFIERS='IDENTITY_VERIFIERS';
