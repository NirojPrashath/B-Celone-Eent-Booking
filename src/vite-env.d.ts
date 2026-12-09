/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SHEET_API?: string;
  readonly VITE_SHEET_KEY?: string;
  readonly VITE_PAYHERE_MERCHANT_ID?: string;
  readonly VITE_STRIPE_PK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
