import { api } from '@/lib/api';
import {
  CreateOtpRequestBody,
  ResetPasswordRequestBody,
  VerifyEmailRequestBody,
} from '@activepieces/ee-shared';
import {
  AuthenticationResponse,
  ClaimTokenRequest,
  FederatedAuthnLoginResponse,
  ProjectRole,
  SignInRequest,
  SignUpRequest,
  SwitchPlatformRequest,
  SwitchProjectRequest,
  ThirdPartyAuthnProviderEnum,
} from '@activepieces/shared';

export const authenticationApi = {
  signIn(request: SignInRequest) {
    return api.post<AuthenticationResponse>(
      '/v1/authentication/sign-in',
      request,
    );
  },
  signUp(request: SignUpRequest) {
    return api.post<AuthenticationResponse>(
      '/v1/authentication/sign-up',
      request,
    );
  },
  getFederatedAuthLoginUrl(
    providerName: ThirdPartyAuthnProviderEnum, 
    providerId?: string
  ) {
    const params: any = { providerName };
    if (providerId) {
      params.providerId = providerId;
    }
    return api.get<FederatedAuthnLoginResponse>(`/v1/authn/federated/login`, params);
  },
  getCurrentProjectRole() {
    return api.get<{ role: ProjectRole }>('/v1/project-members/role');
  },
  claimThirdPartyRequest(request: ClaimTokenRequest & { providerId?: string }) {
    if (!request.code) {
      throw new Error('Missing code in claim request');
    }
    if (!request.providerName) {
      throw new Error('Missing providerName in claim request');
    }
    
    return api.post<AuthenticationResponse>(
      '/v1/authn/federated/claim',
      request,
    );
  },
  sendOtpEmail(request: CreateOtpRequestBody) {
    return api.post('/v1/otp', request);
  },
  resetPassword(request: ResetPasswordRequestBody) {
    return api.post('/v1/authn/local/reset-password', request);
  },
  verifyEmail(request: VerifyEmailRequestBody) {
    return api.post('/v1/authn/local/verify-email', request);
  },
  switchProject(request: SwitchProjectRequest) {
    return api.post<AuthenticationResponse>(
      `/v1/authentication/switch-project`,
      request,
    );
  },
  switchPlatform(request: SwitchPlatformRequest) {
    return api.post<AuthenticationResponse>(
      `/v1/authentication/switch-platform`,
      request,
    );
  },
};