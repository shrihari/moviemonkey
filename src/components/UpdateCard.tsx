import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownCircle } from 'lucide-react';
import { useUpdates } from '../lib/updates';
import { Button } from './ui';

/** Bottom-left card when a new version is ready to install (see lib/updates.ts). */
export function UpdateCard() {
  const status = useUpdates((s) => s.status);
  const install = useUpdates((s) => s.install);
  const dismiss = useUpdates((s) => s.dismiss);

  const show =
    (status.kind === 'available' && !status.dismissed) ||
    status.kind === 'downloading' ||
    status.kind === 'restarting' ||
    (status.kind === 'error' && status.during === 'install');

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12, transition: { duration: 0.15 } }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-4 left-4 z-[94] w-[244px] rounded-2xl bg-elev p-3.5 shadow-pop shadow-[0_0_0_0.5px_var(--line-strong)]"
        >
          <div className="flex items-start gap-2.5">
            <ArrowDownCircle className="size-[18px] mt-px shrink-0 text-accent-strong" />
            <div className="min-w-0 text-[12.5px] leading-snug">
              {status.kind === 'available' && (
                <>
                  <div className="font-semibold text-ink">Movie Monkey {status.version} is here</div>
                  <div className="mt-0.5 text-ink-2">Restart to update. It takes a few seconds.</div>
                </>
              )}
              {status.kind === 'downloading' && (
                <>
                  <div className="font-semibold text-ink">Updating to {status.version}…</div>
                  <div className="mt-2 h-1 rounded-full bg-line overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent-strong transition-[width] duration-200"
                      style={{ width: status.total ? `${Math.min(100, (status.done / status.total) * 100)}%` : '35%' }}
                    />
                  </div>
                </>
              )}
              {status.kind === 'restarting' && <div className="font-semibold text-ink">Restarting…</div>}
              {status.kind === 'error' && (
                <>
                  <div className="font-semibold text-ink">The update didn't install</div>
                  <div className="mt-0.5 text-ink-2 break-words">{status.message}</div>
                </>
              )}
            </div>
          </div>
          {(status.kind === 'available' || status.kind === 'error') && (
            <div className="mt-3 flex justify-end gap-2">
              {status.kind === 'available' && (
                <Button size="sm" variant="ghost" onClick={dismiss}>
                  Later
                </Button>
              )}
              <Button size="sm" variant="primary" onClick={() => void install()}>
                {status.kind === 'error' ? 'Try again' : 'Restart to update'}
              </Button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
