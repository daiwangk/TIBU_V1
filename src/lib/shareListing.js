import { toast } from 'sonner';
import { siteUrl } from './siteUrl';

/** @param {string} name */
export function shareListing(name) {
  const url = siteUrl() + window.location.pathname;
  if (navigator.share) {
    navigator.share({ title: name, text: `Check out ${name} on Tibu!`, url }).catch(() => {});
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(url).then(
      () => toast('Link copied to clipboard'),
      () => toast("Couldn't copy the link"),
    );
  } else {
    toast("Couldn't copy the link — copy it from the address bar");
  }
}
