import { API_URL } from '../config/api'
import { NETS_ASSETS, resolveNetsAssetUrl } from '../config/assets'
import { Vehicle } from '../types'
import { vehicles as fallbackVehicles } from '../data/vehicles'

export class VehicleService {
  /**
   * Normalize vehicle image paths to mounted Cloudinary CDN URLs.
   */
  private normalizeVehicle(v: Vehicle): Vehicle {
    let img = resolveNetsAssetUrl(v.imageUrl || '')
    // Force sedan/sienna imagery if the backend still returns an SUV placeholder for these models
    if (img.includes('suv.png') || img.includes('/vehicles/suv')) {
      if (v.slug.includes('sedan')) img = NETS_ASSETS.vehicles.sedan
      else if (v.slug.includes('sienna')) img = NETS_ASSETS.vehicles.sienna
    }

    const fallback = fallbackVehicles.find(
      (fb) => fb.slug === v.slug || fb.id === v.id || fb.slug.toLowerCase() === (v.slug || '').toLowerCase()
    )

    const resolvedImg = img || (fallback ? fallback.imageUrl : NETS_ASSETS.vehicles.sedan)

    return {
      ...v,
      imageUrl: resolvedImg,
      editorialStory: v.editorialStory || (fallback ? fallback.editorialStory : ''),
      recommendedFor: v.recommendedFor || (fallback ? fallback.recommendedFor : []),
      gallery: v.gallery ? v.gallery.map(resolveNetsAssetUrl) : (fallback ? fallback.gallery : [resolvedImg]),
    }
  }

  /**
   * Fetch all vehicles from backend REST API (with static fallback).
   */
  public async getVehicles(): Promise<Vehicle[]> {
    try {
      const res = await fetch(`${API_URL}/vehicles`)
      if (res.ok) {
        const json = await res.json()
        if (json.data && Array.isArray(json.data.vehicles) && json.data.vehicles.length > 0) {
          return json.data.vehicles.map((v: Vehicle) => this.normalizeVehicle(v))
        }
      }
    } catch (err) {
      console.warn('⚠️ [VEHICLE SERVICE] Could not reach Go backend API, using local fallback:', err)
    }
    return fallbackVehicles.map((v) => this.normalizeVehicle(v))
  }

  /**
   * Fetch single vehicle by slug.
   */
  public async getVehicleBySlug(slug: string): Promise<Vehicle | undefined> {
    const targetSlug = slug.toLowerCase()
    try {
      const res = await fetch(`${API_URL}/vehicles/${slug}`)
      if (res.ok) {
        const json = await res.json()
        if (json.data && json.data.vehicle) {
          return this.normalizeVehicle(json.data.vehicle)
        }
      }
    } catch (err) {
      console.warn('⚠️ [VEHICLE SERVICE] Could not fetch vehicle detail from backend:', err)
    }

    const all = await this.getVehicles()
    return all.find(
      (v) =>
        v.slug.toLowerCase() === targetSlug ||
        v.id.toLowerCase() === targetSlug ||
        targetSlug.includes(v.slug.toLowerCase()) ||
        v.slug.toLowerCase().includes(targetSlug)
    )
  }
}

export const vehicleService = new VehicleService()
