import { ChevronDown, TriangleAlert } from 'lucide-react'

export const readingNotice = {
  title: '占前警示',
  caution: '占以自省，切勿盲从。',
  principle: '各人因果，各自承当。',
  scope: '此处仅供自占。抽牌、起卦、排盘与解读均由程序完成，无人代占。',
  context: '依传统因果观，起念在己，取舍在己。所作之业、所受之果，不因问卜而转由他人承担。',
  advice: '切勿为求一个满意的答案而反复占问。遇事请以事实为据，慎思而行。',
} as const

function NoticeBody() {
  return (
    <div className="notice-body">
      <p>{readingNotice.scope}</p>
      <p>{readingNotice.context}</p>
      <p>{readingNotice.advice}</p>
    </div>
  )
}

export function ReadingNotice({ full = false }: { full?: boolean }) {
  const title = (
    <span className="notice-title">
      <TriangleAlert size={17} aria-hidden="true" />
      {readingNotice.title}
    </span>
  )
  const message = (
    <span className="notice-message">
      {readingNotice.caution}
      <span>{readingNotice.principle}</span>
    </span>
  )
  if (full)
    return (
      <section className="reading-notice notice-full" aria-label={readingNotice.title}>
        <h2>{title}</h2>
        <p>{message}</p>
        <NoticeBody />
      </section>
    )

  return (
    <details className="reading-notice">
      <summary>
        {title}
        {message}
        <span className="notice-toggle">
          <span className="notice-more">详情</span>
          <span className="notice-less">收起</span>
          <ChevronDown size={16} aria-hidden="true" />
        </span>
      </summary>
      <NoticeBody />
    </details>
  )
}
