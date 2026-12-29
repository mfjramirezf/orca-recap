// El idioma de los textos. Es el mismo `src/panel/locale.ts` de orca-hilo y orca-loose-ends.

/** El idioma disponible que corresponde a una etiqueta como «pt-BR» o «zh-TW»; inglés si no hay. */
export function choose<T extends Record<'en' | 'zh-Hant', unknown>>(locale: string, languages: T): keyof T {
  const [language, ...rest] = locale.split(/[-_]/)
  if (language === 'zh' && rest.some((part) => /^(hant|tw|hk|mo)$/i.test(part))) return 'zh-Hant'
  return Object.hasOwn(languages, language) ? (language as keyof T) : 'en'
}

/** Reemplaza `{nombre}` por su valor. */
export function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole)
}
