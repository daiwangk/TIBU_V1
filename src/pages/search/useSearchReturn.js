import { useLocation, useNavigationType } from 'react-router-dom';

/** The shell restores history. Only explicit search intent should reopen the keyboard. */
export default function useSearchReturn(isSearching) {
  const { state, key } = useLocation();
  const kind = useNavigationType();
  if (kind === 'POP' && key !== 'default') return false;
  return !!state?.focusSearch || (!isSearching && !state?.resume);
}
