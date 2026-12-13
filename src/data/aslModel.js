import { normaliseAslLandmarks } from './aslLandmarks.js'

/**
 * Runs the trained ASL fingerspelling MLP entirely in the browser.
 *
 * The network is trained by ml/train.py and exported to
 * /models/asl-fingerspelling.json as base64 little-endian tensors (float16 by
 * default, float32 also supported), so no backend and no WASM runtime are
 * required at prediction time.
 *
 * Predictions are real softmax probabilities from the trained network, but they
 * are only as good as the training data — see ml/README.md for the model card.
 */

const MODEL_FILE = 'models/asl-fingerspelling.json'
const ENCODING_F16 = 'base64-float16-little-endian'
const ENCODING_F32 = 'base64-float32-little-endian'

function base64ToBytes(base64) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function halfToFloat(bits) {
  const sign = (bits & 0x8000) >> 15
  const exponent = (bits & 0x7c00) >> 10
  const fraction = bits & 0x03ff
  if (exponent === 0) return (sign ? -1 : 1) * 2 ** -14 * (fraction / 1024)
  if (exponent === 0x1f) return fraction ? NaN : (sign ? -Infinity : Infinity)
  return (sign ? -1 : 1) * 2 ** (exponent - 15) * (1 + fraction / 1024)
}

function decodeTensor(base64, encoding) {
  const bytes = base64ToBytes(base64)
  if (encoding === ENCODING_F16) {
    const view = new DataView(bytes.buffer)
    const out = new Float32Array(bytes.length / 2)
    for (let i = 0; i < out.length; i += 1) out[i] = halfToFloat(view.getUint16(i * 2, true))
    return out
  }
  return new Float32Array(bytes.buffer.slice(0))
}

export function parseModel(raw) {
  if (!raw || raw.schemaVersion !== 1 || !Array.isArray(raw.layers)) {
    throw new Error('Unsupported ASL model file.')
  }
  const encoding = raw.encoding || ENCODING_F32
  return {
    name: raw.name,
    featureLength: raw.featureLength,
    useZ: Boolean(raw.useZ),
    classes: raw.classes,
    mean: Float32Array.from(raw.mean),
    std: Float32Array.from(raw.std),
    metrics: raw.metrics || {},
    layers: raw.layers.map((layer) => ({
      weights: decodeTensor(layer.weights, encoding),
      weightsShape: layer.weightsShape,
      biases: decodeTensor(layer.biases, encoding),
    })),
  }
}

let modelPromise = null

/** Load (and cache) the browser model from the app's base path. */
export function loadAslModel(url) {
  if (modelPromise) return modelPromise
  const target = url || `${import.meta.env.BASE_URL}${MODEL_FILE}`
  modelPromise = fetch(target, { cache: 'force-cache' })
    .then((response) => {
      if (!response.ok) throw new Error(`ASL model request failed (HTTP ${response.status}).`)
      return response.json()
    })
    .then(parseModel)
    .catch((error) => {
      modelPromise = null
      throw new Error(`The ASL fingerspelling model could not be loaded: ${error.message}`)
    })
  return modelPromise
}

function relu(vector) {
  for (let i = 0; i < vector.length; i += 1) if (vector[i] < 0) vector[i] = 0
  return vector
}

function softmax(vector) {
  let max = -Infinity
  for (const value of vector) if (value > max) max = value
  let sum = 0
  const output = new Float32Array(vector.length)
  for (let i = 0; i < vector.length; i += 1) {
    const value = Math.exp(vector[i] - max)
    output[i] = value
    sum += value
  }
  for (let i = 0; i < output.length; i += 1) output[i] /= sum
  return output
}

/** Standardise then forward-propagate the network. */
export function scoreAslFeature(feature, model) {
  if (!feature || feature.length !== model.featureLength) return null
  const { mean, std, layers, classes } = model
  let activation = new Float32Array(feature.length)
  for (let i = 0; i < feature.length; i += 1) {
    activation[i] = (feature[i] - mean[i]) / std[i]
  }

  for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
    const layer = layers[layerIndex]
    const [inputs, outputs] = layer.weightsShape
    const next = new Float32Array(outputs)
    for (let o = 0; o < outputs; o += 1) {
      let sum = layer.biases[o]
      for (let i = 0; i < inputs; i += 1) sum += activation[i] * layer.weights[i * outputs + o]
      next[o] = sum
    }
    const isLast = layerIndex === layers.length - 1
    activation = isLast ? softmax(next) : relu(next)
  }

  const ranked = Array.from(activation, (confidence, index) => ({ letter: classes[index], confidence }))
    .sort((a, b) => b.confidence - a.confidence)
  return { ranked, top: ranked[0] }
}

/** Convenience wrapper: landmarks → ranked letter probabilities. */
export function predictAslLetters(landmarks, model) {
  if (!model) return null
  const feature = normaliseAslLandmarks(landmarks, { useZ: model.useZ })
  if (!feature) return null
  return scoreAslFeature(feature, model)
}
