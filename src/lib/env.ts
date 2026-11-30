const raw =
  import.meta.env.VITE_API_BASE_URL ??
  import.meta.env.REACT_APP_API_BASE_URL ??
  "http://127.0.0.1:8000"

/** The API origin, without a trailing slash. */
export const API_BASE_URL = raw.replace(/\/+$/, "")
