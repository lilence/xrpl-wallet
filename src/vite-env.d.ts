/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Aggregated XRPL data API base URL (defaults to XRPLMeta). */
  readonly VITE_XRPLDATA_API?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
