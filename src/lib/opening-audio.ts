/** A playback denial must never hold up or unexpectedly interrupt the opening. */
export function playOpeningAudio(audio: HTMLAudioElement, onBlocked: () => void) {
  audio.pause();
  audio.volume = 0.65;
  let active = true;
  if (audio.readyState < 3) {
    onBlocked();
    return () => { audio.pause(); };
  }
  // Seeking can temporarily lower readyState; check readiness before rewinding.
  audio.currentTime = 0;
  void audio.play().then(() => {
    if (!active) audio.pause();
  }).catch(() => {
    if (active) onBlocked();
  });
  return () => {
    active = false;
    audio.pause();
  };
}

/** Bound readiness so a failed/slow soundtrack never traps visitors. */
export function waitForOpeningMedia(images: HTMLImageElement[], audio: HTMLAudioElement) {
  return new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      images.forEach((image) => { image.removeEventListener('load', check); image.removeEventListener('error', check); });
      audio.removeEventListener('canplay', check);
      audio.removeEventListener('error', finish);
      resolve();
    };
    const check = () => {
      if (images.every((image) => image.complete) && audio.readyState >= 3) finish();
    };
    const timer = setTimeout(finish, 2500);
    images.forEach((image) => { image.addEventListener('load', check); image.addEventListener('error', check); });
    audio.addEventListener('canplay', check);
    audio.addEventListener('error', finish);
    check();
  });
}