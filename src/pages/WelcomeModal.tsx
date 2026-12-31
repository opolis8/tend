import { Leaf, Share, Smartphone, Sprout } from 'lucide-react'
import { Modal } from '../components/ui'
import { canInstall, installPlatform, isStandalone, promptInstall } from '../lib/install'

type WelcomeModalProps = {
  onClose: () => void
}

/** First-run welcome with short install steps for the current device. */
export function WelcomeModal({ onClose }: WelcomeModalProps) {
  const platform = installPlatform()
  const installed = isStandalone()
  const offerInstall = canInstall()

  return (
    <Modal eyebrow="Welcome" title="A kinder way to keep a habit." onClose={onClose}>
      <div className="welcome-body">
        <p className="welcome-lede">
          Tend is a small, private garden for the habits you want to keep. No account, no scores to chase. Just small
          steps, tended daily.
        </p>

        <ul className="welcome-list">
          <li>
            <span className="welcome-icon" aria-hidden="true">
              <Sprout size={17} />
            </span>
            <span>
              <strong>Plant a small habit.</strong> Make it small enough to do on a tired day.
            </span>
          </li>
          <li>
            <span className="welcome-icon" aria-hidden="true">
              <Leaf size={17} />
            </span>
            <span>
              <strong>Log a full step or a tiny step.</strong> Both count, and a tiny step keeps your plant growing.
            </span>
          </li>
          <li>
            <span className="welcome-icon" aria-hidden="true">
              <Share size={17} />
            </span>
            <span>
              <strong>Your data stays in this browser.</strong> Use &ldquo;Your data&rdquo; to save a backup now and
              then.
            </span>
          </li>
        </ul>

        <div className="welcome-install">
          <span className="welcome-install-icon" aria-hidden="true">
            <Smartphone size={18} />
          </span>
          <div>
            <strong>{installed ? 'Tend is installed on this device.' : 'Keep Tend close and get reminders'}</strong>
            {installed ? (
              <p>Open Tend from your home screen or app list whenever you like.</p>
            ) : (
              <>
                <p>
                  {platform === 'ios'
                    ? 'Tap Share, then Add to Home Screen. Reminders on iPhone need iOS 16.4 or later.'
                    : platform === 'android'
                      ? 'Tap the browser menu (three dots), then Add to Home screen or Install app. Then allow notifications.'
                      : 'Use the install icon in the address bar, or the browser menu, to install Tend as an app.'}
                </p>
                {offerInstall && (
                  <button type="button" className="btn btn-primary btn-small" onClick={() => void promptInstall()}>
                    Install Tend
                  </button>
                )}
              </>
            )}
            <p className="welcome-install-note">
              Reminders that work when Tend is closed can be added to your phone calendar from each habit.
            </p>
          </div>
        </div>

        <div className="welcome-foot">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Start tending
          </button>
        </div>
      </div>
    </Modal>
  )
}
