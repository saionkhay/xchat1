<template>
  <div class="container" @click="handleInteraction" @touchstart="handleInteraction">
    <router-view />
  </div>
</template>

<script setup>
import { useNotifications } from "./services/notification"

const notifications = useNotifications()
let interacted = false

function handleInteraction() {
  if (!interacted) {
    notifications.initAudio()
    interacted = true
  }
}
</script>
