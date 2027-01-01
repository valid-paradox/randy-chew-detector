// The four levels. Numbers are dB above the room's background noise.
const LEVELS = [
  { name: 'Quiet', gif: 'gifs/quiet.gif', mouth: 4 },
  { name: 'OK', gif: 'gifs/ok.gif', mouth: 24 },
  { name: 'Chomping', gif: 'gifs/chomping.gif', mouth: 70 },
  { name: 'GOING RANDY', gif: 'gifs/going-randy.gif', mouth: 118 }
];
const SOFT = 10, CHOMPING = 12, RANDY = 22;

// s: detector state. recent: loudest moment in the last second or so.
function pickLevel(s, recent) {
  if (s.chewing && s.loud >= RANDY) return 3;
  if (s.chewing && s.loud >= CHOMPING) return 2;
  return s.chewing || s.talking || recent >= SOFT ? 1 : 0;
}
if (typeof module !== 'undefined') module.exports = { LEVELS, pickLevel };
