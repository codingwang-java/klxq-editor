import postcss from 'postcss'

const GLOBAL_ROOT = /^(?::root|html|body|#root)(?=$|[\s>+~.:[])/
const DESCENDANT_COMBINATOR = /^[\s>+~]+/

/** Split a selector list on top-level commas (keeps :not(...), attr values, etc. intact). */
function splitSelectorList(selector) {
  const parts = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < selector.length; i += 1) {
    const char = selector[i]
    if (quote) {
      if (char === '\\') i += 1
      else if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'") quote = char
    else if (char === '(' || char === '[') depth += 1
    else if (char === ')' || char === ']') depth -= 1
    else if (char === ',' && depth === 0) {
      parts.push(selector.slice(start, i))
      start = i + 1
    }
  }
  parts.push(selector.slice(start))
  return parts
}

/**
 * Scope one selector to the component root. Global document selectors in the original
 * stylesheet (`:root`, `html`, `body`, `#root`) become the component wrapper itself.
 */
function scopeSelector(selector, rootSelector) {
  const rootBoundary = new RegExp(`^${rootSelector.replace('.', '\\.')}(?=$|[\\s>+~.:\\[])`)
  return splitSelectorList(selector)
    .map((rawPart) => {
      const part = rawPart.trim()
      if (!part) return part
      if (rootBoundary.test(part)) return part
      if (part === '*') return `${rootSelector}, ${rootSelector} *`
      if (part === ':root' || part === 'html' || part === 'body' || part === '#root') return rootSelector

      if (GLOBAL_ROOT.test(part)) {
        let rest = part
        while (GLOBAL_ROOT.test(rest)) {
          const token = rest.match(GLOBAL_ROOT)[0]
          const after = rest.slice(token.length)
          if (!after) return rootSelector
          // A class/pseudo/attribute attached directly to html/body/:root belongs on the wrapper.
          if (!DESCENDANT_COMBINATOR.test(after)) return `${rootSelector}${after}`
          rest = after.replace(DESCENDANT_COMBINATOR, '')
        }
        return rest ? `${rootSelector} ${rest}` : rootSelector
      }
      return `${rootSelector} ${part}`
    })
    .join(', ')
}

function isInsideKeyframes(rule) {
  for (let parent = rule.parent; parent; parent = parent.parent) {
    if (parent.type === 'atrule' && /keyframes$/i.test(parent.name)) return true
  }
  return false
}

export function scopeAtlasCss(options = {}) {
  const rootSelector = `.${options.rootClass || 'tiptap-atlas-root'}`
  return {
    postcssPlugin: 'scope-tiptap-atlas-css',
    Once(root) {
      const keyframes = new Map()
      root.walkAtRules(/^(?:-\w+-)?keyframes$/i, (atRule) => {
        const name = atRule.params.trim()
        let scopedName = keyframes.get(name)
        if (!scopedName) {
          scopedName = `tiptap-atlas-${name}`
          keyframes.set(name, scopedName)
        }
        atRule.params = scopedName
      })
      root.walkDecls(/^(?:-\w+-)?animation(?:-name)?$/i, (decl) => {
        for (const [name, scopedName] of keyframes) {
          const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          decl.value = decl.value.replace(
            new RegExp(`(^|[\\s,])${escaped}(?=$|[\\s,])`, 'g'),
            `$1${scopedName}`,
          )
        }
      })
      root.walkRules((rule) => {
        if (isInsideKeyframes(rule)) return
        rule.selector = scopeSelector(rule.selector, rootSelector)
      })
    },
  }
}
scopeAtlasCss.postcss = true
