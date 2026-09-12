// Turns the signals into an answer. Shared by the extension, the website and the tests.
// How these were chosen, and what they cost: docs/SHORTS-TEST.md.
export const AI_ABOVE = 1;
export const FEW_BELOW = -1.5;
export const CLEAR_BELOW = -4;
// Below this many pixels, compression hides so much that a low signal says nothing. See docs/BENCHMARK-CURRENT-GENERATORS.md.
export const SMALL = 600;

// signals: the middle square of each frame. corners: one row per sampled frame, one column per corner.
export function combine(signals, corners = []) {
  const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
  const columns = corners.length ? corners[0].map((_, i) => mean(corners.map((row) => row[i]))) : [];
  return mean([mean(signals), ...columns]);
}

export function decide(signals, corners, shortSide = Infinity) {
  const score = combine(signals, corners), policy = 'whole-frame-v5';
  if (score > AI_ABOVE) return { verdict: 'ai', score, policy, reason: 'The frames carry traces AI generators leave behind. In testing, 34 of 90 AI clips got this answer and 0 of 120 real Shorts did.' };
  if (shortSide < SMALL && score < FEW_BELOW) return { verdict: 'unsure', score, policy, reason: 'This video is too small to rule out AI. If you can, raise the quality to 720p or more and check again.' };
  if (score < CLEAR_BELOW) return { verdict: 'real', score, policy, reason: "That isn't proof it's real. In testing, 17 of 90 AI clips got this answer too." };
  if (score < FEW_BELOW) return { verdict: 'few', score, policy, reason: 'Real Shorts and Reels often land here, but so did 18 of 90 AI clips in testing. Treat it as a maybe.' };
  return { verdict: 'unsure', score, policy, reason: 'The signal is too weak or mixed to call. Heavy compression often causes this.' };
}
