// Enable the preview in mock mode and on the dedicated development project.
export const marketplaceQuotes = import.meta.env.MODE === 'mock'
  || (import.meta.env.MODE === 'development' && import.meta.env.VITE_DATA_SOURCE !== 'supabase')
  || import.meta.env.VITE_SUPABASE_URL === 'https://lxsnktdqjwgiymlakwem.supabase.co';
