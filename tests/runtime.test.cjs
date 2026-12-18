const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')
const typescript = require('typescript')

const processingApp = '/Applications/Processing.app/Contents/app'
const hasProcessing = process.platform === 'darwin' && fs.existsSync(path.join(processingApp, 'resources/jdk/bin/javac'))
const packagedResources = path.join(__dirname, '../release/mac-arm64/Entropic.app/Contents/Resources')
const hasPackagedRuntime = fs.existsSync(path.join(packagedResources, 'jdk/mac/bin/javac'))

async function verifyRuntime(packaged) {
    const documents = fs.mkdtempSync(path.join(os.tmpdir(), 'entropic-runtime-test-'))
    const handlers = new Map()
    const output = []
    const app = {
        isPackaged: packaged,
        getPath: () => documents,
        on: () => {},
        whenReady: () => new Promise(() => {}),
    }
    const source = fs.readFileSync(path.join(__dirname, '../electron/main.ts'), 'utf8')
    const javascript = typescript.transpileModule(source, {
        compilerOptions: { target: typescript.ScriptTarget.ES2020, module: typescript.ModuleKind.CommonJS },
    }).outputText
    const context = {
        require: (name) => {
            if (name === 'electron') return { app, ipcMain: { handle: (channel, callback) => handlers.set(channel, callback) } }
            if (name === 'serialport') return { SerialPort: { list: async () => [] } }
            return require(name)
        },
        process: { env: {}, platform: process.platform, resourcesPath: packagedResources },
        __dirname: path.join(documents, 'dist-electron'),
        console,
        Buffer,
        setTimeout,
    }
    const runtimeContext = {
        ...context,
        recordOutput: (data) => output.push(data),
    }
    vm.runInNewContext(`${javascript}\nwin = { isDestroyed: () => false, webContents: { send: (_, data) => globalThis.recordOutput(data) } }; globalThis.getDefaultCode = () => DEFAULT_CODE`, runtimeContext)
    const names = []

    async function runAndWait(code, marker) {
        output.length = 0
        const name = `Smoke${Date.now()}${names.length}`
        names.push(name)
        const result = await handlers.get('run-sketch')({}, code, name)
        assert.equal(result.success, true, JSON.stringify(result))
        const deadline = Date.now() + 10000
        while (Date.now() < deadline && !output.some(item => item.data.includes('Sketch finished'))) {
            await new Promise(resolve => setTimeout(resolve, 100))
        }
        const messages = output.map(item => item.data).join('\n')
        assert.match(messages, new RegExp(marker), messages)
        assert.match(messages, /Sketch finished/, messages)
    }

    try {
        const defaultCode = runtimeContext.getDefaultCode().replace(/\n}\s*$/, '\n  if (frameCount > 2) { println("ENTROPIC_SMOKE_OK"); exit(); }\n}')
        await runAndWait(defaultCode, 'ENTROPIC_SMOKE_OK')
        assert.ok(output.some(item => item.data.includes(packaged ? 'Using bundled Processing runtime' : 'Using system Processing')))
        const readme = fs.readFileSync(path.join(__dirname, '../README.md'), 'utf8')
        const example = readme.match(/```processing\n([\s\S]*?)```/)
        assert.ok(example)
        const readmeCode = example[1].replace(/\n}\s*$/, '\n  if (frameCount > 2) { println("README_SMOKE_OK"); exit(); }\n}')
        await runAndWait(readmeCode, 'README_SMOKE_OK')

        output.length = 0
        const runningName = `Smoke${Date.now()}${names.length}`
        names.push(runningName)
        const runningCode = 'void setup() { size(180, 180); println("RUNNING_SMOKE"); }\nvoid draw() { background(0); }'
        assert.equal((await handlers.get('run-sketch')({}, runningCode, runningName)).success, true)
        const startDeadline = Date.now() + 10000
        while (Date.now() < startDeadline && !output.some(item => item.data.includes('RUNNING_SMOKE'))) {
            await new Promise(resolve => setTimeout(resolve, 100))
        }
        assert.ok(output.some(item => item.data.includes('RUNNING_SMOKE')), output.map(item => item.data).join('\n'))
        assert.equal((await handlers.get('stop-sketch')({})).stopped, true)
        const stopDeadline = Date.now() + 5000
        while (Date.now() < stopDeadline && !output.some(item => item.data.includes('Sketch exited'))) {
            await new Promise(resolve => setTimeout(resolve, 100))
        }
        assert.ok(output.some(item => item.data.includes('Sketch exited')), output.map(item => item.data).join('\n'))
    } finally {
        await handlers.get('stop-sketch')({})
        fs.rmSync(documents, { recursive: true, force: true })
        for (const name of names) {
            fs.rmSync(path.join(os.tmpdir(), 'processing-studio', name), { recursive: true, force: true })
        }
    }
}

test('default and README sketches run with system Processing', { skip: !hasProcessing }, () => verifyRuntime(false))
test('default and README sketches run with bundled Processing', { skip: !hasPackagedRuntime }, () => verifyRuntime(true))
