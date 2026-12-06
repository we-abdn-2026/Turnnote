import { useI18n } from '../i18n';
// 纪要阅读视图：像剪辑决定表一样，每条决策和行动项都带可定位的入点时间码。
import { Fragment, type ReactElement } from 'react';
import type { MeetingNote, TranscriptSegment } from '@shared/contracts';
import { Icon } from '../ui/icons';
import { formatTimecode } from '@shared/timecode';
import { segmentIndexAt } from '../ui/timecode';

function displayNoteValue(value: string): string {
  const normalized = value.trim();
  return normalized === '' || normalized.toLowerCase() === 'unspecified' ? '未指定' : normalized;
}

function isUnspecified(value: string): boolean {
  return displayNoteValue(value) === '未指定';
}

function SourceCue({
  timestampMs,
  segments,
  onCue,
}: {
  timestampMs: number | undefined;
  segments: TranscriptSegment[];
  onCue(timestampMs: number): void;
}): ReactElement {
  const { t } = useI18n();
  if (timestampMs === undefined) {
    return (
      <span className="note-nosource" title={t('没有可核对的来源时间，请对照转写人工确认')}>
        {t('无来源')}
      </span>
    );
  }
  const found = segmentIndexAt(segments, timestampMs) !== -1;
  const code = formatTimecode(timestampMs);
  return (
    <button
      type="button"
      className="cue"
      aria-label={t('定位到转写 {p0}', { p0: code })}
      data-tip={found ? t('定位到转写中的来源') : t('转写中没有这个时间点')}
      disabled={!found}
      onClick={() => onCue(timestampMs)}
    >
      <Icon name="cue" size={12} />
      <time className="note-time">{code}</time>
    </button>
  );
}

export function NoteView({
  note,
  segments,
  onCue,
  linkedMs,
}: {
  note: MeetingNote;
  segments: TranscriptSegment[];
  onCue(timestampMs: number): void;
  /** 转写里正被悬停的行入点；引用它的条目显示为关联状态 */
  linkedMs: number | null;
}): ReactElement {
  const { t } = useI18n();
  const linked = (timestampMs: number | undefined): string | undefined =>
    linkedMs !== null && timestampMs === linkedMs ? 'true' : undefined;
  return (
    <article className="note-content">
      <section className="note-summary" aria-labelledby="note-summary-heading">
        <h4 id="note-summary-heading">
          <span className="note-badge" aria-hidden="true">
            <Icon name="sparkles" size={14} />
          </span>
          {t('摘要')}
        </h4>
        <p>
          {(note.summary.trim() || t('未填写')).split('\n').map((paragraph, index) => (
            <Fragment key={index}>
              {index > 0 && '\n'}
              <span className="para">{paragraph}</span>
            </Fragment>
          ))}
        </p>
      </section>

      <section className="note-section" aria-labelledby="note-topics-heading">
        <h4 id="note-topics-heading">
          <span className="note-badge" aria-hidden="true">
            <Icon name="tag" size={14} />
          </span>
          {t('关键主题')}
        </h4>
        {note.keyTopics.length > 0 ? (
          <ul className="note-topics" aria-label={t('关键主题')}>
            {note.keyTopics.map((topic, index) => (
              <li key={`${index}-${topic}`}>{topic.trim() || t('未指定')}</li>
            ))}
          </ul>
        ) : (
          <p className="note-empty">{t('未指定')}</p>
        )}
      </section>

      <section className="note-section" aria-labelledby="note-decisions-heading">
        <h4 id="note-decisions-heading">
          <span className="note-badge" aria-hidden="true">
            <Icon name="check" size={14} />
          </span>
          {t('决策')}
        </h4>
        {note.decisions.length > 0 ? (
          <ol className="note-list edl" aria-label={t('决策')}>
            {note.decisions.map((decision, index) => (
              <li
                className="edl-row"
                data-linked={linked(decision.timestampMs)}
                key={`${index}-${decision.timestampMs ?? 'no-time'}`}
              >
                <span className="note-item-text">{decision.text.trim() || t('未指定')}</span>
                <SourceCue timestampMs={decision.timestampMs} segments={segments} onCue={onCue} />
              </li>
            ))}
          </ol>
        ) : (
          <p className="note-empty">{t('未指定')}</p>
        )}
      </section>

      <section className="note-section" aria-labelledby="note-questions-heading">
        <h4 id="note-questions-heading">
          <span className="note-badge" aria-hidden="true">
            <Icon name="help" size={14} />
          </span>
          {t('未决问题')}
        </h4>
        {note.openQuestions.length > 0 ? (
          <ol className="note-list edl" aria-label={t('未决问题')}>
            {note.openQuestions.map((question, index) => (
              <li className="edl-row" key={`${index}-${question}`}>
                <span className="note-item-text">{question.trim() || t('未指定')}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="note-empty">{t('未指定')}</p>
        )}
      </section>

      <section className="note-section" aria-labelledby="note-actions-heading">
        <h4 id="note-actions-heading">
          <span className="note-badge" aria-hidden="true">
            <Icon name="list" size={14} />
          </span>
          {t('行动项')}
        </h4>
        {note.actionItems.length > 0 ? (
          <ol className="note-list note-action-list edl" aria-label={t('行动项')}>
            {note.actionItems.map((item, index) => (
              <li
                className="note-action edl-row"
                data-linked={linked(item.timestampMs)}
                key={`${index}-${item.timestampMs ?? 'no-time'}`}
              >
                <div className="note-action-main">
                  <span className="note-item-text">{item.task.trim() || t('未指定')}</span>
                  <SourceCue timestampMs={item.timestampMs} segments={segments} onCue={onCue} />
                </div>
                <dl className="note-action-meta">
                  <div>
                    <dt>{t('负责人')}</dt>
                    <dd data-unspecified={isUnspecified(item.owner) ? 'true' : undefined}>
                      {isUnspecified(item.owner) ? t('未指定') : item.owner.trim()}
                    </dd>
                  </div>
                  <div>
                    <dt>{t('截止时间')}</dt>
                    <dd data-unspecified={isUnspecified(item.dueDate) ? 'true' : undefined}>
                      {isUnspecified(item.dueDate) ? t('未指定') : item.dueDate.trim()}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>
        ) : (
          <p className="note-empty">{t('未指定')}</p>
        )}
      </section>
    </article>
  );
}
