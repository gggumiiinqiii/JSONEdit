<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { HistoryRecord, TabName } from '@/types'
import { useIndexedDB } from '@/hooks/useIndexedDB'
import { Delete } from '@element-plus/icons-vue'

interface Props {
  tab: TabName
}

const props = defineProps<Props>()

const emit = defineEmits<{
  select: [content: string]
}>()

const { records, loading, loadAll, removeRecord, clearAll } = useIndexedDB()
const filtered = ref<HistoryRecord[]>([])

onMounted(async () => {
  await loadAll()
  filterByTab()
})

function filterByTab() {
  filtered.value = records.value.filter(r => r.tab === props.tab)
}

async function handleRemove(id: number) {
  await removeRecord(id)
  filterByTab()
}

async function handleClear() {
  await clearAll()
  filterByTab()
}
</script>

<template>
  <div class="history-panel">
    <div class="history-header">
      <span class="history-title">历史记录 ({{ filtered.length }})</span>
      <el-button v-if="filtered.length" size="small" text type="danger" @click="handleClear">
        清空全部
      </el-button>
    </div>
    <div v-loading="loading" class="history-list">
      <div v-for="rec in filtered" :key="rec.id" class="history-item">
        <div class="history-content" @click="emit('select', rec.content)">
          <pre>{{ rec.content.slice(0, 200) }}{{ rec.content.length > 200 ? '...' : '' }}</pre>
          <div class="history-meta">
            <span class="history-type" :class="rec.type">{{ rec.type === 'input' ? '输入' : '输出' }}</span>
            <span class="history-time">{{ new Date(rec.createdAt).toLocaleString('zh-CN') }}</span>
          </div>
        </div>
        <el-button size="small" text type="danger" :icon="Delete" @click="handleRemove(rec.id)" />
      </div>
      <el-empty v-if="!filtered.length && !loading" description="暂无历史记录" />
    </div>
  </div>
</template>

<style scoped>
.history-panel {
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  background: var(--el-bg-color);
}
.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid var(--el-border-color-light);
}
.history-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.history-list {
  max-height: 400px;
  overflow-y: auto;
  padding: 8px;
}
.history-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px;
  border-radius: 4px;
  cursor: default;
  transition: background 0.15s;
}
.history-item:hover {
  background: var(--el-fill-color-light);
}
.history-content {
  flex: 1;
  min-width: 0;
  cursor: pointer;
}
.history-content pre {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-regular);
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 60px;
  overflow: hidden;
}
.history-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  font-size: 11px;
}
.history-type {
  padding: 1px 6px;
  border-radius: 3px;
  font-size: 11px;
}
.history-type.input {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}
.history-type.output {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
}
.history-time {
  color: var(--el-text-color-placeholder);
}
</style>
