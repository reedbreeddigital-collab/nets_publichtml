/**
 * Mounted Cloudinary CDN Image Assets (Cloud: iqwyufpt)
 */

export const CLOUDINARY_CLOUD_NAME = 'iqwyufpt'

export const NETS_ASSETS = {
  branding: {
    logo: 'https://res.cloudinary.com/iqwyufpt/image/upload/v1795139999/nets_assets/branding/logo.png',
    logoWhite: 'https://res.cloudinary.com/iqwyufpt/image/upload/v1795140000/nets_assets/branding/logo-white-final.png',
  },
  vehicles: {
    coaster: 'https://res.cloudinary.com/iqwyufpt/image/upload/v1795139996/nets_assets/vehicles/coaster.jpg',
    hiace: 'https://res.cloudinary.com/iqwyufpt/image/upload/v1795139995/nets_assets/vehicles/hiace.jpg',
    sedan: 'https://res.cloudinary.com/iqwyufpt/image/upload/v1795139996/nets_assets/vehicles/sedan.jpg',
    sienna: 'https://res.cloudinary.com/iqwyufpt/image/upload/v1795139996/nets_assets/vehicles/sienna.jpg',
    suv: 'https://res.cloudinary.com/iqwyufpt/image/upload/v1795140000/nets_assets/vehicles/suv.png',
  },
} as const

const LOCAL_TO_CLOUDINARY: Record<string, string> = {
  '/vehicles/coaster.jpg': NETS_ASSETS.vehicles.coaster,
  '/vehicles/hiace.jpg': NETS_ASSETS.vehicles.hiace,
  '/vehicles/Sedan.jpeg': NETS_ASSETS.vehicles.sedan,
  '/vehicles/sedan.jpeg': NETS_ASSETS.vehicles.sedan,
  '/vehicles/Sienna.jpeg': NETS_ASSETS.vehicles.sienna,
  '/vehicles/sienna.jpeg': NETS_ASSETS.vehicles.sienna,
  '/vehicles/suv.png': NETS_ASSETS.vehicles.suv,
  '/vehicles/suv.jpg': NETS_ASSETS.vehicles.suv,
  '/logo.png': NETS_ASSETS.branding.logo,
  '/logo-white-final.png': NETS_ASSETS.branding.logoWhite,
}

export function resolveNetsAssetUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return ''
  const normalized = pathOrUrl.replace('/images/vehicles/', '/vehicles/')
  if (LOCAL_TO_CLOUDINARY[normalized]) {
    return LOCAL_TO_CLOUDINARY[normalized]
  }
  return normalized
}
