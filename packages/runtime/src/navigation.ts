import type { Direction, NodeDef } from './types'

function compareByOrder(a: NodeDef, b: NodeDef): number {
  const aOrder = a.index?.order
  const bOrder = b.index?.order

  if (aOrder != null && bOrder != null && aOrder !== bOrder) {
    return aOrder - bOrder
  }

  if (a.index?.row != null && b.index?.row != null && a.index.row !== b.index.row) {
    return a.index.row - b.index.row
  }

  if (a.index?.col != null && b.index?.col != null && a.index.col !== b.index.col) {
    return a.index.col - b.index.col
  }

  return a.id.localeCompare(b.id)
}

function hasStructuredIndex(node: NodeDef): boolean {
  return node.index?.order != null || node.index?.row != null || node.index?.col != null
}

export function resolveNextByIndex(current: NodeDef, candidates: readonly NodeDef[], direction: Direction): string | undefined {
  if (candidates.length === 0) {
    return undefined
  }

  if (!hasStructuredIndex(current)) {
    return undefined
  }

  const sameGroupCandidates = current.group
    ? candidates.filter(candidate => candidate.group === current.group)
    : [...candidates]

  if (sameGroupCandidates.length === 0) {
    return undefined
  }

  const row = current.index?.row
  const col = current.index?.col

  if (row != null && col != null) {
    const gridMatch = resolveGridCandidate(current, sameGroupCandidates, direction)
    if (gridMatch) {
      return gridMatch.id
    }
  }

  if (!sameGroupCandidates.some(hasStructuredIndex)) {
    return undefined
  }

  return resolveRailCandidate(current, sameGroupCandidates, direction)?.id
}

function resolveGridCandidate(current: NodeDef, candidates: readonly NodeDef[], direction: Direction): NodeDef | undefined {
  const row = current.index?.row
  const col = current.index?.col

  if (row == null || col == null) {
    return undefined
  }

  const filtered = candidates.filter((candidate) => {
    const candidateRow = candidate.index?.row
    const candidateCol = candidate.index?.col

    if (candidate.id === current.id || candidateRow == null || candidateCol == null) {
      return false
    }

    if (direction === 'right')
      return candidateRow === row && candidateCol > col
    if (direction === 'left')
      return candidateRow === row && candidateCol < col
    if (direction === 'down')
      return candidateCol === col && candidateRow > row
    return candidateCol === col && candidateRow < row
  })

  if (filtered.length === 0) {
    return undefined
  }

  const sorted = [...filtered].sort((a, b) => {
    const aRow = a.index!.row!
    const bRow = b.index!.row!
    const aCol = a.index!.col!
    const bCol = b.index!.col!

    if (direction === 'right' || direction === 'left') {
      if (aCol !== bCol) {
        return direction === 'right' ? aCol - bCol : bCol - aCol
      }
      return aRow - bRow
    }

    if (aRow !== bRow) {
      return direction === 'down' ? aRow - bRow : bRow - aRow
    }

    return aCol - bCol
  })

  return sorted[0]
}

function resolveRailCandidate(current: NodeDef, candidates: readonly NodeDef[], direction: Direction): NodeDef | undefined {
  const sorted = [...candidates].sort(compareByOrder)
  const index = sorted.findIndex(node => node.id === current.id)
  if (index === -1) {
    return sorted[0]
  }

  const step = direction === 'left' || direction === 'up' ? -1 : 1
  const nextIndex = index + step

  if (nextIndex < 0 || nextIndex >= sorted.length) {
    return undefined
  }

  return sorted[nextIndex]
}
