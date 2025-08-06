import { t } from 'i18next';
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { authenticationSession } from '@/lib/authentication-session';
import { useRedirectAfterLogin } from '@/lib/navigation-utils';
import {
  ApFlagId,
  ThirdPartyAuthnProvidersToShowMap,
} from '@activepieces/shared';

import { HorizontalSeparatorWithText } from '../../../components/ui/separator';
import { flagsHooks } from '../../../hooks/flags-hooks';
import { SignInForm } from './sign-in-form';
import { SignUpForm } from './sign-up-form';
import { ThirdPartyLogin } from './third-party-logins';

const BottomNote = ({ isSignup }: { isSignup: boolean }) => {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.toString();

  return isSignup ? (
    <div className="mb-4 text-center text-sm">
      {t('Already have an account?')}
      <Link
        to={`/sign-in?${searchQuery}`}
        className="pl-1 text-muted-foreground hover:text-primary text-sm transition-all duration-200"
      >
        {t('Sign in')}
      </Link>
    </div>
  ) : (
    <div className="mb-4 text-center text-sm">
      {t("Don't have an account?")}
      <Link
        to={`/sign-up?${searchQuery}`}
        className="pl-1 text-muted-foreground hover:text-primary text-sm transition-all duration-200"
      >
        {t('Sign up')}
      </Link>
    </div>
  );
};

const AuthSeparator = ({
  shouldShowSeparator,
}: {
  shouldShowSeparator: boolean;
}) => {
  return shouldShowSeparator ? (
    <HorizontalSeparatorWithText className="my-4">
      {t('OR')}
    </HorizontalSeparatorWithText>
  ) : null;
};

const AuthFormTemplate = React.memo(
  ({ form }: { form: 'signin' | 'signup' }) => {
    const isSignUp = form === 'signup';
    const token = authenticationSession.getToken();
    const redirectAfterLogin = useRedirectAfterLogin();
    const [showCheckYourEmailNote, setShowCheckYourEmailNote] = useState(false);
    
    // Get the environment-controlled flags
    const { data: isEmailAuthEnabled } = flagsHooks.useFlag<boolean>(ApFlagId.EMAIL_AUTH_ENABLED);
    const { data: formLoginEnabled } = flagsHooks.useFlag<boolean>(ApFlagId.FORM_LOGIN_ENABLED);
    const { data: oidcLoginEnabled } = flagsHooks.useFlag<boolean>(ApFlagId.OIDC_LOGIN_ENABLED);
    
    // Determine what to show based on environment variables
    const showFormLogin = formLoginEnabled !== false; // Default to true if undefined
    const showOidcLogin = oidcLoginEnabled === true;   // Must be explicitly true
    
    // Logic for what to display:
    // - If both false: show form login (default behavior)
    // - If FORM_LOGIN_ENABLED=true, OIDC_LOGIN_ENABLED=false: show only form
    // - If FORM_LOGIN_ENABLED=false, OIDC_LOGIN_ENABLED=true: show only OIDC
    // - If both true: show both with separator
    const shouldShowFormLogin = showFormLogin || (!showFormLogin && !showOidcLogin);
    const shouldShowOidcLogin = showOidcLogin;
    const shouldShowSeparator = shouldShowFormLogin && shouldShowOidcLogin && isEmailAuthEnabled && !showCheckYourEmailNote;

    console.log('AuthFormTemplate Debug:', {
      formLoginEnabled,
      oidcLoginEnabled,
      shouldShowFormLogin,
      shouldShowOidcLogin,
      shouldShowSeparator,
      isEmailAuthEnabled,
      showCheckYourEmailNote
    });

    const data = {
      signin: {
        title: t('Welcome Back!'),
        description: t('Enter your email below to sign in to your account'),
        showNameFields: false,
      },
      signup: {
        title: t("Let's Get Started!"),
        description: t('Create your account and start flowing!'),
        showNameFields: true,
      },
    }[form];

    if (token) {
      redirectAfterLogin();
    }

    return (
      <Card className="w-[28rem] rounded-sm drop-shadow-xl">
        {!showCheckYourEmailNote && (
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">{data.title}</CardTitle>
            <CardDescription>{data.description}</CardDescription>
          </CardHeader>
        )}

        <CardContent>
          {/* OIDC Login - Only render here, not in individual forms */}
          {!showCheckYourEmailNote && shouldShowOidcLogin && (
            <div className="mb-4">
              <ThirdPartyLogin isSignUp={isSignUp} />
            </div>
          )}

          {/* Separator between OIDC and Form login */}
          {/* <AuthSeparator shouldShowSeparator={shouldShowSeparator} /> */}

          {/* Form Login */}
          {shouldShowFormLogin && isEmailAuthEnabled ? (
            isSignUp ? (
              <SignUpForm
                setShowCheckYourEmailNote={setShowCheckYourEmailNote}
                showCheckYourEmailNote={showCheckYourEmailNote}
              />
            ) : (
              <SignInForm />
            )
          ) : null}
        </CardContent>

        <BottomNote isSignup={isSignUp} />
      </Card>
    );
  },
);

AuthFormTemplate.displayName = 'AuthFormTemplate';

export { AuthFormTemplate };