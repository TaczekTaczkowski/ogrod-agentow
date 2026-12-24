/** "Cicha noc" jako pozytywka. Melodia Franza Xavera Grubera z 1818 roku należy do domeny publicznej. */
const NOTE: Record<string, number> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, H: 71, c: 72, d: 74, e: 76, f: 77 }
/** Nuta i jej długość w ćwierćnutach. */
const TUNE = 'G1.5 A.5 G1 E3 G1.5 A.5 G1 E3 d2 d1 H3 c2 c1 G3 A2 A1 c1.5 H.5 A1 G1.5 A.5 G1 E3 A2 A1 c1.5 H.5 A1 G1.5 A.5 G1 E3 d2 d1 f1.5 d.5 H1 c3 e3 c1.5 G.5 E1 G1.5 F.5 D1 C6'.split(' ')
const CHORDS = [...'CCCCGGCCFFCCFFCCGGCCCGCC']
const TRIAD: Record<string, number[]> = { C: [48, 55, 64], F: [53, 57, 60], G: [43, 55, 59] }
const BEAT = 0.46

/** Gra w kółko, aż ktoś zawoła zwróconą funkcję. */
export function playCarol(): () => void {
  const audio = new AudioContext()
  const loud = audio.createGain()
  loud.gain.value = 0.22
  loud.connect(audio.destination)
  const ring = (midi: number, at: number, length: number, volume: number) => {
    for (const [times, part] of [[1, 1], [2, 0.3], [4, 0.1]]) {
      const tone = audio.createOscillator()
      const fade = audio.createGain()
      tone.frequency.value = 440 * 2 ** ((midi - 69) / 12) * times
      fade.gain.setValueAtTime(0, at)
      fade.gain.linearRampToValueAtTime(volume * part, at + 0.01)
      fade.gain.exponentialRampToValueAtTime(0.0001, at + length)
      tone.connect(fade).connect(loud)
      tone.start(at)
      tone.stop(at + length)
    }
  }
  let next = audio.currentTime + 0.1
  const verse = () => {
    let at = next
    for (const note of TUNE) {
      const length = Number(note.slice(1)) * BEAT
      ring(NOTE[note[0]] + 12, at, length + 0.9, 0.5)
      at += length
    }
    CHORDS.forEach((chord, bar) => TRIAD[chord].forEach((midi, i) => ring(midi + 12, next + (bar * 3 + i) * BEAT, 1.4, 0.16)))
    next += CHORDS.length * 3 * BEAT + 1.2
  }
  verse()
  // Kolejną zwrotkę zapisujemy tuż przed końcem poprzedniej.
  const timer = setInterval(() => next - audio.currentTime < 3 && verse(), 1000)
  return () => {
    clearInterval(timer)
    void audio.close()
  }
}
