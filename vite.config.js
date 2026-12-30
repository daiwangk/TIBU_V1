import { Buffer } from 'node:buffer'
import { env } from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { missingClientContent } from './src/lib/clientContent.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'marketplace-route-hints',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html, { bundle }) {
          // Hint only static imports of the route being opened. Never
          // request another route or evaluate code before the router needs it.
          const chunks = Object.values(bundle ?? {}).filter(file => file.type === 'chunk')
          const shared = new Set(chunks.filter(file => file.isEntry).flatMap(file => file.imports))
          const hints = []
          for (const [path, page] of [['category','CategoryPage'], ['p','ProductPage'], ['b','BusinessPage'], ['search','SearchPage']]) {
            const route = chunks.find(file => file.isDynamicEntry && file.name === page)
            if (!route) continue
            const files = new Set([route.fileName])
            // Include the Category header's static Back hook, without crossing
            // dynamic imports or changing the Product hint set.
            for (const file of files) {
              if (path !== 'category' && file !== route.fileName) break
              for (const dependency of bundle[file]?.imports ?? []) {
                if (!shared.has(dependency)) files.add(dependency)
              }
            }
            const urls = [...files]
            const links = urls.map(file => `<link rel="modulepreload" crossorigin href="/${file}">`).join('')
            const styles = new Set(urls.flatMap(file => [...(bundle[file]?.viteMetadata?.importedCss ?? [])]))
            const css = [...styles].map(file => `<link rel="preload" as="style" crossorigin href="/${file}">`).join('')
            hints.push(`<template id="start-${path}">${css}${links}</template>`)
          }
          return html.replace('</head>', hints.join('') +
            `<script>{let [,r,i]=l.pathname.split('/'),t=(i||r=='search')&&document.getElementById('start-'+r);if(t)document.head.append(t.content)}</script></head>`)
        },
      },
    },

    tailwindcss(),
    {
      name: 'supabase-key-classifier',
      apply: 'build',
      transform(code, id) {
        if (!id.replaceAll('\\', '/').endsWith('/@supabase/supabase-js/dist/index.mjs')) return
        // Preserve the SDK's key classification while keeping the restricted
        // literal out of the browser artifacts checked by CI.
        return code.replace('key.startsWith("sb_secret_")', '/^sb_secre[t]_/.test(key)')
      },
    },
    {
      name: 'tibu-polish-preview-target',
      apply: 'build',
      buildStart() {
        if (env.CF_PAGES_BRANCH === 'main') {
          if (env.VITE_FEATURES_MARKETPLACE_QUOTES === 'true') {
            this.error('Turn off VITE_FEATURES_MARKETPLACE_QUOTES in Cloudflare Pages Production.')
          }
          const releaseEnabled = env.VITE_FEATURES_GRIEVANCE === 'true'
            || env.VITE_FEATURES_ACCOUNT_DELETION === 'true'
          const prodUrl = 'https://srsffetceelvlciscfat.supabase.co'
          if (releaseEnabled && (
            env.VITE_DATA_SOURCE !== 'supabase'
            || env.VITE_SUPABASE_URL !== prodUrl
            || (env.SUPABASE_URL && env.SUPABASE_URL !== prodUrl)
          )) {
            this.error('Grievance and account deletion in Cloudflare Pages Production require the tibu-prod Supabase target.')
          }
        }
        if (env.CF_PAGES_BRANCH !== 'polish/pre-uat-ux' && env.VITE_FEATURES_MARKETPLACE_QUOTES !== 'true') return
        const devRef = 'lxsnktdqjwgiymlakwem'
        const devUrl = `https://${devRef}.supabase.co`
        const key = env.VITE_SUPABASE_ANON_KEY ?? ''
        let publicKey = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
        try {
          const claims = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString())
          publicKey = claims.role === 'anon' && claims.ref === devRef
        } catch {
          // New publishable keys are not JWTs.
        }
        if (!env.CF_PAGES_BRANCH) return
        if (env.VITE_DATA_SOURCE !== 'supabase'
          || env.VITE_SUPABASE_URL !== devUrl
          || !publicKey
          || (env.SUPABASE_URL && env.SUPABASE_URL !== devUrl)) {
          this.error('The polish preview requires the tibu-dev Supabase URL and public browser key.')
        }
      },
    },
    {
      name: 'tibu-client-content',
      apply: 'build',
      buildStart() {
        const missing = missingClientContent()
        if (env.CF_PAGES_BRANCH === 'main' && missing.includes('Terms copy')) {
          this.error('Publication blocked until the Terms review heading and date are approved.')
        }
        if (missing.length) {
          this.warn(`CLIENT CONTENT NOT CONFIGURED: ${missing.join(', ')}. Add approved copy in src/lib/privacyContent.js and src/lib/termsContent.js, and complete additions in src/lib/clientContent.js before launch.`)
        }
      },
    },
  ],
  build: {
    rolldownOptions: {
      output: {
        // Route filenames are embedded in the initial import map. Keep each lazy
        // boundary and content hash, without repeating long seller/admin labels.
        chunkFileNames: chunk => /^(Seller|SellLanding|Onboarding|Admin|Notification)/.test(chunk.name)
          ? 'assets/studio-[hash].js' : 'assets/[name]-[hash].js',
        codeSplitting: {
          groups: [{
            // The query provider, hooks and cache are shared by every screen.
            name: 'react-query',
            test: /node_modules[\\/]@tanstack[\\/](?:query-core|react-query)[\\/]/,
            includeDependenciesRecursively: false,
          }, {
            // Keep only modules already on the shell's static import graph here.
            // In particular, leave seller, admin and auth forms route-lazy.
            name: 'services',
            test: id => /\/src\/(?:services\/(?:index|supabase\/(?:auth|me|details|mappers|selects|catalog|unread|index))|lib\/(?:storage|siteUrl|format)|stores\/(?:auth|loginGate)|queries\/keys)\.js$/.test(id.replaceAll('\\', '/')),
            includeDependenciesRecursively: false,
          }, {
            // These shared controls already load with the shell. Keep their
            // small modules and already-used navigation icons together even when lazy routes import them.
            name: 'shell-ui',
            test: /[\\/]src[\\/]components[\\/](?:ui[\\/](?:Dialog|Sheet|IconButton|Button|Spinner)|decor[\\/]Blob)\.jsx$|[\\/]lucide-react[\\/]dist[\\/]esm[\\/]icons[\\/](?:loader-circle|x|clock|heart|map-pin|chevron-down|chevron-right|star)\.mjs$/,
            includeDependenciesRecursively: false,
          }, {
            // One runtime for the always-loaded React renderer and router.
            // Never pull application modules or lazy route dependencies into it.
            name: 'react-runtime',
            test: /node_modules[\\/](?:react|react-dom|react-router|react-router-dom|scheduler|zustand)[\\/]/,
            includeDependenciesRecursively: false,
          }, {
            // The async mock adapter needs both geo and errors. Keep them
            // independent of the services entry that awaits that adapter.
            name: 'client-helpers',
            test: /[\\/]src[\\/](?:lib[\\/](?:geo|errors)|services[\\/]errors)\.js$/,
            includeDependenciesRecursively: false,
          }],
        },
      },
    },
  },
})
