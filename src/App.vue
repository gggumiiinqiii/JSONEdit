<script setup lang="ts">
import { computed } from 'vue'
import { useJsonStore } from '@/stores/json'
import type { TabName } from '@/types'
import FormatView from '@/views/FormatView.vue'
import JsonToTsView from '@/views/JsonToTsView.vue'
import DiffView from '@/views/DiffView.vue'
import TreeView from '@/views/TreeView.vue'
import ValidateView from '@/views/ValidateView.vue'

const store = useJsonStore()

const tabs = computed(() => [
  { name: 'format' as TabName, label: '格式化压缩', icon: 'MagicStick' },
  { name: 'to-ts' as TabName, label: 'JSON转TS', icon: 'Refresh' },
  { name: 'diff' as TabName, label: 'JSON对比', icon: 'Refresh' },
  { name: 'tree' as TabName, label: '树形预览', icon: 'Expand' },
  { name: 'validate' as TabName, label: 'JSON校验', icon: 'Check' },
])

function handleTabClick(tab: TabName) {
  store.setActiveTab(tab)
}

function handleThemeToggle() {
  store.toggleTheme()
  document.documentElement.classList.toggle('dark', store.isDark)
}
</script>

<template>
  <div class="app-container" :class="{ dark: store.isDark }">
    <!-- 顶栏 -->
    <header class="app-header">
      <div class="app-title">
        <span class="app-logo">{ }</span>
        <h1>JSON 工具箱</h1>
      </div>
      <div class="app-actions">
        <el-tooltip :content="store.isDark ? '切换亮色' : '切换暗黑'" placement="bottom">
          <el-button
            :icon="store.isDark ? 'Sunny' : 'Moon'"
            size="small"
            circle
            @click="handleThemeToggle"
          />
        </el-tooltip>
      </div>
    </header>

    <!-- Tab 导航 -->
    <nav class="app-tabs">
      <div
        v-for="tab in tabs"
        :key="tab.name"
        class="tab-item"
        :class="{ active: store.activeTab === tab.name }"
        @click="handleTabClick(tab.name)"
      >
        <el-icon>
          <component :is="tab.icon" />
        </el-icon>
        <span class="tab-label">{{ tab.label }}</span>
      </div>
    </nav>

    <!-- 内容区 -->
    <main class="app-content">
      <KeepAlive>
        <FormatView v-if="store.activeTab === 'format'" key="format" />
        <JsonToTsView v-else-if="store.activeTab === 'to-ts'" key="to-ts" />
        <DiffView v-else-if="store.activeTab === 'diff'" key="diff" />
        <TreeView v-else-if="store.activeTab === 'tree'" key="tree" />
        <ValidateView v-else-if="store.activeTab === 'validate'" key="validate" />
      </KeepAlive>
    </main>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--bg-color, #f5f7fa);
  transition: background 0.3s;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: var(--app-header-height, 50px);
  padding: 0 20px;
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-light);
  user-select: none;
  flex-shrink: 0;
}

.app-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.app-logo {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 20px;
  font-weight: bold;
  color: var(--el-color-primary);
}

.app-title h1 {
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.app-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Tab 导航 */
.app-tabs {
  display: flex;
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-light);
  padding: 0 16px;
  overflow-x: auto;
  flex-shrink: 0;
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  font-size: 14px;
  color: var(--el-text-color-secondary);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  white-space: nowrap;
  user-select: none;
}

.tab-item:hover {
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.tab-item.active {
  color: var(--el-color-primary);
  border-bottom-color: var(--el-color-primary);
  font-weight: 500;
}

.tab-label {
  font-size: 13px;
}

/* 内容区 */
.app-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .app-header {
    padding: 0 12px;
  }
  .app-title h1 {
    font-size: 16px;
  }
  .app-tabs {
    padding: 0 8px;
  }
  .tab-item {
    padding: 10px 12px;
  }
  .tab-label {
    font-size: 12px;
  }
  .app-content {
    padding: 12px;
  }
}
</style>
