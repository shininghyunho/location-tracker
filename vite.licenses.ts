import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

export const LICENSES_FILE = 'licenses.json'

// import하지 않지만 빌드하면서 코드를 결과에 넣는 도구. Vite의 build.license 목록에는 나오지 않는다
const INJECTED = [
  { name: 'tailwindcss', file: 'LICENSE' },
  { name: 'vite', file: 'LICENSE.md' },
  { name: 'rolldown', file: 'LICENSE' },
]

interface License {
  name: string
  version: string
  identifier: string | null
  text?: string
}

// Vite가 만든 목록에 위 도구를 더하고, 전문이 빠진 라이브러리가 있으면 빌드를 멈춘다(ADR-025)
export function completeLicenses(): Plugin {
  return {
    name: 'complete-licenses',
    apply: 'build',
    writeBundle(options) {
      const path = join(options.dir!, LICENSES_FILE)
      const list = JSON.parse(readFileSync(path, 'utf8')) as License[]
      for (const { name, file } of INJECTED) {
        const dir = join(import.meta.dirname, 'node_modules', name)
        const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version: string; license: string }
        // Vite의 파일 뒷부분은 Vite 자체에 든 라이브러리 목록이라 앱에는 들어가지 않는다
        const text = readFileSync(join(dir, file), 'utf8').split('\n# Licenses of bundled dependencies')[0]
        list.push({ name, version: pkg.version, identifier: pkg.license, text })
      }
      const missing = list.filter((l) => !l.text?.trim() || !l.identifier).map((l) => l.name)
      if (missing.length > 0) this.error(`라이선스 전문이 없는 라이브러리: ${missing.join(', ')}`)
      writeFileSync(path, JSON.stringify(list))
    },
  }
}
