<template>
  <VSheet rounded class="pa-1" color="white" elevation="3">
    <VRow id="cmm-logs-controls-row" density="compact" class="w-100 align-center">
      <VCol cols="auto" class="text-subtitle-1 font-weight-medium d-flex align-center">
        <VIcon start size="small" color="primary">mdi-history</VIcon>
        Interacciones
      </VCol>
      <VCol cols="auto" class="ml-auto">
        <VBtn id="cmm-refresh-logs-btn" color="primary" variant="outlined" :loading="loadingLogs" @click="emit('refresh')">
          <VIcon start>mdi-reload</VIcon>
          Refrescar
        </VBtn>
      </VCol>
      <VCol cols="12" class="py-0">
        <VDivider class="my-0" />
      </VCol>
      <VCol style="flex: 1 1 0; min-width: 0">
        <VTextarea
          id="cmm-message-input"
          v-model="message"
          rows="3"
          auto-grow
          clearable
          hide-details
          density="compact"
          variant="outlined"
          placeholder="Mensaje..."
          append-inner-icon="mdi-message-text-outline"
        />
      </VCol>

      <VCol class="cmm-btns-col mr-3" style="max-width: 100px; flex: 0 0 240px">
        <VRow density="compact" class="justify-center">
          <VCol v-if="phoneDigits" sm="6" cols="6" class="d-flex justify-center">
            <VTooltip location="top">
              <template #activator="{ props }">
                <VBtn id="cmm-whatsapp-btn" icon color="green" variant="outlined" v-bind="props" @click="openContact('whatsapp')">
                  <VIcon>mdi-whatsapp</VIcon>
                </VBtn>
              </template>
              <span>WhatsApp</span>
            </VTooltip>
          </VCol>
          <VCol v-if="phoneDigits" sm="6" cols="6" class="d-flex justify-center">
            <VTooltip location="top">
              <template #activator="{ props }">
                <VBtn id="cmm-sms-btn" icon color="teal" variant="outlined" v-bind="props" @click="openContact('sms')">
                  <VIcon>mdi-message-text</VIcon>
                </VBtn>
              </template>
              <span>Mensaje</span>
            </VTooltip>
          </VCol>
          <VCol v-if="phoneDigits" sm="6" cols="6" class="d-flex justify-center">
            <VTooltip location="top">
              <template #activator="{ props }">
                <VBtn id="cmm-call-btn" icon color="primary" variant="outlined" v-bind="props" @click="openContact('llamada')">
                  <VIcon>mdi-phone</VIcon>
                </VBtn>
              </template>
              <span>Llamar</span>
            </VTooltip>
          </VCol>
          <VCol sm="6" cols="6" class="d-flex justify-center">
            <VTooltip location="top">
              <template #activator="{ props }">
                <VBtn id="cmm-face-to-face-btn" icon variant="outlined" color="deep-orange" v-bind="props" @click="openContact('presencial')">
                  <VIcon>mdi-account-group</VIcon>
                </VBtn>
              </template>
              <span>Presencial</span>
            </VTooltip>
          </VCol>
        </VRow>
      </VCol>
      <VCol cols="12" class="mt-1">
        <ChurchMemberTrackingLogTable
          id="cmm-tracking-log-table"
          class="mt-1"
          :loading="loadingLogs"
          :response="logsResponse"
          @edit="(log: unknown) => emit('editLog', log)"
          @delete="(log: unknown) => emit('deleteLog', log)"
          @sorting="(opts: Record<string, unknown>) => emit('sorting', opts)"
        />
      </VCol>
    </VRow>
  </VSheet>
</template>

<style scoped>
  @media (min-width: 600px) {
    .cmm-btns-col {
      max-width: 320px;
    }
  }
</style>

<script setup lang="ts">
  import { useBreakpoint } from 'vuetify'
  const props = defineProps<{
    member: Record<string, unknown>
    logsResponse: { data: unknown[]; total: number }
    loadingLogs: boolean
  }>()

  const emit = defineEmits<{
    refresh: []
    editLog: [log: unknown]
    deleteLog: [log: unknown]
    sorting: [opts: Record<string, unknown>]
    contact: [payload: { medium: string; url?: string | null; message: string }]
  }>()

  const message = ref('')

  const phoneDigits = computed(() => String(props.member.cellphone || '').replace(/\D/g, ''))

  const whatsappHref = computed(() => {
    if (!phoneDigits.value) return null
    const msg = encodeURIComponent(message.value.trim())
    return msg ? `https://wa.me/${phoneDigits.value}?text=${msg}` : `https://wa.me/${phoneDigits.value}`
  })

  const { isIOS } = useUAParser()

  const smsHref = computed(() => {
    if (!phoneDigits.value) return null
    const msg = encodeURIComponent(message.value.trim())
    if (!msg) return `sms:${phoneDigits.value}`
    const separator = isIOS() ? '&' : '?'
    return `sms:${phoneDigits.value}${separator}body=${msg}`
  })

  const telHref = computed(() => (phoneDigits.value ? `tel:${phoneDigits.value}` : null))

  function openContact(medium: 'whatsapp' | 'sms' | 'llamada' | 'presencial') {
    const url = medium === 'whatsapp' ? whatsappHref.value : medium === 'sms' ? smsHref.value : medium === 'llamada' ? telHref.value : null

    if (medium === 'whatsapp' && url) {
      triggerWhatsApp()
    } else if ((medium === 'sms' || medium === 'llamada') && url) {
      window.location.href = url
    }

    emit('contact', { medium, url, message: message.value.trim() })
  }

  function triggerWhatsApp() {
    const digits = phoneDigits.value
    if (!digits) return
    const encoded = encodeURIComponent(message.value.trim())
    const appUrl = encoded ? `whatsapp://send?phone=${digits}&text=${encoded}` : `whatsapp://send?phone=${digits}`
    const webUrl = encoded ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/${digits}`

    let fallback: number | null = null
    function cancelFallback() {
      if (fallback !== null) {
        window.clearTimeout(fallback)
        fallback = null
      }
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('blur', onHide)
    }
    function onHide() {
      cancelFallback()
    }
    function onVis() {
      if (document.hidden) cancelFallback()
    }
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('blur', onHide)

    window.location.href = appUrl

    fallback = window.setTimeout(() => {
      fallback = null
      cancelFallback()
      if (!document.hidden) window.open(webUrl, '_blank', 'noopener')
    }, 1200)
  }
</script>
