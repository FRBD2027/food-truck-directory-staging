const sentences = new Intl.Segmenter('en', {granularity:'sentence'});
export function excerpt(text) {
  return Array.from(sentences.segment(text), part => part.segment).slice(0,3).join('').trim();
}
