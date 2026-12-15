import { createCommonRepository } from '~/repositories/factory/createCommonRepository'
import { createRoleRepository } from '~/repositories/RoleRepository'
import { createOrganizationRepository } from '~/repositories/OrganizationRepository'
import { createSaleRepository } from '~/repositories/SaleRepository'
import { createProductRepository } from '~/repositories/ProductRepository'
import { createTestimonyRepository } from '~/repositories/TestimonyRepository'
import { createChurchEventRepository } from '~/repositories/ChurchEventRepository'
import { createChurchMemberRepository, createChurchMemberTrackingLogRepository } from '~/repositories/ChurchMemberRepository'
import { createPermissionRepository } from '~/repositories/PermissionRepository'
import { createConsoSheetRepository } from '~/repositories/ConsoSheetRepository'
import { createConsolidatorGroupRepository } from '~/repositories/ConsolidatorGroupRepository'
import { createSongRepository } from '~/repositories/SongRepository'
import { createScoreRepository } from '~/repositories/ScoreRepository'
import { createProfileRepository } from '~/repositories/ProfileRepository'
import { createWhatsAppRepository } from '~/repositories/WhatsAppRepository'
import { createAssistanceRepository } from '~/repositories/AssistanceRepository'
import { createProfessionalRepository } from '~/repositories/ProfessionalRepository'
import { createLogEntryRepository } from '~/repositories/LogEntryRepository'
import { createWorkoutRepository } from '~/repositories/WorkoutRepository'
import { createWorkoutExerciseRepository } from '~/repositories/WorkoutExerciseRepository'
import { createWorkoutScheduleRepository } from '~/repositories/WorkoutScheduleRepository'

export function useRepository() {
  const { $api } = useApi()

  return {
    Organization: createOrganizationRepository($api),
    Auditorium: createCommonRepository($api, '/auditorium'),
    AuditoriumEvent: createCommonRepository($api, '/auditorium-event'),
    AuditoriumEventSeat: createCommonRepository($api, '/auditorium-event-seat'),
    AuditoriumEventSeatLog: createCommonRepository($api, '/auditorium-event-seat-log'),
    User: createCommonRepository($api, '/user'),
    Role: createRoleRepository($api, '/role'),
    Permission: createPermissionRepository($api),
    Profile: createProfileRepository($api),
    Testimony: createTestimonyRepository($api),
    ChurchEvent: createChurchEventRepository($api),
    Song: createSongRepository($api),
    Score: createScoreRepository($api),
    Sale: createSaleRepository($api),
    Product: createProductRepository($api),
    ConsoSheet: createConsoSheetRepository($api),
    ConsolidatorGroup: createConsolidatorGroupRepository($api),
    ChurchMember: createChurchMemberRepository($api),
    ChurchMemberTrackingLog: createChurchMemberTrackingLogRepository($api),
    WhatsApp: createWhatsAppRepository($api),
    Assistance: createAssistanceRepository($api),
    Professional: createProfessionalRepository($api),
    LogEntry: createLogEntryRepository($api),
    Workout: createWorkoutRepository($api),
    WorkoutExercise: createWorkoutExerciseRepository($api),
    WorkoutSchedule: createWorkoutScheduleRepository($api),
  }
}
