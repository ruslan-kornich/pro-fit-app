const BEEP_FREQUENCIES = [660, 880];
const BEEP_SECONDS = 0.18;
const VIBRATION_PATTERN = [200, 100, 200];

let audioContext: AudioContext | null = null;

/** Browsers only allow sound after a tap, so call this from the tap that starts the rest. */
export function unlockRestSignal(): void {
  if (typeof AudioContext === 'undefined') {
    return;
  }
  audioContext ??= new AudioContext();
  audioContext.resume().catch(() => undefined);
}

export function playRestSignal(): void {
  navigator.vibrate?.(VIBRATION_PATTERN);
  if (audioContext?.state !== 'running') {
    return;
  }
  const context = audioContext;
  BEEP_FREQUENCIES.forEach((frequency, index) => {
    const startTime = context.currentTime + index * BEEP_SECONDS * 1.4;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.25, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + BEEP_SECONDS);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + BEEP_SECONDS);
  });
}
