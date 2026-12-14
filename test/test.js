const run = require("..")
const path = require("path")
const filename = path.join(__dirname, "net10.0", "test.dll")
run(filename).then(process.exit)
