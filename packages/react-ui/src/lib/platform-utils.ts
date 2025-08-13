// // Create a new file: @/lib/platform-utils.ts

// import { PlatformId } from '@activepieces/shared';
// import { api } from '@/lib/api';

// export const frontendPlatformUtils = {
//   /**
//    * Get platform ID for frontend requests
//    * This mimics the backend platformUtils.getPlatformIdForRequest logic
//    */
//   async getPlatformId(): Promise<PlatformId | null> {
//     try {
//       // First, check if user is authenticated and has a platform
//       const currentUser = await this.getCurrentUser();
//       if (currentUser?.platformId) {
//         return currentUser.platformId;
//       }

//       // If no authenticated user, get the oldest/default platform
//       const defaultPlatform = await this.getDefaultPlatform();
//       return defaultPlatform?.id ?? null;
//     } catch (error) {
//       console.error('Failed to get platform ID:', error);
//       return null;
//     }
//   },

//   /**
//    * Get current authenticated user info
//    */
//   async getCurrentUser() {
//     try {
//       // Adjust this endpoint based on your API structure
//       const response = await api.get('/v1/users/me');
//       return response.data;
//     } catch (error) {
//       // User not authenticated or other error
//       return null;
//     }
//   },

//   /**
//    * Get default/oldest platform (equivalent to backend's getOldestPlatform)
//    */
//   async getDefaultPlatform() {
//     try {
//       // Adjust this endpoint based on your API structure
//       const response = await api.get('/v1/platforms/default');
//       return response.data;
//     } catch (error) {
//       console.error('Failed to get default platform:', error);
//       return null;
//     }
//   },

//   /**
//    * Extract platform info from domain/subdomain
//    * Alternative approach if platform is determined by domain
//    */
//   getPlatformIdFromDomain(): PlatformId | null {
//     const hostname = window.location.hostname;
    
//     // Example logic - adjust based on your domain structure
//     if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
//       return 'default-platform-id'; // or null for development
//     }

//     // Extract subdomain if platforms are subdomain-based
//     const subdomain = hostname.split('.')[0];
//     if (subdomain && subdomain !== 'www' && subdomain !== hostname) {
//       return subdomain; // Use subdomain as platform ID
//     }

//     // If no specific platform found, return null for default
//     return null;
//   }
// };