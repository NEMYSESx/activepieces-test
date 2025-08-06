import { AppSystemProp } from '@activepieces/server-shared'
import { ApEdition, ApFlagId, isNil, PrincipalType, ThirdPartyAuthnProviderEnum } from '@activepieces/shared'
import { flagService } from '../../flags/flag.service'
import { FlagsServiceHooks } from '../../flags/flags.hooks'
import { system } from '../../helper/system/system'
import { platformService } from '../../platform/platform.service'
import { platformUtils } from '../../platform/platform.utils'
import { federatedAuthnService } from '../authentication/federated-authn/federated-authn-service'
import { domainHelper } from '../custom-domains/domain-helper'
import { appearanceHelper } from '../helper/appearance-helper'

export const enterpriseFlagsHooks: FlagsServiceHooks = {
    async modify({ flags, request }) {
        const modifiedFlags: Record<string, string | boolean | number | Record<string, unknown>> = { ...flags }
        const platformIdFromPrincipal = request.principal.type === PrincipalType.UNKNOWN ? null : request.principal.platform.id;
        const platformId = platformIdFromPrincipal ?? await platformUtils.getPlatformIdForRequest(request);
        const edition = system.getEdition();

        const formLoginEnabled = process.env.FORM_LOGIN_ENABLED !== 'false'; 
        const oidcLoginEnabled = process.env.OIDC_LOGIN_ENABLED === 'true'; 

        modifiedFlags[ApFlagId.FORM_LOGIN_ENABLED] = formLoginEnabled;
        modifiedFlags[ApFlagId.OIDC_LOGIN_ENABLED] = oidcLoginEnabled;

        const oidcEnvVarsPresent =
            !!process.env.AP_OIDC_CLIENT_ID &&
            !!process.env.AP_OIDC_CLIENT_SECRET &&
            !!process.env.AP_OIDC_TOKEN_URL &&
            !!process.env.AP_OIDC_USERINFO_URL &&
            !!process.env.AP_OIDC_AUTHORIZE_URL;
        
        if (!platformId) {
            modifiedFlags[ApFlagId.THIRD_PARTY_AUTH_PROVIDERS_TO_SHOW_MAP] = {
                [ThirdPartyAuthnProviderEnum.GOOGLE]: !!process.env.AP_GOOGLE_CLIENT_ID && oidcLoginEnabled,
                [ThirdPartyAuthnProviderEnum.SAML]: false && oidcLoginEnabled, 
                [ThirdPartyAuthnProviderEnum.OIDC]: oidcEnvVarsPresent && oidcLoginEnabled,
            };

            if (oidcEnvVarsPresent && oidcLoginEnabled) {
                modifiedFlags[ApFlagId.OIDC_PROVIDERS_CONFIG] = {
                    default: {
                        clientId: process.env.AP_OIDC_CLIENT_ID,
                        displayName: process.env.AP_OIDC_DISPLAY_NAME || 'OIDC',
                        iconUrl: process.env.AP_OIDC_ICON_URL || '',
                    }
                };
            } else {
                modifiedFlags[ApFlagId.OIDC_PROVIDERS_CONFIG] = {};
            }

            request.log.info({ 
                formLoginEnabled,
                oidcLoginEnabled,
                oidcEnvVarsPresent,
                thirdPartyProvidersMap: modifiedFlags[ApFlagId.THIRD_PARTY_AUTH_PROVIDERS_TO_SHOW_MAP],
                oidcProvidersConfig: modifiedFlags[ApFlagId.OIDC_PROVIDERS_CONFIG]
            }, 'Login control flags configuration (no platform)');

            return modifiedFlags;
        }
        
        const platformWithPlan = await platformService.getOneWithPlanOrThrow(platformId as string);
        const platform = await platformService.getOneOrThrow(platformId as string);
        
        modifiedFlags[ApFlagId.EMAIL_AUTH_ENABLED] = platform.emailAuthEnabled;
        modifiedFlags[ApFlagId.SHOW_POWERED_BY_IN_FORM] = platformWithPlan.plan.showPoweredBy;
        modifiedFlags[ApFlagId.THEME] = await appearanceHelper.getTheme({
            platformId,
        });
        modifiedFlags[ApFlagId.SHOW_COMMUNITY] = platformWithPlan.plan.showPoweredBy;
        modifiedFlags[ApFlagId.SHOW_CHANGELOG] = !platformWithPlan.plan.embeddingEnabled;
        modifiedFlags[ApFlagId.SHOW_BILLING] = !platformUtils.isCustomerOnDedicatedDomain(platformWithPlan) && system.getEdition() === ApEdition.CLOUD;
        modifiedFlags[ApFlagId.CLOUD_AUTH_ENABLED] = platform.cloudAuthEnabled;
        modifiedFlags[ApFlagId.PUBLIC_URL] = await domainHelper.getPublicUrl({
            path: '',
            platformId,
        });
        modifiedFlags[ApFlagId.SAML_AUTH_ACS_URL] = await domainHelper.getInternalApiUrl({
            path: '/v1/authn/saml/acs',
            platformId,
        });
        modifiedFlags[
            ApFlagId.WEBHOOK_URL_PREFIX
        ] = await domainHelper.getPublicApiUrl({
            path: '/v1/webhooks',
            platformId,
        });
        modifiedFlags[ApFlagId.THIRD_PARTY_AUTH_PROVIDER_REDIRECT_URL] = await federatedAuthnService(request.log).getThirdPartyRedirectUrl();
        
        const hasGoogleConfig = platform.federatedAuthProviders?.google || !!process.env.AP_GOOGLE_CLIENT_ID;
        const hasSamlConfig = !!platform.federatedAuthProviders?.saml;
        
        const platformOidcConfig = platform.federatedAuthProviders?.oidc;
        const hasOidcPlatformConfig = platformOidcConfig && Object.keys(platformOidcConfig).length > 0;
        const hasOidcConfig = hasOidcPlatformConfig || oidcEnvVarsPresent;

        modifiedFlags[ApFlagId.THIRD_PARTY_AUTH_PROVIDERS_TO_SHOW_MAP] = {
            [ThirdPartyAuthnProviderEnum.GOOGLE]: hasGoogleConfig && oidcLoginEnabled,
            [ThirdPartyAuthnProviderEnum.SAML]: hasSamlConfig && oidcLoginEnabled,
            // [ThirdPartyAuthnProviderEnum.OIDC]: hasOidcConfig && oidcLoginEnabled,
        };

        if (hasOidcPlatformConfig && platformOidcConfig && oidcLoginEnabled) {
            const oidcProvidersConfig: Record<string, any> = {};
            Object.entries(platformOidcConfig).forEach(([providerId, config]: [string, any]) => {
                oidcProvidersConfig[providerId] = {
                    displayName: config.displayName || 'OIDC',
                    iconUrl: config.iconUrl || '',
                    clientId: config.clientId, 
                };
            });
            modifiedFlags[ApFlagId.OIDC_PROVIDERS_CONFIG] = oidcProvidersConfig;
        } else if (oidcEnvVarsPresent && oidcLoginEnabled) {
            modifiedFlags[ApFlagId.OIDC_PROVIDERS_CONFIG] = {
                default: {
                    displayName: process.env.AP_OIDC_DISPLAY_NAME || 'OIDC',
                    iconUrl: process.env.AP_OIDC_ICON_URL || '',
                    clientId: process.env.AP_OIDC_CLIENT_ID,
                }
            };
        } else {
            modifiedFlags[ApFlagId.OIDC_PROVIDERS_CONFIG] = {};
        }

        request.log.info({ 
            formLoginEnabled,
            oidcLoginEnabled,
            hasGoogleConfig,
            hasSamlConfig,
            hasOidcConfig,
            hasOidcPlatformConfig,
            oidcEnvVarsPresent,
            thirdPartyProvidersMap: modifiedFlags[ApFlagId.THIRD_PARTY_AUTH_PROVIDERS_TO_SHOW_MAP],
            oidcProvidersConfig: modifiedFlags[ApFlagId.OIDC_PROVIDERS_CONFIG]
        }, 'Final auth provider configuration with login controls');

        return modifiedFlags;
    },
}