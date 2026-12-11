<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { IconClockOff, IconLock, IconShieldOff, IconPaperclip } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { formatScore } from '@/utils/format'
import EvidenceUploader from '@/components/EvidenceUploader.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'

const route = useRoute()
const auth = useAuthStore()
const state = ref('loading')
const res = ref(null)
const token = computed(() => route.params.token)

async function load() {
  state.value = 'loading'
  try {
    const viewer = auth.isLoggedIn ? { userId: auth.user.id, role: auth.currentRole } : null
    res.value = await api.publicApi.getShare(token.value, viewer)
    state.value = res.value.status
  } catch {
    state.value = 'error'
  }
}
onMounted(load)

const ROWS = [
  ['c1', 'องค์ 1 ประสิทธิภาพและประสิทธิผลการปฏิบัติงาน', 80],
  ['c2', 'องค์ 2 การมีส่วนร่วมในการพัฒนาการศึกษา', 10],
  ['c3', 'องค์ 3 วินัย คุณธรรม จริยธรรม จรรยาบรรณ', 10],
]
const data = computed(() => res.value?.data)
</script>

<template>
  <div>
    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />

    <section v-else-if="state === 'expired'" class="notice card">
      <IconClockOff :size="40" class="mx-auto text-3" aria-hidden="true" />
      <h1 class="text-2xl font-semibold mt-3">ลิงก์นี้หมดอายุหรือถูกยกเลิกแล้ว</h1>
      <p class="text-2 mt-2">ขอลิงก์ใหม่จากครูเจ้าของผลประเมิน</p>
    </section>
    <section v-else-if="state === 'login_required'" class="notice card">
      <IconLock :size="40" class="mx-auto text-3" aria-hidden="true" />
      <h1 class="text-2xl font-semibold mt-3">ลิงก์นี้เปิดได้เฉพาะผู้ที่ได้รับสิทธิ์</h1>
      <p class="text-2 mt-2">เข้าสู่ระบบก่อน แล้วระบบจะพากลับมาที่หน้านี้</p>
      <RouterLink :to="`/login?redirect=/share/${token}`" class="primary mt-6">เข้าสู่ระบบ</RouterLink>
    </section>
    <section v-else-if="state === 'forbidden'" class="notice card">
      <IconShieldOff :size="40" class="mx-auto text-3" aria-hidden="true" />
      <h1 class="text-2xl font-semibold mt-3">คุณไม่มีสิทธิ์เปิดลิงก์นี้</h1>
      <p class="text-2 mt-2">ลิงก์นี้เปิดได้เฉพาะผู้ประเมินของครูคนนี้ งานบุคลากร และแอดมิน</p>
    </section>

    <article v-else-if="data" class="grid gap-5">
      <header>
        <p class="text-sm text-2">บทสรุปผลการประเมินเพื่อเลื่อนเงินเดือน · ปีงบประมาณ {{ data.roundLabel }}</p>
        <h1 class="font-semibold mt-1" style="font-size: var(--fs-30)">{{ data.teacher.name }}</h1>
        <p class="text-2">{{ [data.teacher.standingLabel, data.teacher.departmentName && `แผนก${data.teacher.departmentName}`, data.collegeName].filter(Boolean).join(' · ') }}</p>
      </header>

      <section v-if="data.scores" data-test="share-total" class="card p-5 flex flex-wrap items-center gap-4">
        <div>
          <p class="text-sm text-2">ผลรวม (ค่าเฉลี่ยของผู้ประเมิน)</p>
          <p class="num font-semibold" style="font-size: 44px; line-height: 1.1; color: var(--brand-700)">{{ formatScore(data.scores.total) }}</p>
        </div>
        <p class="text-xl font-semibold">· {{ data.grade }}</p>
      </section>
      <p v-else class="card p-5 text-2">ผลการประเมินรอบนี้ยังไม่สมบูรณ์</p>

      <div v-if="data.scores" class="card overflow-x-auto">
        <table class="w-full text-sm" style="border-collapse: collapse">
          <caption class="sr-only">คะแนนรายองค์ประกอบ</caption>
          <tbody>
            <tr v-for="[key, label, full] in ROWS" :key="key" style="border-bottom: 1px solid var(--line)">
              <th scope="row" class="px-4 py-3 text-left font-normal">{{ label }}</th>
              <td class="px-4 py-3 text-right num">{{ formatScore(data.scores[key]) }} <span class="text-2">/ {{ full }}</span></td>
            </tr>
            <tr><th scope="row" class="px-4 py-3 text-left font-semibold">รวม</th><td class="px-4 py-3 text-right num font-semibold">{{ formatScore(data.scores.total) }} <span class="text-2 font-normal">/ 100</span></td></tr>
          </tbody>
        </table>
      </div>

      <section data-test="share-evidence" class="card p-5">
        <h2 class="font-semibold flex items-center gap-2"><IconPaperclip :size="18" aria-hidden="true" />หลักฐาน {{ data.evidence.count }} รายการ</h2>
        <EvidenceUploader v-if="data.evidence.files" class="mt-3" :model-value="data.evidence.files" readonly label="ไฟล์หลักฐาน" />
        <p v-else class="text-sm text-2 mt-1">ครูเลือกแสดงเฉพาะจำนวนไฟล์</p>
      </section>
      <p class="text-xs text-2">หน้านี้ไม่แสดงเลขบัตรประชาชนและเงินเดือน</p>
    </article>
  </div>
</template>

<style scoped>
.notice { max-width: 560px; margin: 32px auto; padding: 40px 24px; text-align: center; }
.primary { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border-radius: var(--radius-control); background: var(--brand-600); color: #fff; text-decoration: none; }
.primary:hover { background: var(--brand-700); }
</style>
