import { Link, Navigate, useParams } from 'react-router-dom'
import { getArticle, listArticles } from '../data/api'
import { Icon } from '../ui/Icon'
import { IClock, IInfo, IRight, IShare } from '../ui/icons'
import { TopBar } from '../ui/TopBar'
import { useToast } from '../ui/Toast'

export function Articles() {
  return (
    <>
      <TopBar title="Статьи" backTo="/more" />
      <main className="page col g16" style={{ maxWidth: 720 }}>
        <div className="col g8">
          <h2 className="t1">Как не ошибиться с выбором</h2>
          <p className="b mu">Коротко и по делу — о баллах, экзаменах и том, как выбирать.</p>
        </div>
        {listArticles().map((a) => (
          <Link key={a.slug} to={`/articles/${a.slug}`} className="card rw g12" style={{ textDecoration: 'none' }}>
            <span className="col g8 f1">
              <span className="t3">{a.title}</span>
              <span className="sm mu">{a.summary}</span>
              <span className="xs mu rw g4"><Icon as={IClock} size={16} />{a.minutes} мин чтения</span>
            </span>
            <Icon as={IRight} className="mu" />
          </Link>
        ))}
      </main>
    </>
  )
}

function Block({ line }: { line: string }) {
  if (line.startsWith('## ')) return <h3 className="t3" style={{ marginTop: 8 }}>{line.slice(3)}</h3>
  if (line.startsWith('> ')) {
    return (
      <div className="card2 rw g12" style={{ alignItems: 'flex-start' }}>
        <Icon as={IInfo} className="acc" />
        <p className="b">{line.slice(2)}</p>
      </div>
    )
  }
  return <p className="b">{line}</p>
}

export function ArticlePage() {
  const { slug } = useParams()
  const toast = useToast()
  const article = slug ? getArticle(slug) : undefined
  if (!article) return <Navigate to="/articles" replace />
  const list = article.body.filter((l) => l.startsWith('- '))
  const body = article.body.filter((l) => !l.startsWith('- '))
  // Keep bullet lists next to the paragraph that introduces them.
  const blocks: { type: 'p' | 'ul'; lines: string[] }[] = []
  for (const line of article.body) {
    if (line.startsWith('- ')) {
      const last = blocks[blocks.length - 1]
      if (last?.type === 'ul') last.lines.push(line.slice(2))
      else blocks.push({ type: 'ul', lines: [line.slice(2)] })
    } else blocks.push({ type: 'p', lines: [line] })
  }
  void list
  void body
  return (
    <>
      <TopBar
        title="Статья"
        backTo="/articles"
        heading={false}
        actions={
          <button
            type="button"
            className="ib"
            aria-label="Поделиться"
            onClick={async () => {
              try {
                if (navigator.share) await navigator.share({ title: article.title, url: location.href })
                else {
                  await navigator.clipboard.writeText(location.href)
                  toast('Ссылка скопирована')
                }
              } catch {
                // sharing cancelled
              }
            }}
          >
            <Icon as={IShare} size={24} />
          </button>
        }
      />
      <main className="page col g16" style={{ maxWidth: 720 }}>
        <p className="xs mu rw g4"><Icon as={IClock} size={16} />{article.minutes} мин чтения</p>
        <h1 className="t1">{article.title}</h1>
        {blocks.map((b, i) =>
          b.type === 'ul' ? (
            <ul key={i} className="col g8" style={{ margin: 0, paddingLeft: 20 }}>
              {b.lines.map((l) => <li key={l} className="b">{l}</li>)}
            </ul>
          ) : (
            <Block key={i} line={b.lines[0]} />
          ),
        )}
      </main>
    </>
  )
}
