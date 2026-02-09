import * as vscode from "vscode";
import { linuxToWindows, windowsToLinux } from "./pathConverter";

export function activate(context: vscode.ExtensionContext): void {
    const log = vscode.window.createOutputChannel("WSL Path LM Tools");
    context.subscriptions.push(log);

    log.appendLine(`Extension activated`);
    log.appendLine(`  remoteName = "${vscode.env.remoteName ?? ""}"`);

    const distro = process.env["WSL_DISTRO_NAME"];
    const isWsl = vscode.env.remoteName === "wsl" && distro !== undefined;

    if (isWsl) {
        log.appendLine(`  WSL_DISTRO_NAME = "${distro}"`);
        log.appendLine(`  Registering path conversion tools`);
    } else {
        log.appendLine(`  Not in WSL — path tools will not be registered`);
    }

    context.subscriptions.push(
        vscode.commands.registerCommand("wsl-path-lm-tools.showStatus", () => {
            const lines = [
                `WSL Path LM Tools v${context.extension.packageJSON.version as string}`,
                `remoteName: ${vscode.env.remoteName ?? "(none)"}`,
                `WSL_DISTRO_NAME: ${distro ?? "(unset)"}`,
                `Tools registered: ${isWsl ? "yes" : "no"}`,
            ];
            log.appendLine(`\n--- Status ---`);
            for (const line of lines) {
                log.appendLine(`  ${line}`);
            }
            log.show();
        }),
    );

    if (!isWsl) {
        return;
    }

    context.subscriptions.push(
        vscode.lm.registerTool(
            "linux_path_to_windows",
            new LinuxToWindowsTool(distro),
        ),
        vscode.lm.registerTool(
            "windows_path_to_linux",
            new WindowsToLinuxTool(),
        ),
    );
}

// ------------------------------------------------------------------
// Tool implementations
// ------------------------------------------------------------------

interface IPathInput {
    path: string;
}

class LinuxToWindowsTool implements vscode.LanguageModelTool<IPathInput> {
    constructor(private readonly distro: string) {}

    async invoke(
        options: vscode.LanguageModelToolInvocationOptions<IPathInput>,
        _token: vscode.CancellationToken,
    ): Promise<vscode.LanguageModelToolResult> {
        try {
            const result = linuxToWindows(options.input.path, this.distro);
            return new vscode.LanguageModelToolResult([
                new vscode.LanguageModelTextPart(result),
            ]);
        } catch (e) {
            return new vscode.LanguageModelToolResult([
                new vscode.LanguageModelTextPart(
                    `Error: ${(e as Error).message}`,
                ),
            ]);
        }
    }
}

class WindowsToLinuxTool implements vscode.LanguageModelTool<IPathInput> {
    async invoke(
        options: vscode.LanguageModelToolInvocationOptions<IPathInput>,
        _token: vscode.CancellationToken,
    ): Promise<vscode.LanguageModelToolResult> {
        try {
            const result = windowsToLinux(options.input.path);
            return new vscode.LanguageModelToolResult([
                new vscode.LanguageModelTextPart(result),
            ]);
        } catch (e) {
            return new vscode.LanguageModelToolResult([
                new vscode.LanguageModelTextPart(
                    `Error: ${(e as Error).message}`,
                ),
            ]);
        }
    }
}

export function deactivate(): void {}
