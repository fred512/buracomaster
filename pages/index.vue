<template>
  <div style="padding: 2rem; font-family: sans-serif">
    <h1>Buraco Master</h1>
    <p>Status Firebase: <strong>{{ status }}</strong></p>
    <p v-if="error" style="color: red">Erro: {{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { collection, getDocs } from 'firebase/firestore'

const status = ref('verificando...')
const error = ref('')

onMounted(async () => {
  try {
    const { db } = useFirebase()
    // testa leitura de uma coleção (pode estar vazia, mas confirma conexão)
    await getDocs(collection(db, '_ping_test_'))
    status.value = 'conectado ✅'
  } catch (e: any) {
    // "permission-denied" ainda confirma que o Firebase respondeu
    if (e?.code === 'permission-denied') {
      status.value = 'conectado ✅ (regras bloqueiam acesso anônimo)'
    } else {
      status.value = 'erro ❌'
      error.value = e?.message ?? String(e)
    }
  }
})
</script>
