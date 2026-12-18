const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

if (os.platform() !== 'darwin') {
    throw new Error('Bundled Processing runtime preparation currently supports macOS only')
}

const processingApp = process.env.ENTROPIC_PROCESSING_APP || '/Applications/Processing.app'
const appRoot = path.join(processingApp, 'Contents', 'app')
const sourceJdk = path.join(appRoot, 'resources', 'jdk')
const targetJdk = path.join(__dirname, '..', 'resources', 'jdk', 'mac')
const targetJars = path.join(__dirname, '..', 'resources', 'processing')
const marker = path.join(targetJars, '.entropic-runtime-source.json')

if (!fs.existsSync(path.join(sourceJdk, 'bin', 'java')) ||
    !fs.existsSync(path.join(sourceJdk, 'bin', 'javac'))) {
    throw new Error(`Processing JDK not found in ${processingApp}`)
}
const jdkRelease = fs.readFileSync(path.join(sourceJdk, 'release'), 'utf8')

const jars = fs.readdirSync(appRoot).filter(name => name.endsWith('.jar'))
if (!jars.some(name => /^core-\d/.test(name))) {
    throw new Error(`Processing core JAR not found in ${processingApp}`)
}

if (fs.existsSync(marker)) {
    const recorded = JSON.parse(fs.readFileSync(marker, 'utf8'))
    if (recorded.source === processingApp && (!recorded.jdkRelease || recorded.jdkRelease === jdkRelease) &&
        recorded.jars.length === jars.length &&
        recorded.jars.every(name => jars.includes(name) && fs.existsSync(path.join(targetJars, name))) &&
        fs.existsSync(path.join(targetJdk, 'bin', 'javac'))) {
        if (!recorded.jdkRelease) {
            fs.writeFileSync(marker, JSON.stringify({ source: processingApp, jdkRelease, jars }, null, 2))
        }
        console.log(`Using prepared Processing runtime from ${processingApp}`)
        process.exit(0)
    }
    throw new Error('Prepared runtime differs from the installed Processing app. Remove the generated resources and retry.')
}

if ((fs.existsSync(targetJdk) && fs.readdirSync(targetJdk).length > 0) ||
    (fs.existsSync(targetJars) && fs.readdirSync(targetJars).some(name => name.endsWith('.jar')))) {
    throw new Error('Existing runtime files have no source marker. Move them aside before preparing a new runtime.')
}

fs.mkdirSync(targetJdk, { recursive: true })
for (const name of ['bin', 'conf', 'legal', 'lib', 'NOTICE', 'release']) {
    fs.cpSync(path.join(sourceJdk, name), path.join(targetJdk, name), { recursive: true })
}
fs.mkdirSync(targetJars, { recursive: true })
for (const name of jars) {
    fs.copyFileSync(path.join(appRoot, name), path.join(targetJars, name))
}
fs.writeFileSync(marker, JSON.stringify({ source: processingApp, jdkRelease, jars }, null, 2))
console.log(`Prepared macOS runtime with ${jars.length} Processing JARs`)
