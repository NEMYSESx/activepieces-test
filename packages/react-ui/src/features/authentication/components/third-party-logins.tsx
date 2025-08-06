import { t } from 'i18next';
import React from 'react';

import { Button } from '@/components/ui/button';
import { INTERNAL_ERROR_TOAST, toast } from '@/components/ui/use-toast';
import {
  ApFlagId,
  ThirdPartyAuthnProviderEnum,
  ThirdPartyAuthnProvidersToShowMap,
  OidcProviderConfig,
} from '@activepieces/shared';

import GoogleIcon from '../../../assets/img/custom/auth/google-icon.svg';
import SamlIcon from '../../../assets/img/custom/auth/saml.svg';
import { flagsHooks } from '../../../hooks/flags-hooks';
import { authenticationApi } from '../../../lib/authentication-api';
import { oauth2Utils } from '../../../lib/oauth2-utils';

const ThirdPartyIcon = ({ icon }: { icon: string }) => {
  return <img src={icon} alt="icon" width={24} height={24} className="mr-2" />;
};

const ThirdPartyLogin = React.memo(({ isSignUp }: { isSignUp: boolean }) => {
  const { data: oidcLoginEnabled } = flagsHooks.useFlag<boolean>(ApFlagId.OIDC_LOGIN_ENABLED);
  const { data: thirdPartyAuthProviders } =
    flagsHooks.useFlag<ThirdPartyAuthnProvidersToShowMap>(
      ApFlagId.THIRD_PARTY_AUTH_PROVIDERS_TO_SHOW_MAP,
    );
  const { data: oidcProvidersConfig } = 
    flagsHooks.useFlag<{[providerId: string]: OidcProviderConfig}>(
      ApFlagId.OIDC_PROVIDERS_CONFIG,
    );
  const { data: thirdPartyRedirectUrl } = flagsHooks.useFlag<string>(
    ApFlagId.THIRD_PARTY_AUTH_PROVIDER_REDIRECT_URL,
  );

  const thirdPartyLogin = oauth2Utils.useThirdPartyLogin();
  const thirdPartyLoginWithProviderId = oauth2Utils.useThirdPartyLoginWithProviderId();

  // DEBUG: Add console logging to identify the issue
  console.log('=== THIRD PARTY LOGIN DEBUG ===');
  console.log('oidcLoginEnabled:', oidcLoginEnabled);
  console.log('thirdPartyAuthProviders:', thirdPartyAuthProviders);
  console.log('oidcProvidersConfig:', oidcProvidersConfig);
  console.log('oidcProvidersConfig entries:', Object.entries(oidcProvidersConfig || {}));
  console.log('Component rendering for isSignUp:', isSignUp);

  if (oidcLoginEnabled === false) {
    return null;
  }

  const handleProviderClick = async (
    event: React.MouseEvent<HTMLButtonElement, MouseEvent>,
    providerName: ThirdPartyAuthnProviderEnum,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    const { loginUrl } = await authenticationApi.getFederatedAuthLoginUrl(
      providerName,
    );

    if (!loginUrl || !thirdPartyRedirectUrl) {
      toast(INTERNAL_ERROR_TOAST);
      return;
    }
    thirdPartyLogin(loginUrl, providerName);
  };

  const handleOidcProviderClick = async (
    event: React.MouseEvent<HTMLButtonElement, MouseEvent>,
    providerId: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    
    console.log('OIDC Provider clicked:', providerId);
    
    try {      
      const { loginUrl } = await authenticationApi.getFederatedAuthLoginUrl(
        ThirdPartyAuthnProviderEnum.OIDC,
        providerId
      );

      if (!loginUrl || !thirdPartyRedirectUrl) {
        toast(INTERNAL_ERROR_TOAST);
        return;
      }
      
      thirdPartyLoginWithProviderId(loginUrl, ThirdPartyAuthnProviderEnum.OIDC, providerId);
    } catch (error) {
      console.error('OIDC login error:', error);
      toast(INTERNAL_ERROR_TOAST);
    }
  };

  const signInWithSaml = () =>
    (window.location.href = '/api/v1/authn/saml/login');

  return (
    <div className="flex flex-col gap-4">
      {/* Google Button */}
      {thirdPartyAuthProviders?.google && (
        <Button
          variant="outline"
          className="w-full rounded-sm"
          onClick={(e) =>
            handleProviderClick(e, ThirdPartyAuthnProviderEnum.GOOGLE)
          }
        >
          <ThirdPartyIcon icon={GoogleIcon} />
          {isSignUp
            ? `${t(`Sign up With`)} ${t('Google')}`
            : `${t(`Sign in`)} ${t('Google')}`}
        </Button>
      )}
      
      {/* SAML Button */}
      {thirdPartyAuthProviders?.saml && (
        <Button
          variant="outline"
          className="w-full rounded-sm"
          onClick={signInWithSaml}
        >
          <ThirdPartyIcon icon={SamlIcon} />
          {isSignUp
            ? `${t(`Sign up With`)} ${t('SAML')}`
            : `${t(`Sign in`)} ${t('SAML')}`}
        </Button>
      )}

      {/* Generic OIDC Button - This should NOT render if you removed it from the flags */}
      {thirdPartyAuthProviders?.oidc && (
        <Button
          variant="outline"
          className="w-full rounded-sm bg-red-100 border-red-300"
          onClick={(e) =>
            handleProviderClick(e, ThirdPartyAuthnProviderEnum.OIDC)
          }
        >
          ⚠️ GENERIC OIDC BUTTON (SHOULD BE REMOVED) ⚠️
        </Button>
      )}

      {/* Specific OIDC Provider Buttons */}
      {oidcProvidersConfig && Object.entries(oidcProvidersConfig).map(([providerId, config]) => {
        console.log(`Rendering OIDC button for provider: ${providerId}`, config);
        return (
          <Button
            key={providerId}
            variant="outline"
            className="w-full rounded-sm"
            onClick={(e) => handleOidcProviderClick(e, providerId)}
          >
            {isSignUp
              ? `${t(`Sign up With`)} ${config.displayName}`
              : `${t(`Login`)} ${config.displayName}`}
          </Button>
        );
      })}

      {/* Debug Information */}
      {process.env.NODE_ENV === 'development' && (
        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-xs">
          <div><strong>Debug Info:</strong></div>
          <div>OIDC Enabled: {String(oidcLoginEnabled)}</div>
          <div>Generic OIDC: {String(thirdPartyAuthProviders?.oidc)}</div>
          <div>OIDC Providers: {oidcProvidersConfig ? Object.keys(oidcProvidersConfig).length : 0}</div>
          <div>Provider IDs: {oidcProvidersConfig ? Object.keys(oidcProvidersConfig).join(', ') : 'none'}</div>
          <div>Component Type: {isSignUp ? 'Sign Up' : 'Sign In'}</div>
        </div>
      )}
    </div>
  );
});

ThirdPartyLogin.displayName = 'ThirdPartyLogin';
export { ThirdPartyLogin };