import Sound from 'react-native-sound';
import { AUDIO_MANIFEST } from './manifest';

Sound.setCategory('Playback');

let speaking: Sound | null = null;
let request = 0;

export function stopSpeech(): void {
  request += 1;
  speaking?.release();
  speaking = null;
}

/* One clip at a time, released when done: Android only allows a limited
   number of MediaPlayers, and there are 141 clips. */
function say(resource: string | undefined, onEnd?: () => void): void {
  stopSpeech();
  if (!resource) { onEnd?.(); return; }
  const mine = request;
  const clip = new Sound(resource, Sound.MAIN_BUNDLE, (error) => {
    if (mine !== request) { clip.release(); return; }
    if (error) { onEnd?.(); return; }
    speaking = clip;
    clip.play(() => {
      if (mine !== request) return;
      stopSpeech();
      onEnd?.();
    });
  });
}

export function speakArabic(text: string, onEnd?: () => void): void {
  say(AUDIO_MANIFEST.ar[text], onEnd);
}

export function speakEnglish(text: string, onEnd?: () => void): void {
  say(AUDIO_MANIFEST.en[text], onEnd);
}

const effects: Record<string, Sound> = {};

function effect(resource: string): void {
  const loaded = effects[resource];
  if (loaded) {
    loaded.stop(() => loaded.play());
    return;
  }
  const s = new Sound(resource, Sound.MAIN_BUNDLE, (error) => {
    if (error) return;
    effects[resource] = s;
    s.play();
  });
}

export const playTap = () => effect('sfx_tap');
export const playRight = () => effect('sfx_right');
export const playWrong = () => effect('sfx_wrong');
export const playWin = () => effect('sfx_win');
