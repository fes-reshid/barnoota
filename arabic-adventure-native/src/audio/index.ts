import Sound from 'react-native-sound';
import { AUDIO_MANIFEST } from './manifest';

Sound.setCategory('Playback');

const cache: Record<string, Sound> = {};

function playResource(resName: string, onEnd?: () => void) {
  const existing = cache[resName];
  if (existing) {
    existing.stop(() => {
      existing.play((success) => { if (success && onEnd) onEnd(); });
    });
    return;
  }
  const sound = new Sound(`${resName}.mp3`, Sound.MAIN_BUNDLE, (error) => {
    if (error) {
      onEnd?.();
      return;
    }
    cache[resName] = sound;
    sound.play((success) => { if (success && onEnd) onEnd(); });
  });
}

/* Plays the real recorded AI voice clip for `text` if the manifest has
   one; silently no-ops otherwise (there's no browser speechSynthesis
   fallback on native — every string the app actually speaks should
   already be covered by tools/generate-arabic-adventure-audio.js). */
export function speakArabic(text: string, onEnd?: () => void): void {
  const resName = AUDIO_MANIFEST.ar[text];
  if (!resName) { onEnd?.(); return; }
  playResource(resName, onEnd);
}

export function speakEnglish(text: string, onEnd?: () => void): void {
  const resName = AUDIO_MANIFEST.en[text];
  if (!resName) { onEnd?.(); return; }
  playResource(resName, onEnd);
}
