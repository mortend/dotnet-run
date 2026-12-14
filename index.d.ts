/** Run a dotnet assembly */
declare function run(filename: string | undefined, args?: string[]): Promise<number>

/** Sub functions */
declare namespace run {
    /** Get a full path to a 'dotnet' command with the .NET 10 runtime, or undefined */
    function getDotNetPath(): string | undefined

    /** Install the .NET 10 runtime with the dotnet install script */
    function installDotNet(): Promise<number>
}

export = run
