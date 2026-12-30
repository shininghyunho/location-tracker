import { useEffect, useState } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import { useBackButton } from '../../lib/useBackButton';
import { ReportContents } from '../report/ReportContents';
import { buildReport, submitReport } from '../report/report';
import type { Report } from '../report/report';
import { markSent, wasSent } from './sentErrors';
import { t } from '../../i18n';

type Status = 'ready' | 'sending' | 'sent' | 'already-sent' | 'network' | 'busy' | 'server';

const BUTTON = 'min-h-[52px] w-full rounded-full px-4 py-2.5 font-semibold';
const MAIN_BUTTON = `${BUTTON} bg-blue-600 text-white disabled:opacity-40`;
const SUB_BUTTON = `${BUTTON} glass-button glass-press text-slate-700 dark:text-slate-200`;

export function ErrorScreen({ message, onRestart }: { message: string; onRestart: () => void }) {
  // 보여 준 내용을 그대로 보내도록, 화면을 열 때 한 번만 만든다
  const [report, setReport] = useState<Report | null>(null);
  const [status, setStatus] = useState<Status>('ready');
  const [showContents, setShowContents] = useState(false);

  useEffect(() => {
    void buildReport('screen', '').then((built) => {
      setReport(built);
      if (wasSent(built.appVersion, message)) setStatus('already-sent');
    });
  }, [message]);

  useBackButton(() => {
    setShowContents(false);
    return showContents;
  });

  const onSend = async () => {
    if (!report) return;
    setStatus('sending');
    const result = await submitReport(report, []);
    if (result === 'ok' || result === 'images-failed') {
      markSent(report.appVersion, message);
      setStatus('sent');
    } else {
      setStatus(result);
    }
  };

  const failed = status === 'network' || status === 'busy' || status === 'server';
  const done = status === 'sent' || status === 'already-sent';

  return (
    <div className="glass-page h-full overflow-y-auto text-slate-900 dark:text-slate-100">
      <div className="mx-auto flex min-h-full max-w-[30rem] flex-col break-keep px-5 pb-8 pt-12 text-center short:pb-4 short:pt-6">
        <div role={done ? 'status' : undefined} className="my-auto pb-6">
          {status === 'sent' ? (
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-blue-700/10 text-3xl font-bold text-blue-700 dark:bg-blue-300/15 dark:text-blue-300">
              <span aria-hidden="true">✓</span>
            </div>
          ) : (
            <img src="/favicon.svg" alt="" className="mx-auto size-[72px]" />
          )}
          <h1 className="mt-5 text-2xl font-bold">{status === 'sent' ? t.crash.sent : t.crash.title}</h1>
          <p className="mt-3 text-balance text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
            {status === 'sent' ? t.report.thanks : status === 'already-sent' ? t.crash.alreadySent : t.crash.desc}
          </p>
        </div>

        {done ? (
          <button type="button" onClick={onRestart} className={MAIN_BUTTON}>
            {t.crash.restart}
          </button>
        ) : (
          <div className="space-y-2.5">
            {failed && (
              <div
                role="alert"
                className="rounded-[18px] bg-red-100 px-4 py-3 text-sm leading-relaxed text-red-700 dark:bg-red-950 dark:text-red-300"
              >
                <p className="font-semibold">{t.crash.failTitle}</p>
                <p>{t.crash.fail[status]}</p>
              </div>
            )}
            <p className="text-balance pb-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t.crash.publicNote}</p>
            <button
              type="button"
              onClick={() => void onSend()}
              disabled={!report || status === 'sending'}
              className={MAIN_BUTTON}
            >
              {status === 'sending' ? t.crash.sending : failed ? t.crash.resend : t.crash.send}
            </button>
            <button type="button" onClick={onRestart} className={SUB_BUTTON}>
              {t.crash.restart}
            </button>
            <button
              type="button"
              onClick={() => setShowContents(true)}
              disabled={!report}
              className="min-h-11 w-full text-sm font-semibold text-slate-600 dark:text-slate-300"
            >
              {t.crash.viewContents}
            </button>
          </div>
        )}
      </div>

      {showContents && report && (
        <BottomSheet title={t.crash.contents} onClose={() => setShowContents(false)} closeButton>
          <ReportContents report={report} />
        </BottomSheet>
      )}
    </div>
  );
}
