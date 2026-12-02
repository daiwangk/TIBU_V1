import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{
            // These shared controls already load with the shell. Keep their
            // small modules together even when lazy routes also import them.
            name: 'shell-ui',
            test: /[\\/]src[\\/]components[\\/](?:ui[\\/](?:Dialog|Sheet|IconButton|Button|Spinner)|decor[\\/]Blob)\.jsx$|[\\/]lucide-react[\\/]dist[\\/]esm[\\/]icons[\\/](?:loader-circle|x)\.mjs$/,
            includeDependenciesRecursively: false,
          }],
        },
      },
    },
  },
})
