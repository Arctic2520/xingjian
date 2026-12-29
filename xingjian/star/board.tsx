import { VisualBoard } from '../src/app/components/boards/shared/VisualBoard'
import { Loading } from './ui'
import type { Reading } from './core'
export default function Chart({ p }: { p: Reading }) {
  return (
    <div className="board-host">
      <VisualBoard method={p.id} result={p.board} fallback={<Loading message="正在绘制详盘…" />} />
    </div>
  )
}
