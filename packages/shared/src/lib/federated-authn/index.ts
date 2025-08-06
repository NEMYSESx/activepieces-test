import { Static, Type } from '@sinclair/typebox'
import { Nullable } from '../common'
import { ThirdPartyAuthnProviderEnum } from './authn-provider-name'

export * from './authn-provider-name'

export const federatedAuthnLoginResponse = Type.Object({
    loginUrl: Type.String(),
})
export type FederatedAuthnLoginResponse = Static<typeof federatedAuthnLoginResponse>

// Updated ClaimTokenRequest to support both legacy providerName and new providerId for OIDC
export const ClaimTokenRequest = Type.Object({
    providerName: Type.Optional(Type.Enum(ThirdPartyAuthnProviderEnum)), // Legacy field
    providerId: Type.Optional(Type.String()), // New field for OIDC providers
    code: Type.String(),
    state: Type.Optional(Type.String()), // Add state parameter for OAuth2
})

export type ClaimTokenRequest = Static<typeof ClaimTokenRequest>

export const GoogleAuthnProviderConfig = Type.Object({
    clientId: Type.String(),
    clientSecret: Type.String(),
})
export type GoogleAuthnProviderConfig = Static<typeof GoogleAuthnProviderConfig>

export const GithubAuthnProviderConfig = Type.Object({
    clientId: Type.String(),
    clientSecret: Type.String(),
})
export type GithubAuthnProviderConfig = Static<typeof GithubAuthnProviderConfig>

export const SAMLAuthnProviderConfig = Type.Object({
    idpMetadata: Type.String(),
    idpCertificate: Type.String(),
})
export type SAMLAuthnProviderConfig = Static<typeof SAMLAuthnProviderConfig>

// Enhanced OIDC configuration for multiple providers
export const OIDCAuthnProviderConfig = Type.Object({
    clientId: Type.String(),
    clientSecret: Type.String(),
    issuer: Type.String(), // OIDC issuer URL
    scope: Type.Optional(Type.String()),
    displayName: Type.String(), // For UI display
    iconUrl: Type.Optional(Type.String()), // Custom icon URL
    // Optional manual endpoints (if issuer discovery fails)
    tokenUrl: Type.Optional(Type.String()),
    userinfoUrl: Type.Optional(Type.String()),
    authorizeUrl: Type.Optional(Type.String()),
});
export type OIDCAuthnProviderConfig = Static<typeof OIDCAuthnProviderConfig>;

// Configuration for multiple OIDC providers
export const OIDCProvidersConfig = Type.Record(Type.String(), OIDCAuthnProviderConfig);
export type OIDCProvidersConfig = Static<typeof OIDCProvidersConfig>;

export const FederatedAuthnProviderConfig = Type.Object({
    google: Nullable(GoogleAuthnProviderConfig),
    github: Nullable(GithubAuthnProviderConfig),
    saml: Nullable(SAMLAuthnProviderConfig),
    oidc: Nullable(OIDCProvidersConfig), // Support multiple OIDC providers
})
export type FederatedAuthnProviderConfig = Static<typeof FederatedAuthnProviderConfig>

export const FederatedAuthnProviderConfigWithoutSensitiveData = Type.Object({
    google: Nullable(Type.Pick(GoogleAuthnProviderConfig, ['clientId'])),
    github: Nullable(Type.Pick(GithubAuthnProviderConfig, ['clientId'])),
    saml: Nullable(Type.Object({})),
    oidc: Nullable(Type.Record(Type.String(), Type.Pick(OIDCAuthnProviderConfig, ['clientId', 'displayName', 'iconUrl', 'scope']))),
})

export type FederatedAuthnProviderConfigWithoutSensitiveData = Static<typeof FederatedAuthnProviderConfigWithoutSensitiveData>
