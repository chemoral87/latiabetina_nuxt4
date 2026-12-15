import { createCommonRepository } from './factory/createCommonRepository'
import type { ApiFn } from './factory/types'

export function createWorkoutScheduleRepository(api: ApiFn) {
  return createCommonRepository(api, '/workout-schedule')
}
