import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { linuxToWindows, windowsToLinux } from "./pathConverter";

// -----------------------------------------------------------------
// linuxToWindows
// -----------------------------------------------------------------

describe("linuxToWindows", () => {
    it("converts /mnt/c path to drive letter", () => {
        assert.equal(
            linuxToWindows("/mnt/c/Users/test/file.txt", "Ubuntu"),
            "C:\\Users\\test\\file.txt",
        );
    });

    it("converts /mnt path with different drive", () => {
        assert.equal(
            linuxToWindows("/mnt/d/Games/save.dat", "Ubuntu"),
            "D:\\Games\\save.dat",
        );
    });

    it("converts bare /mnt/<drive> without trailing slash", () => {
        assert.equal(
            linuxToWindows("/mnt/c", "Ubuntu"),
            "C:\\",
        );
    });

    it("converts pure Linux path to UNC", () => {
        assert.equal(
            linuxToWindows("/home/user/project", "Ubuntu"),
            "\\\\wsl.localhost\\Ubuntu\\home\\user\\project",
        );
    });

    it("converts pure Linux path with custom distro", () => {
        assert.equal(
            linuxToWindows("/etc/fstab", "Debian"),
            "\\\\wsl.localhost\\Debian\\etc\\fstab",
        );
    });

    it("throws on relative path", () => {
        assert.throws(
            () => linuxToWindows("relative/path", "Ubuntu"),
            { message: /Path must be absolute/ },
        );
    });
});

// -----------------------------------------------------------------
// windowsToLinux
// -----------------------------------------------------------------

describe("windowsToLinux", () => {
    it("converts drive letter to /mnt path", () => {
        assert.equal(
            windowsToLinux("C:\\Users\\test\\file.txt"),
            "/mnt/c/Users/test/file.txt",
        );
    });

    it("converts different drive letter", () => {
        assert.equal(
            windowsToLinux("D:\\Games\\save.dat"),
            "/mnt/d/Games/save.dat",
        );
    });

    it("converts bare UNC to Linux path", () => {
        assert.equal(
            windowsToLinux("\\\\wsl.localhost\\Ubuntu\\home\\user\\file.pdf"),
            "/home/user/file.pdf",
        );
    });

    it("converts bare UNC with custom distro", () => {
        assert.equal(
            windowsToLinux("\\\\wsl.localhost\\Debian\\etc\\hosts"),
            "/etc/hosts",
        );
    });

    it("converts wsl$ UNC variant", () => {
        assert.equal(
            windowsToLinux("\\\\wsl$\\Ubuntu\\home\\user\\file.pdf"),
            "/home/user/file.pdf",
        );
    });

    it("converts verbatim drive path", () => {
        assert.equal(
            windowsToLinux("\\\\?\\C:\\Users\\test\\file.txt"),
            "/mnt/c/Users/test/file.txt",
        );
    });

    it("converts verbatim UNC wsl.localhost path", () => {
        assert.equal(
            windowsToLinux("\\\\?\\UNC\\wsl.localhost\\Ubuntu\\home\\user\\file"),
            "/home/user/file",
        );
    });

    it("throws on unrecognised path", () => {
        assert.throws(
            () => windowsToLinux("not_a_valid_path"),
            { message: /Unrecognised Windows path format/ },
        );
    });

    it("throws on network UNC path", () => {
        assert.throws(
            () => windowsToLinux("\\\\server\\share\\file.txt"),
            { message: /Network UNC paths are not supported/ },
        );
    });
});

// -----------------------------------------------------------------
// Roundtrip
// -----------------------------------------------------------------

describe("roundtrip", () => {
    it("/mnt path roundtrips through Windows and back", () => {
        const original = "/mnt/c/Users/test/file.txt";
        const windows = linuxToWindows(original, "Ubuntu");
        const back = windowsToLinux(windows);
        assert.equal(back, original);
    });

    it("UNC path roundtrips through Linux and back", () => {
        const original = "\\\\wsl.localhost\\Ubuntu\\home\\user\\project";
        const linux = windowsToLinux(original);
        const back = linuxToWindows(linux, "Ubuntu");
        assert.equal(back, original);
    });
});
