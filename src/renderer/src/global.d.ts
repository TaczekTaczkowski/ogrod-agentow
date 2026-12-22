import type { GardenApi } from '../../shared/types'

declare global {
  interface Window {
    garden: GardenApi
  }
}
