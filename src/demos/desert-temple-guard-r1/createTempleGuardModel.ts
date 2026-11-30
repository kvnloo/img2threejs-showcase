import { sculptTempleGuard } from './sculpt'
import type { Group } from 'three'

export interface TempleGuardOptions {
  exploded?: number
}

export function createTempleGuardModel(options: TempleGuardOptions = {}): Group {
  const model = sculptTempleGuard(3)
  if (options.exploded !== undefined) model.userData.sculptRuntime.setExplode(options.exploded)
  return model
}
