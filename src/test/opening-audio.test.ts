import { afterEach, expect, it, vi } from "vitest";
import { playOpeningAudio, waitForOpeningMedia } from "@/lib/opening-audio";

function audioStub(play = vi.fn(() => Promise.resolve())) {
  return { pause: vi.fn(), play, currentTime: 8, volume: 1, readyState: 4 } as unknown as HTMLAudioElement;
}
afterEach(() => vi.useRealTimers());

it("starts the ignition from its beginning and stops it when the opening ends", async () => {
  const audio = audioStub();
  const stop = playOpeningAudio(audio, vi.fn());
  expect(audio.currentTime).toBe(0);
  expect(audio.play).toHaveBeenCalledOnce();
  await Promise.resolve();
  stop();
  expect(audio.pause).toHaveBeenCalledTimes(2);
  expect(audio.currentTime).toBe(0);
});

it("offers a fallback when a browser denies autoplay instead of rejecting", async () => {
  const blocked = vi.fn();
  playOpeningAudio(audioStub(vi.fn(() => Promise.reject(new Error('NotAllowedError')))), blocked);
  await Promise.resolve();
  await Promise.resolve();
  expect(blocked).toHaveBeenCalledOnce();
});

it("does not start a buffering soundtrack late in the sequence", () => {
  const audio = audioStub();
  Object.assign(audio, { readyState: 1 });
  const blocked = vi.fn();
  playOpeningAudio(audio, blocked);
  expect(audio.play).not.toHaveBeenCalled();
  expect(blocked).toHaveBeenCalledOnce();
});

it("starts a ready soundtrack even when rewinding briefly lowers its ready state", () => {
  const audio = audioStub();
  Object.defineProperty(audio, 'currentTime', {
    get: () => 0,
    set: () => Object.assign(audio, { readyState: 1 }),
  });
  const blocked = vi.fn();
  playOpeningAudio(audio, blocked);
  expect(audio.play).toHaveBeenCalledOnce();
  expect(blocked).not.toHaveBeenCalled();
});

it("pauses a delayed playback success after cleanup and ignores its denial", async () => {
  let resolvePlay!: () => void;
  const audio = audioStub(vi.fn(() => new Promise<void>((resolve) => { resolvePlay = resolve; })));
  const blocked = vi.fn();
  const stop = playOpeningAudio(audio, blocked);
  stop();
  resolvePlay();
  await Promise.resolve();
  expect(audio.pause).toHaveBeenCalledTimes(3);
  expect(blocked).not.toHaveBeenCalled();
});

it("waits for both picture and audio readiness but has a bounded fallback", async () => {
  vi.useFakeTimers();
  const image = document.createElement('img');
  const audio = document.createElement('audio');
  Object.defineProperty(image, 'complete', { value: false, configurable: true });
  Object.defineProperty(audio, 'readyState', { value: 1, configurable: true });
  const ready = vi.fn();
  void waitForOpeningMedia([image], audio).then(ready);
  await vi.advanceTimersByTimeAsync(2499);
  expect(ready).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(ready).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});