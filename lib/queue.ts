type QueueConfig = {
    maxConcurrency?: number
    threshold?: number
}

type QueueItem = {
    (): Promise<void>
}

export class Queue {
    items: QueueItem[] = []
    maxConcurrency = 10
    threshold = Infinity

    #isExecuting = false
    #startTimestamp: number
    #nConcurrency: number

    constructor ({ maxConcurrency, threshold }: QueueConfig) {
        if (maxConcurrency) this.maxConcurrency = maxConcurrency
        if (threshold) this.threshold = threshold
    }

    add (...items: QueueItem[]) {
        this.items.push(...items)
    }

    clear () {
        this.items.length = 0
    }

    async start () {
        if (this.#isExecuting) return
        this.#isExecuting = true
        this.#nConcurrency = 0
        await this.#run()
        this.#isExecuting = false
    }

    stop () {
        this.#isExecuting = false
    }

    async #run () {
        this.#startTimestamp = Date.now()
        while (this.#isExecuting && this.items.length) {
            await this.#concurrencyControl()
            if (this.#shouldStop()) {
                break
            }
            this.#runNext()
        }
        while (this.#nConcurrency > 0) {
            await this.#sleep(100)
        }
    }

    async #sleep (ms: number): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, ms))
    }

    #isThresholdExceeded () {
        const elapsedTime = Date.now() - this.#startTimestamp
        const isExceeded = elapsedTime > this.threshold
        return isExceeded
    }

    async #concurrencyControl () {
        while (!this.#isThresholdExceeded()) {
            if (this.#nConcurrency < this.maxConcurrency) return
            await this.#sleep(100)
        }
    }

    async #runNext () {
        const next = this.items.shift()
        if (next === undefined) return
        this.#nConcurrency++
        Promise.resolve(next()).then(() => {
            this.#nConcurrency--
        })
    }

    #shouldStop () {
        const isExecuting = this.#isExecuting
        const isThresholdExceeded = this.#isThresholdExceeded()
        return !isExecuting || isThresholdExceeded
    }
}