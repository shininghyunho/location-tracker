import type { ReactNode } from 'react';
import { imageSrc } from './image';
import type { ReportImage } from './image';
import type { Report } from './report';
import { t } from '../../i18n';

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-16 shrink-0 text-slate-600 dark:text-slate-300">{name}</dt>
      <dd className="min-w-0 whitespace-pre-wrap break-words text-slate-900 dark:text-slate-100">{children}</dd>
    </div>
  );
}

// 보내기 전에 보여 주는 내용. 실제로 보내는 값과 빠짐없이 같아야 한다(ADR-016)
export function ReportContents({ report, images = [] }: { report: Report; images?: ReportImage[] }) {
  return (
    <>
      <dl className="glass-button mt-2.5 max-h-[40vh] space-y-1 overflow-y-auto overscroll-contain rounded-[18px] p-3.5 text-sm leading-relaxed">
        <Row name={t.report.rowProblem}>{t.report.categories[report.category].label}</Row>
        <Row name={t.report.rowMessage}>{report.message || t.report.noMessage}</Row>
        {images.length > 0 && (
          <Row name={t.report.rowImages}>
            <span className="flex gap-2 py-1">
              {images.map((image, i) => (
                <img
                  key={image.id}
                  src={imageSrc(image)}
                  alt={t.report.imageAlt(i + 1)}
                  className="h-14 w-14 rounded-xl object-cover ring-1 ring-slate-900/15 dark:ring-white/20"
                />
              ))}
            </span>
          </Row>
        )}
        <Row name={t.report.rowVersion}>{report.appVersion}</Row>
        <Row name={t.report.rowDevice}>{report.device}</Row>
        <Row name={t.report.rowErrors}>{report.errors.join('\n') || t.report.noErrors}</Row>
      </dl>
      <p className="mt-3 break-keep text-sm leading-relaxed text-emerald-700 dark:text-emerald-300">
        {t.report.notIncluded}
      </p>
    </>
  );
}
