/**
 * Pure TypeScript WSL ↔ Windows path conversion.
 *
 * Supported conversions:
 *
 *   Linux → Windows:
 *     /mnt/<drive>/...         →  <DRIVE>:\...
 *     /home/user/...           →  \\wsl.localhost\<distro>\home\user\...
 *
 *   Windows → Linux:
 *     <DRIVE>:\...             →  /mnt/<drive>/...
 *     \\?\<DRIVE>:\...        →  /mnt/<drive>/...
 *     \\wsl.localhost\d\...   →  /...
 *     \\wsl$\d\...            →  /...
 *     \\?\UNC\wsl.localhost\d\... → /...
 */

/**
 * Convert a Linux/WSL path to a Windows path.
 *
 * Mounted drive paths (`/mnt/c/...`) become `C:\...`.
 * All other absolute paths become `\\wsl.localhost\<distro>\...`.
 */
export function linuxToWindows(linuxPath: string, distro: string): string {
    if (!linuxPath.startsWith("/")) {
        throw new Error(`Path must be absolute (start with /): ${linuxPath}`);
    }

    // /mnt/<drive> or /mnt/<drive>/...
    const mntMatch = linuxPath.match(/^\/mnt\/([a-zA-Z])(\/.*)?$/);
    if (mntMatch) {
        const drive = mntMatch[1]!.toUpperCase();
        const rest = (mntMatch[2] ?? "").replace(/\//g, "\\");
        return `${drive}:${rest || "\\"}`;
    }

    // Pure Linux path — construct UNC path.
    const winTail = linuxPath.replace(/\//g, "\\");
    return `\\\\wsl.localhost\\${distro}${winTail}`;
}

/**
 * Convert a Windows path to a Linux/WSL path.
 *
 * Handles drive-letter paths, UNC `\\wsl.localhost\...` (and `\\wsl$\...`),
 * and verbatim `\\?\...` paths.
 *
 * @throws {Error} If the path format is not recognised.
 */
export function windowsToLinux(windowsPath: string): string {
    // Normalise all backslashes to forward slashes for uniform matching.
    const n = windowsPath.replace(/\\/g, "/");

    // \\?\<DRIVE>:\... (verbatim drive)
    const verbatimDrive = n.match(/^\/\/\?\/([a-zA-Z]):\/(.*)?$/);
    if (verbatimDrive) {
        const drive = verbatimDrive[1]!.toLowerCase();
        const rest = verbatimDrive[2] ?? "";
        return `/mnt/${drive}/${rest}`;
    }

    // \\?\UNC\wsl.localhost\<distro>\... or \\?\UNC\wsl$\<distro>\...
    const verbatimUnc = n.match(
        /^\/\/\?\/UNC\/(wsl\.localhost|wsl\$)\/[^/]+(\/.*)?$/i,
    );
    if (verbatimUnc) {
        return verbatimUnc[2] || "/";
    }

    // \\wsl.localhost\<distro>\... or \\wsl$\<distro>\...
    const unc = n.match(/^\/\/(wsl\.localhost|wsl\$)\/[^/]+(\/.*)?$/i);
    if (unc) {
        return unc[2] || "/";
    }

    // <DRIVE>:\...
    const drive = n.match(/^([a-zA-Z]):\/(.*)?$/);
    if (drive) {
        const letter = drive[1]!.toLowerCase();
        const rest = drive[2] ?? "";
        return `/mnt/${letter}/${rest}`;
    }

    // \\server\share\... — regular network UNC (not WSL)
    if (/^\/\/[^/]+\//.test(n)) {
        throw new Error(
            `Network UNC paths are not supported: ${windowsPath}`,
        );
    }

    throw new Error(`Unrecognised Windows path format: ${windowsPath}`);
}
