const { getDotNetPath, installDotNet } = require(".")
const readlineSync = require("readline-sync")

const dotnet = getDotNetPath()

if (dotnet) {
    console.log(".NET 10 detected:", dotnet)
    return 0
}

console.error("The .NET 10 runtime was not found.")

if (!process.stdout.isTTY ||
    !readlineSync.keyInYN("\nDo you want to install .NET 10 now?")) {
    return 0
}

installDotNet().then(process.exit)
