import type { JSX } from 'react'

import { DEFAULT_SETTINGS, type AppSettings } from '../utils/settings'

interface SettingsProps {
  settings: AppSettings
  onChange: (settings: AppSettings) => void
  onClose: () => void
}

export default function Settings({ settings, onChange, onClose }: SettingsProps): JSX.Element {
  function update(key: keyof AppSettings, value: number): void {
    if (!Number.isFinite(value)) return

    onChange({
      ...settings,
      [key]: Math.max(0, Math.min(10, value))
    })
  }

  return (
    <div className="settings-page">
      <header className="settings-header">
        <h1>Settings</h1>

        <button onClick={onClose}>← Back to Player</button>
      </header>

      <section className="settings-section">
        <h2>Playback</h2>

        <div className="settings-row">
          <div>
            <label htmlFor="start-padding">Start padding</label>

            <p>Extra playback before subtitle start.</p>
          </div>

          <div className="settings-value">
            <input
              id="start-padding"
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={settings.startPadding}
              onChange={(event) => update('startPadding', event.target.valueAsNumber)}
            />

            <span>sec</span>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <label htmlFor="end-padding">End padding</label>

            <p>Extra playback after subtitle end.</p>
          </div>

          <div className="settings-value">
            <input
              id="end-padding"
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={settings.endPadding}
              onChange={(event) => update('endPadding', event.target.valueAsNumber)}
            />

            <span>sec</span>
          </div>
        </div>
      </section>

      <footer className="settings-footer">
        <button onClick={() => onChange({ ...DEFAULT_SETTINGS })}>Reset Defaults</button>

        <span>Settings are saved automatically.</span>
      </footer>
    </div>
  )
}
