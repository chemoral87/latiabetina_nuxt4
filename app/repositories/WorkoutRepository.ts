import { createCommonRepository } from './factory/createCommonRepository'
import type { ApiFn } from './factory/types'

export function createWorkoutRepository(api: ApiFn) {
  return createCommonRepository(api, '/workout-my')
}
