/** Tab 标识 */
export type TabName = 'format' | 'to-ts' | 'diff' | 'tree' | 'validate'

/** Tab 配置 */
export interface TabItem {
  name: TabName
  label: string
  icon: string
}

/** 历史记录条目 */
export interface HistoryRecord {
  id: number
  content: string
  type: 'input' | 'output'
  tab: TabName
  createdAt: string
}

/** 格式化选项 */
export interface FormatOptions {
  indentSize: number
  useTabs: boolean
}

/** JSON 解析结果 */
export interface ParseResult<T = unknown> {
  success: boolean
  data?: T
  error?: string
  errorPosition?: { line: number; column: number }
}

/** 树节点 */
export interface TreeNode {
  key: string
  value: unknown
  type: 'string' | 'number' | 'boolean' | 'null' | 'object' | 'array'
  path: string
  children: TreeNode[]
  size?: number
  isExpanded?: boolean
}

/** TS 类型定义 */
export interface TsField {
  name: string
  type: string
  required: boolean
  children?: TsField[]
  description?: string
}

/** 对比结果行 */
export interface DiffLine {
  type: 'added' | 'removed' | 'unchanged' | 'modified'
  content: string
  lineNumber: number
}

/** 全局应用状态 */
export interface AppState {
  theme: 'light' | 'dark'
  activeTab: TabName
  currentInput: string
}
