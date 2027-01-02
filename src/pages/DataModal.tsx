import { useRef, useState, type ChangeEvent } from 'react'
import { Bell, Copy, Download, Link2, RefreshCw, RotateCcw, ShieldCheck, Trash2, Unlink, Upload } from 'lucide-react'
import { formatSyncCode } from '../lib/sync'
import { Modal } from '../components/ui'
import { copyExport, lastBackupLabel, noteBackupDone } from '../lib/backup'
import { downloadExport, MAX_IMPORT_BYTES, parseImport } from '../lib/io'
import { loadReminderSettings, saveReminderSettings, type ReminderSettings } from '../lib/reminders'
import { canInstall, installTip, promptInstall } from '../lib/install'
import type { TendState } from '../lib/model'

type DataModalProps = {
  state: TendState
  onImport: (state: TendState) => void
  onResetSample: () => void
  onClearAll: () => void
  onBackupSaved: () => void
  onClose: () => void
  sync: { enabled: boolean; busy: boolean; message: string; code: string | null }
  onStartSync: () => Promise<{ code: string; passphrase: string }>
  onJoinSync: (code: string, passphrase: string) => Promise<string | null>
  onSyncNow: () => void
  onStopSync: () => void
}

type ConfirmAction = 'sample' | 'clear' | null

export function DataModal({
  state,
  onImport,
  onResetSample,
  onClearAll,
  onBackupSaved,
  onClose,
  sync,
  onStartSync,
  onJoinSync,
  onSyncNow,
  onStopSync,
}: DataModalProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState<ConfirmAction>(null)
  const [error, setError] = useState('')
  const [backupNote, setBackupNote] = useState(() => lastBackupLabel(new Date()))
  const [settings, setSettings] = useState<ReminderSettings>(() => loadReminderSettings())
  const [offerInstall, setOfferInstall] = useState(() => canInstall())
  const [newCreds, setNewCreds] = useState<{ code: string; passphrase: string } | null>(null)
  const [joinOpen, setJoinOpen] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [joinPass, setJoinPass] = useState('')
  const [syncError, setSyncError] = useState('')
  const [copied, setCopied] = useState<'' | 'code' | 'creds'>('')

  const copyCreds = async (text: string, which: 'code' | 'creds') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(which)
      window.setTimeout(() => setCopied(''), 1800)
    } catch {
      setSyncError('Could not copy. Write it down by hand.')
    }
  }

  const handleStartClick = async () => {
    setSyncError('')
    try {
      setNewCreds(await onStartSync())
    } catch {
      setSyncError('Could not start sync. Try again in a moment.')
    }
  }

  const handleJoinClick = async () => {
    setSyncError('')
    const message = await onJoinSync(joinCode, joinPass)
    if (message) {
      setSyncError(message)
      return
    }
    setJoinOpen(false)
    setJoinCode('')
    setJoinPass('')
  }

  const updateSettings = (patch: Partial<ReminderSettings>) => {
    setSettings((previous) => {
      const next = { ...previous, ...patch }
      saveReminderSettings(next)
      return next
    })
  }

  const handleExport = () => {
    setError('')
    downloadExport(state)
    noteBackupDone(new Date())
    setBackupNote(lastBackupLabel(new Date()))
    onBackupSaved()
  }

  const handleCopy = async () => {
    setError('')
    if (await copyExport(state, new Date())) {
      setBackupNote(lastBackupLabel(new Date()))
      onBackupSaved()
    } else {
      setError('Could not copy the backup. Use the download button instead.')
    }
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')

    if (file.size > MAX_IMPORT_BYTES) {
      setError('That file is larger than 5 MB. Choose a smaller backup.')
      event.target.value = ''
      return
    }

    try {
      const next = parseImport(await file.text())
      event.target.value = ''
      onImport(next)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That backup could not be read.')
      event.target.value = ''
    }
  }

  return (
    <Modal eyebrow="Privacy & backups" title="Your garden, your data." onClose={onClose}>
      <div className="data-intro">
        <span className="data-shield" aria-hidden="true">
          <ShieldCheck size={20} />
        </span>
        <p>
          Tend keeps everything in this browser. No account. No cloud. No tracking. Export a backup before you clear
          browser data or move to another device.
        </p>
      </div>

      <p className="data-backup-note">{backupNote}</p>

      <div className="data-actions">
        <button type="button" className="data-row" onClick={handleExport}>
          <span className="data-row-icon" aria-hidden="true">
            <Download size={18} />
          </span>
          <span className="data-row-text">
            <strong>Export a backup</strong>
            <small>Save your habits, check-ins and energy notes as one JSON file.</small>
          </span>
        </button>

        <button type="button" className="data-row" onClick={handleCopy}>
          <span className="data-row-icon" aria-hidden="true">
            <Copy size={18} />
          </span>
          <span className="data-row-text">
            <strong>Copy the backup</strong>
            <small>Put the same backup text on your clipboard. Paste it somewhere safe.</small>
          </span>
        </button>

        <button
          type="button"
          className="data-row"
          onClick={() => {
            setError('')
            fileRef.current?.click()
          }}
        >
          <span className="data-row-icon" aria-hidden="true">
            <Upload size={18} />
          </span>
          <span className="data-row-text">
            <strong>Import a backup</strong>
            <small>Restore a Tend file from this or another device.</small>
          </span>
        </button>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          accept="application/json,.json"
          tabIndex={-1}
          onChange={handleFile}
        />
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="data-divider" />
      <p className="section-kicker">Gentle reminders</p>
      <div className="quiet-box">
        <label className="reminder-toggle">
          <input
            type="checkbox"
            checked={settings.quietOn}
            onChange={(event) => updateSettings({ quietOn: event.target.checked })}
          />
          <span>Quiet hours</span>
        </label>
        {settings.quietOn && (
          <div className="quiet-times">
            <label>
              From
              <input
                type="time"
                className="text-input reminder-time"
                value={settings.quietFrom}
                onChange={(event) => updateSettings({ quietFrom: event.target.value })}
              />
            </label>
            <label>
              Until
              <input
                type="time"
                className="text-input reminder-time"
                value={settings.quietTo}
                onChange={(event) => updateSettings({ quietTo: event.target.value })}
              />
            </label>
          </div>
        )}
        <p className="field-hint">
          No nudges during quiet hours. A reminder that falls inside them waits until quiet hours end, and is skipped
          if you already tended the habit.
        </p>
      </div>

      <div className="data-divider" />
      <p className="section-kicker">Tend on your phone</p>
      <p className="data-install-note">{installTip()}</p>
      {offerInstall && (
        <button
          type="button"
          className="data-row"
          onClick={async () => {
            await promptInstall()
            setOfferInstall(false)
          }}
        >
          <span className="data-row-icon" aria-hidden="true">
            <Bell size={18} />
          </span>
          <span className="data-row-text">
            <strong>Install Tend</strong>
            <small>Add Tend to your home screen for a full-screen app with reminders.</small>
          </span>
        </button>
      )}

      <div className="data-divider" />
      <p className="section-kicker">Sync between devices</p>
      {sync.enabled && sync.code ? (
        <div className="sync-box">
          {newCreds && (
            <div className="sync-creds">
              <p className="sync-label">Save these now. Tend cannot show the passphrase again.</p>
              <dl>
                <div>
                  <dt>Sync code</dt>
                  <dd className="sync-code">{formatSyncCode(newCreds.code)}</dd>
                </div>
                <div>
                  <dt>Passphrase</dt>
                  <dd className="sync-code">{newCreds.passphrase}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() =>
                  void copyCreds(
                    `Tend sync code: ${formatSyncCode(newCreds.code)}\nPassphrase: ${newCreds.passphrase}`,
                    'creds',
                  )
                }
              >
                <Copy size={14} aria-hidden="true" />
                {copied === 'creds' ? 'Copied' : 'Copy both'}
              </button>
            </div>
          )}
          <div className="sync-code-row">
            <div>
              <span className="sync-label">Sync code</span>
              <strong className="sync-code">{formatSyncCode(sync.code)}</strong>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => {
                if (sync.code) void copyCreds(formatSyncCode(sync.code), 'code')
              }}
            >
              <Copy size={14} aria-hidden="true" />
              {copied === 'code' ? 'Copied' : 'Copy code'}
            </button>
          </div>
          <p className="sync-status" role="status">
            {sync.message || 'Sync is on.'}
          </p>
          <div className="sync-actions">
            <button type="button" className="btn btn-ghost btn-small" onClick={onSyncNow} disabled={sync.busy}>
              <RefreshCw size={14} aria-hidden="true" />
              {sync.busy ? 'Syncing…' : 'Sync now'}
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={onStopSync}>
              <Unlink size={14} aria-hidden="true" />
              Turn sync off
            </button>
          </div>
          <p className="field-hint">
            On another device: open Tend, go to Your data, choose Join a garden, then enter this sync code and your
            passphrase. Tend cannot show the passphrase again.
          </p>
        </div>
      ) : (
        <div className="sync-box">
          <p className="data-install-note">
            Share one garden between your phone and computer. Tend scrambles the garden on this device before it
            leaves. The sync service only stores scrambled data and cannot read it.
          </p>
          {newCreds ? (
            <div className="sync-creds">
              <p className="sync-label">Save these now. Tend cannot show the passphrase again.</p>
              <dl>
                <div>
                  <dt>Sync code</dt>
                  <dd className="sync-code">{formatSyncCode(newCreds.code)}</dd>
                </div>
                <div>
                  <dt>Passphrase</dt>
                  <dd className="sync-code">{newCreds.passphrase}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() =>
                  void copyCreds(
                    `Tend sync code: ${formatSyncCode(newCreds.code)}\nPassphrase: ${newCreds.passphrase}`,
                    'creds',
                  )
                }
              >
                <Copy size={14} aria-hidden="true" />
                {copied === 'creds' ? 'Copied' : 'Copy both'}
              </button>
            </div>
          ) : (
            <button type="button" className="data-row" onClick={() => void handleStartClick()} disabled={sync.busy}>
              <span className="data-row-icon" aria-hidden="true">
                <Link2 size={18} />
              </span>
              <span className="data-row-text">
                <strong>Start sync on this device</strong>
                <small>Make a sync code and passphrase, then use them on your other device.</small>
              </span>
            </button>
          )}

          {joinOpen ? (
            <div className="sync-join">
              <label>
                <span>Sync code</span>
                <input
                  className="text-input"
                  value={joinCode}
                  onChange={(event) => setJoinCode(event.target.value)}
                  placeholder="ABCD-EFGH-JKLM-NPQR"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              </label>
              <label>
                <span>Passphrase</span>
                <input
                  className="text-input"
                  value={joinPass}
                  onChange={(event) => setJoinPass(event.target.value)}
                  placeholder="maple-river-cedar-42"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <p className="field-hint">
                Joining replaces the garden on this device with the shared one. Tend saves the old garden as a file
                first.
              </p>
              {syncError && (
                <p className="form-error" role="alert">
                  {syncError}
                </p>
              )}
              <div className="sync-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-small"
                  onClick={() => void handleJoinClick()}
                  disabled={sync.busy}
                >
                  {sync.busy ? 'Joining…' : 'Join this garden'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => {
                    setJoinOpen(false)
                    setSyncError('')
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="data-row" onClick={() => setJoinOpen(true)}>
              <span className="data-row-icon" aria-hidden="true">
                <Link2 size={18} />
              </span>
              <span className="data-row-text">
                <strong>Join a garden</strong>
                <small>Enter the sync code and passphrase from your other device.</small>
              </span>
            </button>
          )}
          {syncError && !joinOpen && (
            <p className="form-error" role="alert">
              {syncError}
            </p>
          )}
        </div>
      )}

      <div className="data-divider" />
      <p className="section-kicker">Start over</p>

      {confirm === 'sample' ? (
        <div className="confirm-box">
          <p>
            <strong>Replace this garden with the sample?</strong>
            <span>Your current habits and history will be overwritten.</span>
          </p>
          <div className="confirm-actions">
            <button type="button" className="btn btn-primary btn-small" onClick={onResetSample}>
              Load sample
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirm(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="data-row"
          onClick={() => {
            setError('')
            setConfirm('sample')
          }}
        >
          <span className="data-row-icon quiet" aria-hidden="true">
            <RotateCcw size={18} />
          </span>
          <span className="data-row-text">
            <strong>Load the sample garden</strong>
            <small>Three example habits with a month of history.</small>
          </span>
        </button>
      )}

      {confirm === 'clear' ? (
        <div className="confirm-box is-danger">
          <p>
            <strong>Clear every habit and check-in?</strong>
            <span>This cannot be undone. Export a backup first if you may want it later.</span>
          </p>
          <div className="confirm-actions">
            <button type="button" className="btn btn-danger btn-small" onClick={onClearAll}>
              Yes, clear everything
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirm(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="data-row is-danger"
          onClick={() => {
            setError('')
            setConfirm('clear')
          }}
        >
          <span className="data-row-icon danger" aria-hidden="true">
            <Trash2 size={18} />
          </span>
          <span className="data-row-text">
            <strong>Clear everything</strong>
            <small>Start with an empty garden.</small>
          </span>
        </button>
      )}
    </Modal>
  )
}
