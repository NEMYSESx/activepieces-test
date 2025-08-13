import { AppSystemProp } from '@activepieces/server-shared'
import {
    AuthenticationResponse,
    FederatedAuthnLoginResponse,
    UserIdentityProvider,
    ThirdPartyAuthnProviderEnum,
} from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { authenticationService } from '../../../authentication/authentication.service'
import { system } from '../../../helper/system/system'
import { domainHelper } from '../../custom-domains/domain-helper'
// import { googleAuthnProvider } from './google-authn-provider'
import { oidcAuthnProvider } from './oidc-authn-provider'
import { saveState } from './state.service'
import { randomUUID } from 'crypto';
import { platformUtils } from '../../../platform/platform.utils'


export const federatedAuthnService = (log: FastifyBaseLogger) => ({
    async login({
        providerName,
    }: LoginParams & { providerName: ThirdPartyAuthnProviderEnum, state?: string }): Promise<FederatedAuthnLoginResponse> {

        if (providerName === ThirdPartyAuthnProviderEnum.OIDC) {
            const finalState = randomUUID();
            await saveState(finalState)

            const { clientId, authorizeUrl, scope } = await getOIDCConfig()
            const loginUrl = await oidcAuthnProvider(log).getLoginUrl({
                clientId,
                authorizeUrl,
                scope,
                state: finalState,
            })

            return { loginUrl }
        }

        throw new Error(`Unsupported login provider: ${providerName}`)
    },

    async claim({
        code,
        providerName,
        providerId,
        platformId,
    }: ClaimParams & { providerName: ThirdPartyAuthnProviderEnum, providerId?: string }): Promise<AuthenticationResponse> {
        console.log("fedrated",platformId)
        if (providerName === ThirdPartyAuthnProviderEnum.OIDC) {
            const { clientId, clientSecret, tokenUrl, userinfoUrl, authorizeUrl, scope } = await getOIDCConfig()
            const idToken = await oidcAuthnProvider(log).authenticate({
                clientId,
                clientSecret,
                tokenUrl,
                userinfoUrl,
                code,
                authorizeUrl,
                scope,
            })

            return authenticationService(log).federatedAuthn({
                email: idToken.email,
                firstName: idToken.firstName ?? 'john',
                lastName: idToken.lastName ?? 'doe',
                trackEvents: true,
                newsLetter: true,
                provider: UserIdentityProvider.OIDC,
                predefinedPlatformId: platformId ?? null,
            })
        }

        throw new Error(`Unsupported claim provider: ${providerName}`)
    },

    async getThirdPartyRedirectUrl(): Promise<string> {
    const redirectUrl = await domainHelper.getPublicApiUrl({
        path: '/redirect',
    });

    log.info({ redirectUrl }, 'Generated redirect URL');

    return redirectUrl;
}

})

async function getGoogleClientConfig() {
    return {
        clientId: system.getOrThrow(AppSystemProp.GOOGLE_CLIENT_ID),
        clientSecret: system.getOrThrow(AppSystemProp.GOOGLE_CLIENT_SECRET),
    }
}

async function getOIDCConfig() {
    console.log('Using environment variables for OIDC config')
    return {
        clientId: system.getOrThrow(AppSystemProp.OIDC_CLIENT_ID),
        clientSecret: system.getOrThrow(AppSystemProp.OIDC_CLIENT_SECRET),
        tokenUrl: system.getOrThrow(AppSystemProp.OIDC_TOKEN_URL),
        userinfoUrl: system.getOrThrow(AppSystemProp.OIDC_USERINFO_URL),
        authorizeUrl: system.getOrThrow(AppSystemProp.OIDC_AUTHORIZE_URL),
        scope: 'openid email profile',
    }
}

type LoginParams = {
    providerId?: string,
}

type ClaimParams = {
    code: string,
    providerId?: string,
    platformId?: string,
}
