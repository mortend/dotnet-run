const fs = require("fs")
const os = require("os")
const path = require("path")
const which = require("which")
const { spawn, spawnSync } = require("child_process")
const readlineSync = require("readline-sync")

function getDotNetPath() {
    const candidates = which.sync("dotnet", {
        all: true,
        nothrow: true
    }) || []

    if (process.env.DOTNET_ROOT)
        candidates.push(path.join(process.env.DOTNET_ROOT, process.platform === "win32" ? "dotnet.exe" : "dotnet"))

    if (process.platform === "win32") {
        // %LOCALAPPDATA%\Microsoft\dotnet\dotnet.exe
        const localappdata = process.env.LOCALAPPDATA
        if (localappdata)
            candidates.push(path.join(localappdata, "Microsoft", "dotnet", "dotnet.exe"))
    } else {
        // ~/.dotnet/dotnet
        const homedir = os.homedir()
        const dotnetHome = path.join(homedir, ".dotnet")
        candidates.push(path.join(dotnetHome, "dotnet"))
    }

    for (const dotnet of new Set(candidates)) {
        if (!fs.existsSync(dotnet))
            continue

        const result = spawnSync(dotnet, ["--list-runtimes"], { encoding: "utf8" })
        if (!result.error && result.status === 0 &&
            /^Microsoft\.NETCore\.App 10\.\d+\.\d+\s/m.test(result.stdout))
            return dotnet
    }
}

function installDotNet() {
    // https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-install-script
    return new Promise(resolve => {
        if (process.platform === "win32") {
            const ps = spawn("powershell.exe", [
                "-NoProfile", "-ExecutionPolicy", "unrestricted", "-Command",
                "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; &([scriptblock]::Create((Invoke-WebRequest -UseBasicParsing 'https://dot.net/v1/dotnet-install.ps1').Content)) -Channel 10.0 -Runtime dotnet"
            ])
            ps.stdout.on("data", data => console.log(data.toString()))
            ps.stderr.on("data", data => console.error(data.toString()))
            ps.on("error", () => resolve(127))
            ps.on("exit", code => resolve(code === null ? 1 : code))
            ps.stdin.end()
        } else {
            const bash = spawn("bash", [
                "-c", "set -o pipefail; curl -fsSL https://dot.net/v1/dotnet-install.sh | bash /dev/stdin --channel 10.0 --runtime dotnet"
            ])
            bash.stdout.on("data", data => console.log(data.toString()))
            bash.stderr.on("data", data => console.error(data.toString()))
            bash.on("error", () => resolve(127))
            bash.on("exit", code => resolve(code === null ? 1 : code))
            bash.stdin.end()
        }
    })
}

function suggestSolutions() {
    console.log("\n.NET 10 runtime is required.")
    console.log("Possible solutions:\n")

    if (process.platform === "darwin") {
        console.log("* Install .NET Runtime using Homebrew:\n")
        console.log("    brew install --cask dotnet-runtime\n")
    } else if (process.platform === "win32") {
        console.log("* Install .NET Runtime using Chocolatey:\n")
        console.log("    choco install dotnet-10.0-runtime\n")
    } else {
        console.log("* Install .NET Runtime using your package manager (Ubuntu):\n")
        console.log("    sudo apt-get install -y dotnet-runtime-10.0\n")
    }

    console.log("* Get .NET Runtime from Microsoft:\n")
    console.log("    https://dotnet.microsoft.com/download/dotnet/10.0\n")
}

module.exports = (filename, args) => {
    if (!args)
        args = []

    return new Promise(resolve => {
        const dotnet = getDotNetPath()

        if (dotnet) {
            if (filename)
                args.unshift(filename)

            spawn(dotnet, args, { stdio: "inherit" })
                .on("error", () => resolve(127))
                .on("exit", code => resolve(code === null ? 1 : code))
        } else {
            console.error("fatal: The .NET 10 runtime was not found")

            if (!process.stdout.isTTY ||
                !readlineSync.keyInYN("\nDo you want to install .NET 10 now?")) {
                suggestSolutions()
                resolve(0x7f)
                return
            }

            installDotNet().then(result => {
                console.log("\n.NET installer completed:", result)

                if (result !== 0) {
                    suggestSolutions()
                    resolve(result)
                    return
                }

                const dotnet2 = getDotNetPath()

                if (dotnet2) {
                    if (filename)
                        args.unshift(filename)

                    spawn(dotnet2, args, { stdio: "inherit" })
                        .on("error", () => resolve(127))
                        .on("exit", code => resolve(code === null ? 1 : code))
                } else {
                    suggestSolutions()
                    resolve(0x7e)
                }
            })
        }
    })
}

module.exports.getDotNetPath = getDotNetPath
module.exports.installDotNet = installDotNet
