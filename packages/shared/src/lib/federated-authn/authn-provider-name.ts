export enum ThirdPartyAuthnProviderEnum {
    GOOGLE = 'google',
    SAML = 'saml',
    OIDC = 'oidc',
}



export interface OidcProviderConfig {
    displayName: string;
    iconUrl?: string;
    clientId: string;
    issuerUrl: string;
}

export type ThirdPartyAuthnProvidersToShowMap = {
    google?: boolean;
    saml?: boolean;
    oidc?: {
        [providerId: string]: OidcProviderConfig;
    };
}

