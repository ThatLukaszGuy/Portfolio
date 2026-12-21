"use client"
import { useState } from 'react'
import { useServerInsertedHTML } from 'next/navigation'
import createCache from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import { ChakraProvider } from '@chakra-ui/react'
import { theme } from "../theme/theme";

// Collects the Emotion styles generated while rendering on the server and emits them
// once in the document head. Without this, Emotion writes <style> tags inline between
// the elements and moves them on the client, which breaks hydration under React 19.
function EmotionRegistry({ children }: { children: React.ReactNode }) {
  const [registry] = useState(() => {
    const cache = createCache({ key: 'css' })
    cache.compat = true
    const prevInsert = cache.insert
    let inserted: { name: string; isGlobal: boolean }[] = []
    cache.insert = (...args) => {
      const [selector, serialized] = args
      if (cache.inserted[serialized.name] === undefined) {
        inserted.push({ name: serialized.name, isGlobal: !selector })
      }
      return prevInsert(...args)
    }
    const flush = () => {
      const prev = inserted
      inserted = []
      return prev
    }
    return { cache, flush }
  })

  useServerInsertedHTML(() => {
    const inserted = registry.flush()
    if (inserted.length === 0) return null
    let styles = ''
    let names = registry.cache.key
    const globals: { name: string; style: string }[] = []
    inserted.forEach(({ name, isGlobal }) => {
      const style = registry.cache.inserted[name]
      if (typeof style === 'string') {
        if (isGlobal) {
          globals.push({ name, style })
        } else {
          styles += style
          names += ` ${name}`
        }
      }
    })
    return (
      <>
        {globals.map(({ name, style }) => (
          <style
            key={name}
            data-emotion={`${registry.cache.key}-global ${name}`}
            dangerouslySetInnerHTML={{ __html: style }}
          />
        ))}
        {styles && (
          <style data-emotion={names} dangerouslySetInnerHTML={{ __html: styles }} />
        )}
      </>
    )
  })

  return <CacheProvider value={registry.cache}>{children}</CacheProvider>
}

export function Providers({children}) {
  return (
    <EmotionRegistry>
      <ChakraProvider theme={theme}>
        
        {children}
      
      </ChakraProvider>
    </EmotionRegistry>
  )
}
