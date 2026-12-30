import { toast } from 'sonner';
import { siteUrl } from './siteUrl';

/** @param {string} name */
export async function shareListing(name) {
  const url = siteUrl() + window.location.pathname;
  if (navigator.share) {
    try {
      await navigator.share({ title: name, text: `Check out ${name} on Tibu!`, url });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      toast('Link copied to clipboard');
      return;
    }
  } catch {
    // Some browsers withdraw clipboard permission after the native dialog.
  }
  toast("Couldn't copy the link — copy it from the address bar");
}
