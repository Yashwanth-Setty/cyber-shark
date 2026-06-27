import fs from 'node:fs'
import path from 'node:path'

const outDir = 'dist-electron'

for (const name of ['main', 'preload', 'urlProviders', 'openaiProviders', 'openaiConfig']) {
  const from = path.join(outDir, `${name}.js`)
  const to = path.join(outDir, `${name}.cjs`)

  if (!fs.existsSync(from)) {
    throw new Error(`Expected Electron build output not found: ${from}`)
  }

  fs.renameSync(from, to)
}
