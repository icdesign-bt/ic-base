import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, Text } from 'ic-kit';
import { downloadDemoArchive } from '@/lib/demoArchive';
import { countLabel } from '@/lib/format';

type Phase = 'pack' | 'send' | 'done';

type Props = {
  open: boolean;
  /** Имя скачиваемого файла, напр. `поиск-7.zip` */
  fileName: string;
  fileCount: number;
  onDone: () => void;
};

const PACK_MS = 1600;
const SEND_MS = 700;

function phaseLabel(phase: Phase, fileCount: number): string {
  if (phase === 'pack') {
    return `Собираем ${countLabel(fileCount, 'файл', 'файла', 'файлов')} в архив…`;
  }
  if (phase === 'send') return 'Отправляем архив в загрузки…';
  return 'Готово';
}

/** Модалка: анимация сборки архива → скачивание демо-zip (~1 МБ). */
export function ArchivePrepareDialog({ open, fileName, fileCount, onDone }: Props) {
  const [phase, setPhase] = useState<Phase>('pack');
  const [progress, setProgress] = useState(0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const title = useMemo(() => {
    if (phase === 'pack') return 'Подготовка архива';
    if (phase === 'send') return 'Скачивание';
    return 'Архив готов';
  }, [phase]);

  useEffect(() => {
    if (!open) {
      setPhase('pack');
      setProgress(0);
      return;
    }

    let cancelled = false;
    let raf = 0;
    let sendTimer = 0;
    let doneTimer = 0;
    const packStart = performance.now();

    const tickPack = (now: number) => {
      if (cancelled) return;
      const t = Math.min(1, (now - packStart) / PACK_MS);
      // ease-out cubic
      const eased = 1 - (1 - t) ** 3;
      setProgress(Math.round(eased * 82));
      if (t < 1) {
        raf = requestAnimationFrame(tickPack);
        return;
      }
      setPhase('send');
      setProgress(90);
      sendTimer = window.setTimeout(() => {
        if (cancelled) return;
        setProgress(100);
        setPhase('done');
        downloadDemoArchive(fileName);
        doneTimer = window.setTimeout(() => {
          if (!cancelled) onDoneRef.current();
        }, 420);
      }, SEND_MS);
    };

    raf = requestAnimationFrame(tickPack);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(sendTimer);
      window.clearTimeout(doneTimer);
    };
  }, [open, fileName]);

  if (!open) return null;

  return (
    <div className="kb-archive-prep" role="dialog" aria-modal="true" aria-label={title}>
      <div className="kb-archive-prep__backdrop" aria-hidden />
      <div className="kb-archive-prep__panel">
        <div
          className={`kb-archive-prep__icon-wrap${phase === 'pack' ? ' is-spinning' : ''}${phase === 'done' ? ' is-done' : ''}`}
          aria-hidden
        >
          <Icon
            path={
              phase === 'done'
                ? 'System Devices/CheckCircle'
                : 'Office & Editing/FileArchive'
            }
            size={36}
            weight={phase === 'done' ? 'fill' : 'regular'}
          />
        </div>
        <Text as="h2" variant="subtitle-md-bold" className="kb-archive-prep__title">
          {title}
        </Text>
        <Text as="p" variant="body-md" color="secondary" className="kb-archive-prep__status">
          {phaseLabel(phase, Math.max(1, fileCount))}
        </Text>
        <div
          className="kb-archive-prep__bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label="Прогресс подготовки архива"
        >
          <span className="kb-archive-prep__bar-fill" style={{ width: `${progress}%` }} />
        </div>
        <Text as="p" variant="body-sm" color="secondary" className="kb-archive-prep__meta">
          {fileName} · {progress}%
        </Text>
      </div>
    </div>
  );
}
