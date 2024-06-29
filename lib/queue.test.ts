import test from 'ava'
import {Queue} from './queue'

const sleep = async (ms: number) => {
    await new Promise(resolve => setTimeout(resolve, ms))
}

test('Queue respects FIFO', async (t) => {
    const order = []
    const queue = new Queue({ maxConcurrency: 3 })
    for (let i=1; i<10; i++) {
        queue.add(async () => {
            order.push(i)
            await sleep(50)
        })
    }

    await queue.start()

    t.deepEqual(order, [1,2,3,4,5,6,7,8,9])
})

test('Queue.stop will prevent new requests from starting', async (t) => {
    const order = []
    const queue = new Queue({ maxConcurrency: 3 })
    for (let i=1; i<10; i++) {
        queue.add(async() => {
            order.push(i)
            if (i === 4) queue.stop()
            await sleep(50)
        })
    }

    await queue.start()
    
    t.deepEqual(order, [1,2,3,4])
})

test('Can add items to queue while processing', async (t) => {
    const order = []
    const queue = new Queue({ maxConcurrency: 3 })
    const itemFactory = (i) => async () => {
        order.push(i)
        if (i < 10) queue.add(itemFactory(i + 10))
        await sleep(50)
    }
    for (let i=0; i<10; i++) {
        queue.add(itemFactory(i))
    }

    await queue.start()

    t.deepEqual(order, [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19])
})

test('Queue will not start new requests when threshold is exceeded', async (t) => {
    const order = []
    const queue = new Queue({ maxConcurrency: 4, threshold: 49 })
    for (let i=1; i<10; i++) {
        queue.add(async () => {
            order.push(i)
            await sleep(50)
        })
    }

    await queue.start()

    t.deepEqual(order, [1,2,3,4])
})