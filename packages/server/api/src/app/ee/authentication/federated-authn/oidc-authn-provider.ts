import { FastifyBaseLogger } from 'fastify';
// import { FebderatedAuthnIdToken } from './google-authn-provider';
import { federatedAuthnService } from './federated-authn-service';
import { ActivepiecesError, ErrorCode } from '@activepieces/shared';
import jwksClient from 'jwks-rsa';
import { jwtUtils, JwtSignAlgorithm } from '../../../helper/jwt-utils';

type FebderatedAuthnIdToken = {
    email: string;
    firstName: string;
    lastName: string;
};

export const oidcAuthnProvider = (log: FastifyBaseLogger) => ({
    async getLoginUrl(params: GetLoginUrlParams): Promise<string> {
        const { clientId, authorizeUrl, scope } = params;
        const redirectUri = await federatedAuthnService(log).getThirdPartyRedirectUrl();
        log.info({ redirectUri }, 'OIDC: Generated redirect URI for login');
        const loginUrl = new URL(authorizeUrl);
        loginUrl.searchParams.set('client_id', clientId);
        loginUrl.searchParams.set('redirect_uri', redirectUri);
        loginUrl.searchParams.set('scope', scope || 'openid email profile');
        loginUrl.searchParams.set('response_type', 'code');
        loginUrl.searchParams.set('state', params.state || '');
        return loginUrl.href;
    },

    async authenticate(params: AuthenticateParams): Promise<FebderatedAuthnIdToken> {

        
        const { clientId, clientSecret, tokenUrl, userinfoUrl, code, jwksUri, issuer, claimMap } = params as AuthenticateParams & { jwksUri?: string, issuer?: string, claimMap?: Record<string, string> };
        let tokenResponse;
        try {
            tokenResponse = await fetch(tokenUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                    code,
                    client_id: clientId,
                    client_secret: clientSecret,
                    redirect_uri: await federatedAuthnService(log).getThirdPartyRedirectUrl(),
                    grant_type: 'authorization_code',
                }),
            });
        } catch (err) {
            log.error({ err }, 'OIDC: Network error during token exchange');
            throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: 'Network error during token exchange' } });
        }
        if (!tokenResponse.ok) {
            const text = await tokenResponse.text();
            log.error({ status: tokenResponse.status, text }, 'OIDC: Token endpoint returned non-200');
            throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: `Token endpoint error: ${tokenResponse.status}` } });
        }
        let tokenData;
        try {
            tokenData = await tokenResponse.json();
        } catch (err) {
            log.error({ err }, 'OIDC: Failed to parse token response as JSON');
            throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: 'Failed to parse token response as JSON' } });
        }
        if (!tokenData.access_token) {
            log.error({ tokenData }, 'OIDC: No access_token in response');
            throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: 'No access_token in response' } });
        }
        if (tokenData.id_token && jwksUri && issuer) {
            try {
                const { header } = jwtUtils.decode({ jwt: tokenData.id_token });
                const keyLoader = jwksClient({
                    rateLimit: true,
                    cache: true,
                    jwksUri,
                });
                const signingKey = await keyLoader.getSigningKey(header.kid);
                const publicKey = signingKey.getPublicKey();
                const payload = await jwtUtils.decodeAndVerify<any>({
                    jwt: tokenData.id_token,
                    key: publicKey,
                    issuer,
                    algorithm: JwtSignAlgorithm.RS256,
                    audience: clientId,
                });
                if (!payload.email) {
                    log.error({ payload }, 'OIDC: No email in id_token payload');
                    throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: 'No email in id_token' } });
                }
                return {
                    email: payload.email,
                    firstName: payload.given_name || payload.name || '',
                    lastName: payload.family_name || '',
                };
            } catch (err) {
                log.error({ err, id_token: tokenData.id_token }, 'OIDC: id_token validation failed, falling back to userinfo');
            }
        }
        let userinfoResponse;
        try {
            userinfoResponse = await fetch(userinfoUrl, {
                headers: {
                    'Authorization': `Bearer ${tokenData.access_token}`,
                },
            });
        } catch (err) {
            log.error({ err }, 'OIDC: Network error during userinfo fetch');
            throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: 'Network error during userinfo fetch' } });
        }
        if (!userinfoResponse.ok) {
            const text = await userinfoResponse.text();
            log.error({ status: userinfoResponse.status, text }, 'OIDC: Userinfo endpoint returned non-200');
            throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: `Userinfo endpoint error: ${userinfoResponse.status}` } });
        }
        let userinfo;
        try {
            userinfo = await userinfoResponse.json();
        } catch (err) {
            log.error({ err }, 'OIDC: Failed to parse userinfo response as JSON');
            throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: 'Failed to parse userinfo response as JSON' } });
        }
        const emailClaim = claimMap?.email || 'email';
        const firstNameClaim = claimMap?.firstName || 'given_name';
        const lastNameClaim = claimMap?.lastName || 'family_name';
        if (!userinfo[emailClaim]) {
            log.error({ userinfo }, `OIDC: No email in userinfo (looked for claim '${emailClaim}')`);
            throw new ActivepiecesError({ code: ErrorCode.OIDC_AUTH_PROVIDER_ERROR, params: { message: `No email in userinfo (claim: ${emailClaim})` } });
        }
        return {
            email: userinfo[emailClaim],
            firstName: userinfo[firstNameClaim] || userinfo['name'] || '',
            lastName: userinfo[lastNameClaim] || '',
        };
    },
});

type GetLoginUrlParams = {
    clientId: string;
    authorizeUrl: string;
    scope?: string;
    state?: string;
};

type AuthenticateParams = {
    clientId: string;
    clientSecret: string;
    tokenUrl: string;
    userinfoUrl: string;
    code: string;
    authorizeUrl: string;
    scope?: string;
    jwksUri?: string; 
    issuer?: string;  
    claimMap?: Record<string, string>; 
}; 