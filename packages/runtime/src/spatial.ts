import type { NavigatorPlugin, NodeDef, Rect } from './types'

export interface SpatialNavigatorPluginOptions {
  cacheMaxAge?: number
  primaryAxisWeight?: number
  secondaryAxisWeight?: number
  preferSameGroup?: boolean
}

export interface SpatialNavigatorPlugin extends NavigatorPlugin {
  invalidate: (nodeId?: string) => void
}

interface CandidateScore {
  id: string
  score: number
  tiebreaker: number
}

interface RectCacheEntry {
  measuredAt: number
  rect: Rect
}

const DEFAULT_CACHE_MAX_AGE = 250
const DEFAULT_PRIMARY_AXIS_WEIGHT = 1
const DEFAULT_SECONDARY_AXIS_WEIGHT = 8

export function createSpatialNavigatorPlugin(options: SpatialNavigatorPluginOptions = {}): SpatialNavigatorPlugin {
  const cache = new Map<string, RectCacheEntry>()

  const cacheMaxAge = options.cacheMaxAge ?? DEFAULT_CACHE_MAX_AGE
  const primaryAxisWeight = options.primaryAxisWeight ?? DEFAULT_PRIMARY_AXIS_WEIGHT
  const secondaryAxisWeight = options.secondaryAxisWeight ?? DEFAULT_SECONDARY_AXIS_WEIGHT
  const preferSameGroup = options.preferSameGroup ?? true

  function readRect(node: NodeDef): Rect | undefined {
    if (!node.measure) {
      return undefined
    }

    const now = Date.now()
    const cached = cache.get(node.id)

    if (cached && now - cached.measuredAt <= cacheMaxAge) {
      return cached.rect
    }

    try {
      const rect = node.measure()
      cache.set(node.id, {
        measuredAt: now,
        rect,
      })
      return rect
    }
    catch {
      return undefined
    }
  }

  function resolveNextFocus(context: Parameters<NavigatorPlugin['resolveNextFocus']>[0]): string | undefined {
    const currentRect = readRect(context.currentNode)
    if (!currentRect) {
      return undefined
    }

    let candidates = context.nodesInScope.filter(node => node.id !== context.currentNode.id)
    if (preferSameGroup && context.currentNode.group) {
      const sameGroup = candidates.filter(candidate => candidate.group === context.currentNode.group)
      if (sameGroup.length > 0) {
        candidates = sameGroup
      }
    }

    const rankedCandidates: CandidateScore[] = []
    for (const candidate of candidates) {
      const candidateRect = readRect(candidate)
      if (!candidateRect) {
        continue
      }

      const metrics = computeDirectionalMetrics(currentRect, candidateRect, context.action.dir)
      if (!metrics) {
        continue
      }

      rankedCandidates.push({
        id: candidate.id,
        score: metrics.primaryDistance * primaryAxisWeight + metrics.secondaryDistance * secondaryAxisWeight,
        tiebreaker: metrics.euclidean,
      })
    }

    rankedCandidates.sort((left, right) => {
      if (left.score !== right.score) {
        return left.score - right.score
      }

      if (left.tiebreaker !== right.tiebreaker) {
        return left.tiebreaker - right.tiebreaker
      }

      return left.id.localeCompare(right.id)
    })

    return rankedCandidates[0]?.id
  }

  function invalidate(nodeId?: string): void {
    if (!nodeId) {
      cache.clear()
      return
    }

    cache.delete(nodeId)
  }

  return {
    resolveNextFocus,
    invalidate,
  }
}

function computeDirectionalMetrics(current: Rect, candidate: Rect, direction: 'up' | 'down' | 'left' | 'right'): { euclidean: number, primaryDistance: number, secondaryDistance: number } | undefined {
  const currentCenterX = current.left + current.width / 2
  const currentCenterY = current.top + current.height / 2
  const candidateCenterX = candidate.left + candidate.width / 2
  const candidateCenterY = candidate.top + candidate.height / 2

  const deltaX = candidateCenterX - currentCenterX
  const deltaY = candidateCenterY - currentCenterY

  let primaryDistance = 0
  let secondaryDistance = 0

  if (direction === 'right') {
    if (deltaX <= 0) {
      return undefined
    }

    primaryDistance = deltaX
    secondaryDistance = Math.abs(deltaY)
  }

  if (direction === 'left') {
    if (deltaX >= 0) {
      return undefined
    }

    primaryDistance = -deltaX
    secondaryDistance = Math.abs(deltaY)
  }

  if (direction === 'down') {
    if (deltaY <= 0) {
      return undefined
    }

    primaryDistance = deltaY
    secondaryDistance = Math.abs(deltaX)
  }

  if (direction === 'up') {
    if (deltaY >= 0) {
      return undefined
    }

    primaryDistance = -deltaY
    secondaryDistance = Math.abs(deltaX)
  }

  if (secondaryDistance > primaryDistance) {
    return undefined
  }

  const euclidean = Math.hypot(deltaX, deltaY)

  return {
    primaryDistance,
    secondaryDistance,
    euclidean,
  }
}
