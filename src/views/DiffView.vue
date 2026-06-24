<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import MonacoEditor from '@/components/MonacoEditor.vue'
import DiffEditor from '@/components/DiffEditor.vue'
import { useJsonStore } from '@/stores/json'
import { formatJson } from '@/utils/json'

const store = useJsonStore()

const leftInput = ref('{\n  "name": "JSON工具箱",\n  "version": 1,\n  "features": ["format", "compress"]\n}')
const rightInput = ref('{\n  "name": "JSON工具箱",\n  "version": 2,\n  "features": ["format", "compress", "diff"]\n}')
const showDiff = ref(false)

function handleCompare() {
  if (!leftInput.value.trim() || !rightInput.value.trim()) {
    ElMessage.warning('请在两边的编辑器中输入 JSON 内容')
    return
  }

  // 先格式化两边，使 diff 结果更清晰
  const leftResult = formatJson(leftInput.value)
  const rightResult = formatJson(rightInput.value)

  if (!leftResult.success) {
    ElMessage.error(`左侧 JSON 解析错误: ${leftResult.error}`)
    return
  }
  if (!rightResult.success) {
    ElMessage.error(`右侧 JSON 解析错误: ${rightResult.error}`)
    return
  }

  leftInput.value = leftResult.data!
  rightInput.value = rightResult.data!
  showDiff.value = true
  ElMessage.success('对比完成，差异已高亮')
}

function handleLeftFormat() {
  if (!leftInput.value.trim()) return
  const result = formatJson(leftInput.value)
  if (result.success) {
    leftInput.value = result.data!
  } else {
    ElMessage.error(result.error)
  }
}

function handleRightFormat() {
  if (!rightInput.value.trim()) return
  const result = formatJson(rightInput.value)
  if (result.success) {
    rightInput.value = result.data!
  } else {
    ElMessage.error(result.error)
  }
}
</script>

<template>
  <div class="diff-view">
    <div class="view-toolbar">
      <el-button type="primary" @click="handleCompare">
        <el-icon><Refresh /></el-icon>
        对比
      </el-button>
      <el-button @click="handleLeftFormat">格式化左侧</el-button>
      <el-button @click="handleRightFormat">格式化右侧</el-button>
    </div>

    <div v-if="!showDiff" class="before-diff">
      <div class="editor-panels">
        <div class="editor-panel">
          <div class="panel-header">
            <span>原始 JSON</span>
          </div>
          <MonacoEditor
            v-model="leftInput"
            :theme="store.theme"
            :height="400"
          />
        </div>
        <div class="editor-panel">
          <div class="panel-header">
            <span>修改后 JSON</span>
          </div>
          <MonacoEditor
            v-model="rightInput"
            :theme="store.theme"
            :height="400"
          />
        </div>
      </div>
    </div>

    <div v-else class="diff-result">
      <DiffEditor
        :original="leftInput"
        :modified="rightInput"
        :theme="store.theme"
        :height="500"
      />
      <div class="diff-hint">
        <span class="diff-tag removed">删除</span>
        <span class="diff-tag added">新增</span>
        <span>绿色 = 新增内容，红色 = 删除内容</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.diff-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.view-toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.editor-panels {
  display: flex;
  gap: 12px;
}
.editor-panel {
  flex: 1;
  min-width: 0;
}
.panel-header {
  padding: 6px 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.diff-result {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.diff-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.diff-tag {
  padding: 2px 8px;
  border-radius: 3px;
  font-size: 12px;
  color: #fff;
}
.diff-tag.added { background: #67c23a; }
.diff-tag.removed { background: #f56c6c; }

@media (max-width: 768px) {
  .editor-panels {
    flex-direction: column;
  }
}
</style>
