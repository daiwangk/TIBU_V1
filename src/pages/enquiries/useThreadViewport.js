import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';

const BOTTOM_TOLERANCE = 4;

export default function useThreadViewport(latestId) {
  const viewportRef = useRef(null);
  const messagesRef = useRef(null);
  const [readingFrom, setReadingFrom] = useState(null);
  if (latestId == null && readingFrom !== null) setReadingFrom(null);
  const following = readingFrom === null;

  const keepLatestVisible = useEffectEvent(() => {
    const messages = messagesRef.current;
    if (following && messages) messages.scrollTop = messages.scrollHeight;
  });

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const page = viewportRef.current;
    const messages = messagesRef.current;
    if (!page || !messages) return;
    function fitViewport() {
      if (viewport?.scale !== 1) return;
      page.style.setProperty('--chat-height', `${viewport.height}px`);
      keepLatestVisible();
    }
    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => keepLatestVisible()) : null;
    observer?.observe(messages);
    return () => {
      observer?.disconnect();
      viewport?.removeEventListener('resize', fitViewport);
    };
  }, []);

  useLayoutEffect(() => {
    const messages = messagesRef.current;
    if (following && messages) messages.scrollTop = messages.scrollHeight;
  }, [following, latestId]);

  function onScroll(event) {
    const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
    if (scrollHeight - scrollTop - clientHeight <= BOTTOM_TOLERANCE) {
      setReadingFrom(null);
    } else {
      setReadingFrom((previous) => previous ?? latestId);
    }
  }

  function jumpToLatest() {
    const messages = messagesRef.current;
    messages?.focus({ preventScroll: true });
    if (messages) messages.scrollTop = messages.scrollHeight;
    setReadingFrom(null);
  }

  return {
    viewportRef, messagesRef, onScroll, jumpToLatest, following,
    hasNewMessages: latestId != null && !following && readingFrom !== latestId,
  };
}
