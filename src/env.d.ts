/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

/** Vite ?worker imports */
declare module '*?worker' {
  const workerConstructor: new () => Worker
  export default workerConstructor
}
