export interface AppSettings {
  startPadding: number
  endPadding: number
}

export const DEFAULT_SETTINGS: AppSettings = {
  startPadding: 0,
  endPadding: 0.7
}

const STORAGE_KEY = 'echoforge-settings'

function validatePadding(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }

  return Math.max(0, Math.min(10, value))
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)

    if (!raw) return { ...DEFAULT_SETTINGS }

    const saved = JSON.parse(raw)

    return {
      startPadding: validatePadding(saved.startPadding, DEFAULT_SETTINGS.startPadding),
      endPadding: validatePadding(saved.endPadding, DEFAULT_SETTINGS.endPadding)
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}
