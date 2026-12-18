const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')
const typescript = require('typescript')

function createTestApp() {
    const documents = fs.mkdtempSync(path.join(os.tmpdir(), 'entropic-bin-test-'))
    const handlers = new Map()
    const app = {
        isPackaged: false,
        getPath: () => documents,
        on: () => {},
        whenReady: () => new Promise(() => {}),
    }
    const electron = {
        app,
        ipcMain: { handle: (name, callback) => handlers.set(name, callback) },
    }
    const source = fs.readFileSync(path.join(__dirname, '../electron/main.ts'), 'utf8')
    const javascript = typescript.transpileModule(source, {
        compilerOptions: { target: typescript.ScriptTarget.ES2020, module: typescript.ModuleKind.CommonJS },
    }).outputText
    const context = {
        require: (name) => {
            if (name === 'electron') return electron
            if (name === 'serialport') return { SerialPort: { list: async () => [] } }
            return require(name)
        },
        process: { env: {}, platform: process.platform },
        __dirname: path.join(__dirname, '../dist-electron'),
        console,
        Buffer,
        setTimeout,
    }
    vm.runInNewContext(`${javascript}\nglobalThis.cleanExpiredBinItemsForTest = cleanExpiredBinItems`, context)
    return {
        documents,
        handlers,
        cleanExpiredBinItems: context.cleanExpiredBinItemsForTest,
        sketchbook: path.join(documents, 'Entropic', 'sketches'),
        bin: path.join(documents, 'Entropic', '.bin'),
        close: () => fs.rmSync(documents, { recursive: true, force: true }),
        invoke: (name, ...args) => handlers.get(name)({}, ...args),
    }
}

test('deleted variants keep distinct contents and restore without overwriting', async () => {
    const app = createTestApp()
    try {
        assert.equal((await app.invoke('create-sketch', 'Example')).success, true)
        const first = await app.invoke('stage-variant', 'Example')
        assert.equal(first.success, true)
        assert.equal((await app.invoke('save-variant', 'Example', first.variant.id, 'first')).success, true)
        assert.equal((await app.invoke('delete-variant', 'Example', first.variant.id)).success, true)

        const second = await app.invoke('stage-variant', 'Example')
        assert.equal(second.success, true)
        assert.notEqual(second.variant.id, first.variant.id)
        assert.equal((await app.invoke('save-variant', 'Example', second.variant.id, 'second')).success, true)
        assert.equal((await app.invoke('delete-variant', 'Example', second.variant.id)).success, true)

        const items = (await app.invoke('get-bin-items')).items
        assert.equal(items.length, 2)
        assert.notEqual(items[0].id, items[1].id)
        assert.equal(fs.readFileSync(path.join(app.bin, items[0].storedName), 'utf8'), 'first')
        assert.equal(fs.readFileSync(path.join(app.bin, items[1].storedName), 'utf8'), 'second')

        assert.equal((await app.invoke('restore-bin-item', items[0].id, 'variant')).success, true)
        assert.equal((await app.invoke('restore-bin-item', items[1].id, 'variant')).success, true)
        assert.equal((await app.invoke('load-variant', 'Example', first.variant.id)).code, 'first')
        assert.equal((await app.invoke('load-variant', 'Example', second.variant.id)).code, 'second')
    } finally {
        app.close()
    }
})

test('deleting a sketch twice preserves both copies in the bin', async () => {
    const app = createTestApp()
    try {
        for (const content of ['first', 'second']) {
            assert.equal((await app.invoke('create-sketch', 'Example')).success, true)
            assert.equal((await app.invoke('save-sketch', 'Example', content)).success, true)
            assert.equal((await app.invoke('delete-sketch', 'Example')).success, true)
        }
        const items = (await app.invoke('get-bin-items')).items
        assert.equal(items.length, 2)
        assert.notEqual(items[0].id, items[1].id)
        assert.equal(fs.readFileSync(path.join(app.bin, items[0].storedName, 'Example.pde'), 'utf8'), 'first')
        assert.equal(fs.readFileSync(path.join(app.bin, items[1].storedName, 'Example.pde'), 'utf8'), 'second')
        assert.equal((await app.invoke('restore-bin-item', items[0].id, 'sketch')).success, true)
        assert.equal((await app.invoke('restore-bin-item', items[1].id, 'sketch')).success, false)
        assert.equal(fs.readFileSync(path.join(app.bin, items[1].storedName, 'Example.pde'), 'utf8'), 'second')
    } finally {
        app.close()
    }
})

test('expiry cleanup removes a legacy variant file and retains a recent item', async () => {
    const app = createTestApp()
    try {
        fs.mkdirSync(app.bin, { recursive: true })
        const expiredPath = path.join(app.bin, 'Example_v1.pde')
        const recentPath = path.join(app.bin, 'Recent')
        fs.writeFileSync(expiredPath, 'expired')
        fs.mkdirSync(recentPath)
        const items = [
            { id: 'v1', type: 'variant', sketchId: 'Example', name: 'old', deletedAt: Date.now() - 31 * 86400000 },
            { id: 'Recent', type: 'sketch', name: 'Recent', deletedAt: Date.now() },
        ]
        fs.writeFileSync(path.join(app.bin, 'metadata.json'), JSON.stringify({ items }))
        app.cleanExpiredBinItems()
        assert.equal(fs.existsSync(expiredPath), false)
        assert.equal(fs.existsSync(recentPath), true)
        assert.equal((await app.invoke('get-bin-items')).items.length, 1)
    } finally {
        app.close()
    }
})

test('invalid bin metadata is reported without replacing the file', async () => {
    const app = createTestApp()
    try {
        fs.mkdirSync(app.bin, { recursive: true })
        const metadataPath = path.join(app.bin, 'metadata.json')
        fs.writeFileSync(metadataPath, '{broken')
        const result = await app.invoke('get-bin-items')
        assert.equal(result.success, false)
        assert.equal(fs.readFileSync(metadataPath, 'utf8'), '{broken')
    } finally {
        app.close()
    }
})

test('a legacy variant can still be restored', async () => {
    const app = createTestApp()
    try {
        assert.equal((await app.invoke('create-sketch', 'Example')).success, true)
        fs.mkdirSync(app.bin, { recursive: true })
        fs.writeFileSync(path.join(app.bin, 'Example_v1.pde'), 'legacy code')
        fs.writeFileSync(path.join(app.bin, 'metadata.json'), JSON.stringify({
            items: [{ id: 'v1', type: 'variant', sketchId: 'Example', name: 'Old stash', deletedAt: Date.now() }],
        }))
        assert.equal((await app.invoke('restore-bin-item', 'v1', 'variant')).success, true)
        assert.equal((await app.invoke('load-variant', 'Example', 'v1')).code, 'legacy code')
        assert.equal((await app.invoke('get-bin-items')).items.length, 0)
    } finally {
        app.close()
    }
})
