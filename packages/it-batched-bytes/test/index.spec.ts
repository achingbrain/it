import { expect } from 'aegir/chai'
import all from 'it-all'
import batch from '../src/index.ts'

describe('it-batched-bytes', () => {
  it('should batch up entries', () => {
    const values = [
      Uint8Array.of(0),
      Uint8Array.of(1),
      Uint8Array.of(2),
      Uint8Array.of(3),
      Uint8Array.of(4)
    ]
    const batchSize = 2
    const gen = batch(values, { size: batchSize })
    expect(gen[Symbol.iterator]).to.be.ok()

    const res = all(gen)
    expect(res).to.deep.equal([Uint8Array.of(0, 1), Uint8Array.of(2, 3), Uint8Array.of(4)])
  })

  it('should batch up an async iterator of entries', async () => {
    const values = async function * (): AsyncGenerator<Uint8Array> {
      yield Uint8Array.of(0)
      yield Uint8Array.of(1)
      yield Uint8Array.of(2)
      yield Uint8Array.of(3)
      yield Uint8Array.of(4)
    }
    const batchSize = 2
    const gen = batch(values(), { size: batchSize })
    expect(gen[Symbol.asyncIterator]).to.be.ok()

    const res = await all(gen)
    expect(res).to.deep.equal([Uint8Array.of(0, 1), Uint8Array.of(2, 3), Uint8Array.of(4)])
  })

  it('should drain all full batches from a large input', () => {
    const bytes = Uint8Array.of(0, 1, 2, 3, 4, 5, 6)
    const result = all(batch([bytes], { size: 2 }))

    expect(result).to.deep.equal([bytes.slice(0, 2), bytes.slice(2, 4), bytes.slice(4, 6), bytes.slice(6)])
  })

  it('should preserve the final batch when an async source finishes between reads', async () => {
    const chunks = [Uint8Array.of(0, 1), Uint8Array.of(2, 3), Uint8Array.of(4, 5)]
    const source = async function * (): AsyncGenerator<Uint8Array> {
      yield chunks[0]
      yield chunks[1]
      yield chunks[2]
    }

    expect(await all(batch(source(), { size: 2 }))).to.deep.equal(chunks)
  })

  it('should batch up entries without batch size', () => {
    const values = [
      Uint8Array.of(0),
      Uint8Array.of(1),
      Uint8Array.of(2),
      Uint8Array.of(3),
      Uint8Array.of(4)
    ]
    const res = all(batch(values))

    expect(res).to.deep.equal([Uint8Array.of(0, 1, 2, 3, 4)])
  })

  it('should batch up entries with negative batch size', () => {
    const values = [
      Uint8Array.of(0),
      Uint8Array.of(1),
      Uint8Array.of(2),
      Uint8Array.of(3),
      Uint8Array.of(4)
    ]
    const batchSize = -1
    const res = all(batch(values, { size: batchSize }))

    expect(res).to.deep.equal([Uint8Array.of(0, 1, 2, 3, 4)])
  })

  it('should batch up entries with zero batch size', () => {
    const values = [
      Uint8Array.of(0),
      Uint8Array.of(1),
      Uint8Array.of(2),
      Uint8Array.of(3),
      Uint8Array.of(4)
    ]
    const batchSize = 0
    const res = all(batch(values, { size: batchSize }))

    expect(res).to.deep.equal([Uint8Array.of(0, 1, 2, 3, 4)])
  })

  it('should batch up entries with string batch size', () => {
    const values = [
      Uint8Array.of(0),
      Uint8Array.of(1),
      Uint8Array.of(2),
      Uint8Array.of(3),
      Uint8Array.of(4)
    ]
    const batchSize = '2'
    // @ts-expect-error batchSize type is incorrect
    const res = all(batch(values, { size: batchSize }))

    expect(res).to.deep.equal([Uint8Array.of(0, 1), Uint8Array.of(2, 3), Uint8Array.of(4)])
  })

  it('should throw when batching up entries with non-integer batch size', () => {
    const values = [
      Uint8Array.of(0),
      Uint8Array.of(1),
      Uint8Array.of(2),
      Uint8Array.of(3),
      Uint8Array.of(4)
    ]
    const batchSize = 2.5

    expect(() => all(batch(values, { size: batchSize }))).to.throw('Batch size must be an integer')
  })

  it('should accept objects as values and allow serializing them', () => {
    const values = [
      { bytes: Uint8Array.of(0) },
      { bytes: Uint8Array.of(1) },
      { bytes: Uint8Array.of(2) },
      { bytes: Uint8Array.of(3) },
      { bytes: Uint8Array.of(4) }
    ]
    const batchSize = 3
    const res = all(batch(values, {
      size: batchSize,
      serialize: (obj, list) => { list.append(obj.bytes) }
    }))

    expect(res).to.deep.equal([Uint8Array.of(0, 1, 2), Uint8Array.of(3, 4)])
  })
})
