import { Tokenizer } from '@huggingface/tokenizers'

export const dimensions = 256

// Model2Vec uses a mean of token vectors. Keep each row's scale since the
// token norms carry information about the importance of individual words.
export function createEncoder(config: object, bytes: ArrayBuffer) {
  const tokenizer = new Tokenizer(config, {})
  const rows = tokenizer.get_vocab().size
  if (bytes.byteLength !== rows * (4 + dimensions)) throw Error('Invalid search model')
  const scales = new Float32Array(bytes, 0, rows)
  const weights = new Int8Array(bytes, scales.byteLength)

  return (text: string) => {
    const vector = new Array<number>(dimensions).fill(0)
    const { ids } = tokenizer.encode(text, { add_special_tokens: false })
    for (const id of ids) {
      if (id < 5) continue // Skip special tokens, including [UNK].
      for (let i = 0; i < dimensions; i++) {
        vector[i] += weights[id * dimensions + i] * scales[id]
      }
    }
    // Querylight normalizes both the document and query for cosine scoring.
    return vector.some(Boolean) ? vector : null
  }
}
