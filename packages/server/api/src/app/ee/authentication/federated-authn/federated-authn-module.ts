import {
    ApplicationEventName,
} from '@activepieces/ee-shared'
import { AppSystemProp, networkUtils } from '@activepieces/server-shared'
import {
    ALL_PRINCIPAL_TYPES,
    ClaimTokenRequest,
    ThirdPartyAuthnProviderEnum,
} from '@activepieces/shared'
import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { eventsHooks } from '../../../helper/application-events'
import { system } from '../../../helper/system/system'
import { platformUtils } from '../../../platform/platform.utils'
import { federatedAuthnService } from './federated-authn-service'

export const federatedAuthModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(federatedAuthnController, {
        prefix: '/v1/authn/federated',
    })
}

const federatedAuthnController: FastifyPluginAsyncTypebox = async (app) => {
    app.get('/login', LoginRequestSchema, async (req) => {
        return federatedAuthnService(req.log).login({
            providerName: req.query.providerName as ThirdPartyAuthnProviderEnum,
            providerId: req.query.providerId,
        })
    })

    app.post('/claim', ClaimTokenRequestSchema, async (req, reply) => {
        if (!req.body) {
            console.log('ERROR: req.body is null/undefined')
            return reply.status(400).send({ error: 'Missing request body' })
        }
        
        if (!req.body.code) {
            console.log('ERROR: Missing code in request body')
            return reply.status(400).send({ error: 'Missing code parameter' })
        }
        
        if (!req.body.providerName) {
            console.log('ERROR: Missing providerName in request body')
            return reply.status(400).send({ error: 'Missing providerName parameter' })
        }
        

        try {
            const response = await federatedAuthnService(req.log).claim({
                code: req.body.code,
                providerName: req.body.providerName as ThirdPartyAuthnProviderEnum,
                providerId: req.body.providerId,
                platformId: req.body.platformId,
            })
            return response
        } catch (error) {
            console.log('Error in claim handler:', error)
            throw error
        }
    })
}

const LoginRequestSchema = {
    config: {
        allowedPrincipals: ALL_PRINCIPAL_TYPES,
    },
    schema: {
        querystring: Type.Object({
            providerName: Type.Enum(ThirdPartyAuthnProviderEnum),
            state: Type.Optional(Type.String()),
            providerId: Type.Optional(Type.String()),
        }),
    },
}

const ClaimTokenRequestSchema = {
    config: {
        allowedPrincipals: ALL_PRINCIPAL_TYPES,
    },
    schema: {
        body: Type.Object({
            code: Type.String(),
            providerName: Type.Enum(ThirdPartyAuthnProviderEnum),
            providerId: Type.Optional(Type.String()),
            platformId: Type.Optional(Type.String()),
        }),
    },
}

const ClaimTokenRequestSchemaPermissive = {
    config: {
        allowedPrincipals: ALL_PRINCIPAL_TYPES,
    },
    schema: {
        body: Type.Object({
            code: Type.String(),
            providerName: Type.String(), 
            providerId: Type.Optional(Type.String()),
        }, { additionalProperties: true }), 
    },
}