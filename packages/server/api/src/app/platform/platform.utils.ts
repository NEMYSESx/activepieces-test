import { PlatformId, PlatformWithoutSensitiveData, PrincipalType } from '@activepieces/shared'
import { FastifyRequest } from 'fastify'
import { platformService } from './platform.service'

export const platformUtils = {
    async getPlatformIdForRequest(req: FastifyRequest): Promise<PlatformId | null> {
        if (req.principal.type !== PrincipalType.UNKNOWN) {
            return req.principal.platform.id
        }

        const oldestPlatform = await platformService.getOldestPlatform()
        return oldestPlatform?.id ?? null
    },

    isCustomerOnDedicatedDomain(platform: PlatformWithoutSensitiveData): boolean {
        return false
    },
}