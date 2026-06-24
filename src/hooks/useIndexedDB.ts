import { ref } from 'vue'
import type { HistoryRecord, TabName } from '@/types'

const DB_NAME = 'JsonToolbox'
const DB_VERSION = 1
const STORE_NAME = 'history'

function openDB(): Promise<IDBObjectStore> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        })
        store.createIndex('tab', 'tab', { unique: false })
        store.createIndex('createdAt', 'createdAt', { unique: false })
      }
    }
    req.onsuccess = () => {
      const tx = req.result.transaction(STORE_NAME, 'readwrite')
      resolve(tx.objectStore(STORE_NAME))
    }
    req.onerror = () => reject(new Error('数据库打开失败'))
  })
}

/**
 * IndexedDB 操作 hook
 */
export function useIndexedDB() {
  const records = ref<HistoryRecord[]>([])
  const loading = ref(false)

  /** 查询全部历史记录 */
  async function loadAll(): Promise<HistoryRecord[]> {
    loading.value = true
    try {
      const store = await openDB()
      return new Promise((resolve, reject) => {
        const req = store.getAll()
        req.onsuccess = () => {
          const list = (req.result as HistoryRecord[]).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
          records.value = list
          resolve(list)
        }
        req.onerror = () => reject(new Error('查询失败'))
      })
    } catch (e) {
      console.error('loadAll error:', e)
      return []
    } finally {
      loading.value = false
    }
  }

  /** 添加一条记录 */
  async function addRecord(content: string, tab: TabName, type: 'input' | 'output'): Promise<void> {
    try {
      const store = await openDB()
      store.add({ content, tab, type, createdAt: new Date().toISOString() })
    } catch (e) {
      console.error('addRecord error:', e)
    }
  }

  /** 删除单条记录 */
  async function removeRecord(id: number): Promise<void> {
    try {
      const store = await openDB()
      store.delete(id)
      records.value = records.value.filter(r => r.id !== id)
    } catch (e) {
      console.error('removeRecord error:', e)
    }
  }

  /** 清空全部记录 */
  async function clearAll(): Promise<void> {
    try {
      const store = await openDB()
      store.clear()
      records.value = []
    } catch (e) {
      console.error('clearAll error:', e)
    }
  }

  return { records, loading, loadAll, addRecord, removeRecord, clearAll }
}
