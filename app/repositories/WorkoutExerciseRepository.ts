import { createCommonRepository } from './factory/createCommonRepository'
import type { ApiFn } from './factory/types'

export function createWorkoutExerciseRepository(api: ApiFn) {
  return createCommonRepository(api, '/workout-exercise')
}
