function normalize(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\s-]/g, '')
}

export function matchesObject(item, query) {
  const needle = normalize(query)
  if (!needle) return true
  if (/^(m|c|caldwell|messier)\d+$/.test(needle)) {
    return item.code?.toLowerCase() === needle.replace(/^messier/, 'm').replace(/^caldwell/, 'c')
  }
  return [item.name, item.type, item.code, item.keywords].some(value => value && normalize(value).includes(needle))
}
