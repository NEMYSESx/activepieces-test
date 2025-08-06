import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { authenticationController } from './authentication.controller'
import { platformUtils } from '../platform/platform.utils';
import { federatedAuthnService } from '../ee/authentication/federated-authn/federated-authn-service';
import { ThirdPartyAuthnProviderEnum } from '@activepieces/shared';

export const authenticationModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(authenticationController, {
        prefix: '/v1/authentication',
    })

}
