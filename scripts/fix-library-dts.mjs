import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const declarationRoot = path.join(root, 'dist-lib')

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name)
    return entry.isDirectory() ? walk(fullPath) : [fullPath]
  })
}

let changedFiles = 0
let changedSpecifiers = 0
for (const file of walk(declarationRoot).filter((name) => name.endsWith('.d.ts'))) {
  const before = fs.readFileSync(file, 'utf8')
  const after = before.replace(
    /(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(['"])(\.\.?\/[^'"]+)\2/g,
    (match, prefix, quote, specifier) => {
      if (/\.(?:[cm]?js|json|css)$/.test(specifier)) return match
      changedSpecifiers += 1
      return `${prefix}${quote}${specifier}.js${quote}`
    },
  )
  if (after !== before) {
    fs.writeFileSync(file, after)
    changedFiles += 1
  }
}

console.log(`Rewrote ${changedSpecifiers} relative specifier(s) in ${changedFiles} declaration file(s).`)
