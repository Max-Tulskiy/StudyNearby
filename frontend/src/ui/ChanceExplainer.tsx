import { ChanceBadge, Disclaimer } from './ChanceBadge'
import { Icon } from './Icon'
import { IX } from './icons'
import { Modal } from './Modal'
import type { Chance } from '../lib/chance'

const rows: { chance: Chance; text: string }[] = [
  { chance: { kind: 'high', percent: 80, forecast: 0, sigma: 5 }, text: 'Твой балл выше проходного почти во все прошлые годы' },
  { chance: { kind: 'medium', percent: 50, forecast: 0, sigma: 5 }, text: 'Около проходного: в одни годы хватало бы, в другие нет' },
  { chance: { kind: 'low', percent: 20, forecast: 0, sigma: 5 }, text: 'Ниже проходного в большинство лет. Можно подтянуть баллы' },
  { chance: { kind: 'below-minimum', subject: 'phys' }, text: 'Балл по предмету ниже минимального для этой программы' },
  { chance: { kind: 'no-data' }, text: 'Программа новая или вуз не публиковал баллы' },
  { chance: { kind: 'few-data', lastPassing: 0, lastYear: 0, above: true }, text: 'Есть только один год — сравниваем с ним, без процента' },
]

export function ChanceExplainer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} variant="sheet" label="Как мы оцениваем шанс">
      <div className="sheet-head">
        <h2 className="t3">Как мы оцениваем шанс</h2>
        <button type="button" className="ib" aria-label="Закрыть" onClick={onClose}><Icon as={IX} /></button>
      </div>
      <div className="sheet-body">
        <p className="b mu">Сравниваем твои баллы с проходными за прошлые годы: берём до пяти лет, свежие учитываем сильнее. Если вуз не публиковал проходной балл, берём средний балл поступивших. Это ориентир, а не прогноз.</p>
        {rows.map(({ chance, text }) => (
          <div key={text} className="col g6">
            <div><ChanceBadge chance={chance} /></div>
            <p className="b">{text}</p>
          </div>
        ))}
        <Disclaimer />
      </div>
    </Modal>
  )
}
