// Copyright (c) 2026 Fair
// SPDX-License-Identifier: AGPL-3.0

import * as vscode from 'vscode';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as cp from 'child_process';
import { t } from '../i18n';
import { getProjectSourceFiles, resolveIncludeUri } from '../include-graph';

interface ParsedEngineError {
    /** Godot 报告的错误消息（SHADER ERROR 行之后的文字） */
    message: string;
    /** 行号（1 起）；-1 表示引擎没有给出定位信息 */
    line: number;
    /** 所属文件（res:// 相对路径，扁平化后）。当前文件时为 undefined */
    file?: string;
}

interface StagedIncludeFile {
    /** 真实工作区 URI */
    uri: vscode.Uri;
    /** 该文件的原始行（用于定位诊断范围） */
    lines: string[];
}

interface StagedProject {
    /** 临时项目目录 */
    dir: string;
    /** 扁平化后的 include 文件名（res:// 相对）→ 真实文件信息 */
    flatToReal: Map<string, StagedIncludeFile>;
}

function runCapture(cmd: string, args: string[], timeoutMs: number): Promise<{ code: number; stdout: string }> {
    return new Promise((resolve) => {
        let out = '';
        let done = false;
        const finish = (code: number) => {
            if (done) return;
            done = true;
            resolve({ code, stdout: out });
        };
        let child: cp.ChildProcess;
        let timer: NodeJS.Timeout | undefined;
        try {
            child = cp.spawn(cmd, args, { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
        } catch (err) {
            finish(-1);
            return;
        }
        timer = setTimeout(() => {
            try { child.kill('SIGKILL'); } catch { /* ignore */ }
            finish(-2);
        }, timeoutMs);
        if (typeof timer.unref === 'function') timer.unref();
        const clearTimer = () => {
            if (timer) clearTimeout(timer);
        };
        child.stdout?.on('data', (d) => { out += d.toString(); });
        child.stderr?.on('data', (d) => { out += d.toString(); });
        child.on('error', () => { clearTimer(); finish(-1); });
        child.on('close', (code) => { clearTimer(); finish(code ?? -1); });
    });
}

/** 在 PATH 里找某个可执行文件 */
function whichBinary(name: string): string | null {
    const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
    const names = process.platform === 'win32' ? [`${name}.exe`, name] : [name];
    for (const dir of dirs) {
        for (const n of names) {
            const candidate = path.join(dir, n);
            try {
                fs.accessSync(candidate, fs.constants.X_OK);
                return candidate;
            } catch { /* not found */ }
        }
    }
    return null;
}

/** 用户配置 / 环境变量 / PATH / 常见安装位置，依次解析 Godot 可执行文件 */
async function detectGodotBinary(configured: string): Promise<{ binary: string; from: string } | null> {
    if (configured) {
        if (fs.existsSync(configured)) {
            return { binary: configured, from: 'config' };
        }
        // 用户显式配置了路径却找不到 → 直接报错，不要静默换别的
        return null;
    }

    const envBin = process.env.GODOT_BIN;
    if (envBin && fs.existsSync(envBin)) {
        return { binary: envBin, from: 'GODOT_BIN' };
    }

    const onPath = whichBinary('godot4') || whichBinary('godot');
    if (onPath) return { binary: onPath, from: 'PATH' };

    if (process.platform === 'darwin') {
        const macApps = '/Applications';
        try {
            for (const entry of fs.readdirSync(macApps)) {
                if (!/^Godot.*\.app$/i.test(entry)) continue;
                const binary = path.join(macApps, entry, 'Contents', 'MacOS', 'Godot');
                if (fs.existsSync(binary)) return { binary, from: '/Applications' };
            }
        } catch { /* ignore */ }
    }
    if (process.platform === 'linux') {
        const linuxApps = '/usr/local/bin/godot4';
        if (fs.existsSync(linuxApps)) return { binary: linuxApps, from: '/usr/local/bin' };
    }
    return null;
}

/** 用 `godot --version` 验证二进制可用（缓存结果） */
const versionCache = new Map<string, { ok: boolean; version: string }>();
async function probeGodot(binary: string): Promise<{ ok: boolean; version: string }> {
    const cached = versionCache.get(binary);
    if (cached) return cached;
    const res = await runCapture(binary, ['--version'], 15000);
    const version = (res.stdout || '').trim().split('\n')[0] || '';
    const ok = res.code === 0 && version.length > 0;
    const entry = { ok, version: ok ? version : '' };
    versionCache.set(binary, entry);
    return entry;
}

/**
 * 把当前 .gdshader（含未保存改动）与所有 #include 文件复制到临时工程，
 * include 行改写为扁平化的相对路径，使引擎能按 res:// 加载。
 * 返回 null 表示当前文件不可作为验证目标。
 */
function stageProject(document: vscode.TextDocument, tmpDir: string): StagedProject | null {
    if (/\.gdshaderinc$/i.test(document.uri.path)) return null;

    // 扁平化映射：真实文件路径（uri 字符串）→ 扁平文件名
    const flatNames = new Map<string, string>();
    const usedNames = new Set<string>();
    const flatName = (name: string): string => {
        let candidate = name;
        let i = 0;
        while (usedNames.has(candidate)) {
            i++;
            candidate = `_${i}_${name}`;
        }
        usedNames.add(candidate);
        return candidate;
    };

    const originalText = document.getText();
    const originalLines = originalText.split('\n');
    const realFileName = path.basename(document.uri.path) || 'shader.gdshader';

    // 当前文件对应扁平名
    const shaderFlatName = flatName(realFileName.replace(/\.gdshader$/i, '') + '.gdshader');
    flatNames.set(document.uri.toString(), shaderFlatName);

    let sourceFiles: Array<{ uri: vscode.Uri; lines: string[] }> = [{ uri: document.uri, lines: originalLines }];
    try {
        sourceFiles = getProjectSourceFiles(document);
    } catch {
        // include 解析失败时只检查当前文件（缺 include 文件会报缺少文件）
        sourceFiles = [{ uri: document.uri, lines: originalLines }];
    }

    // 先为每个文件分配扁平名
    for (const file of sourceFiles) {
        if (file.uri.toString() === document.uri.toString()) continue;
        if (!flatNames.has(file.uri.toString())) {
            flatNames.set(file.uri.toString(), flatName(path.basename(file.uri.path) || 'include.gdshaderinc'));
        }
    }

    const flatToReal = new Map<string, StagedIncludeFile>();
    for (const file of sourceFiles) {
        if (file.uri.toString() === document.uri.toString()) continue;
        const flat = flatNames.get(file.uri.toString());
        if (flat) flatToReal.set(flat, { uri: file.uri, lines: file.lines });
    }

    // 重写 include 行：#include "原路径" → #include "扁平名"
    const rewriteLines = (lines: string[], fromUri: vscode.Uri): string[] => {
        return lines.map((line) => {
            const m = line.match(/^(\s*#include\s+")([^"]+)(")/);
            if (!m) return line;
            const targetUri = resolveIncludeUri(fromUri, m[2]);
            if (!targetUri) return line;
            const flat = flatNames.get(targetUri.toString());
            if (!flat) return line;
            return `${m[1]}${flat}${m[3]}`;
        });
    };

    // 写入临时项目
    const dir = tmpDir;
    try {
        // shader 文件
        const shaderLines = rewriteLines(originalLines, document.uri);
        fs.writeFileSync(path.join(dir, shaderFlatName), shaderLines.join('\n'), 'utf8');

        // include 文件（按 include 顺序写出）
        for (const file of sourceFiles) {
            if (file.uri.toString() === document.uri.toString()) continue;
            const flat = flatNames.get(file.uri.toString());
            if (!flat) continue;
            const lines = rewriteLines(file.lines, file.uri);
            fs.writeFileSync(path.join(dir, flat), lines.join('\n'), 'utf8');
        }

        // 一个最小 project.godot
        fs.writeFileSync(path.join(dir, 'project.godot'),
            '; Engine configuration file.\n\nconfig_version=5\n\n[application]\n\nconfig/name="GodotShaderCheck"\n', 'utf8');

        // 验证脚本：强制引擎解析/编译 shader
        const checkScript = [
            'extends SceneTree',
            '',
            'func _initialize() -> void:',
            `    var shader := load("res://${shaderFlatName}") as Shader`,
            '    if shader == null:',
            '        print("GODOT_CHECK: load failed")',
            '        quit(1)',
            '        return',
            '    shader.get_shader_uniform_list()',
            '    print("GODOT_CHECK: done")',
            '    quit(0)',
            ''
        ].join('\n');
        fs.writeFileSync(path.join(dir, 'check.gd'), checkScript, 'utf8');
    } catch (err) {
        return null;
    }

    return { dir, flatToReal };
}

/** 解析引擎输出里的 SHADER ERROR 行及其定位信息 */
function parseEngineOutput(text: string): ParsedEngineError[] {
    const errors: ParsedEngineError[] = [];
    const errorRe = /SHADER ERROR:\s*(.+)/g;
    let m: RegExpExecArray | null;
    while ((m = errorRe.exec(text)) !== null) {
        const message = m[1].trim();
        if (!message) continue;
        const rest = text.slice(m.index, m.index + 1200);
        const atMatch = /at:\s*\([^)]*\)\s*\((?:res:\/\/(\S+?):)?(?::)?(\d+)\)/.exec(rest);
        errors.push({
            message,
            line: atMatch ? parseInt(atMatch[2], 10) : -1,
            file: atMatch?.[1],
        });
    }
    return errors;
}

export class GodotEngineCheckProvider {
    private collection: vscode.DiagnosticCollection;

    constructor() {
        this.collection = vscode.languages.createDiagnosticCollection('godot-shader-engine');
    }

    public activate(context: vscode.ExtensionContext) {
        context.subscriptions.push(this.collection);
    }

    /** 清空当前文件的引擎诊断（静态诊断不动） */
    public clear(document?: vscode.TextDocument) {
        if (document) this.collection.delete(document.uri);
        else this.collection.clear();
    }

    public dispose() {
        this.collection.dispose();
    }

    /** 对指定文档执行 Godot 引擎校验 */
    public async checkDocument(document: vscode.TextDocument, options: { silent?: boolean } = {}): Promise<void> {
        if (options.silent) {
            await this.runCheck(document, true);
            return;
        }
        await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: t('godot.validating'),
                cancellable: false
            },
            () => this.runCheck(document, false)
        );
    }

    /** 实际执行引擎校验（不带进度包裹），由 checkDocument 调用 */
    private async runCheck(document: vscode.TextDocument, silent: boolean): Promise<void> {
        const outputChannel = getLogger();
        outputChannel.appendLine(`[godot] ${new Date().toLocaleTimeString()} validating ${document.fileName}`);

        if (/\.gdshaderinc$/i.test(document.uri.path)) {
            if (!silent) {
                void vscode.window.showWarningMessage(t('godot.skip_inc'));
            }
            this.collection.delete(document.uri);
            return;
        }

        const config = vscode.workspace.getConfiguration('godot-shader');
        const configured = config.get<string>('godot.executable', '').trim();
        const timeoutSeconds = config.get<number>('godot.timeoutSeconds', 60);

        const detected = await detectGodotBinary(configured);
        if (!detected) {
            outputChannel.appendLine(`[godot] ${configured ? 'configured binary not found' : 'Godot not found'}`);
            if (!silent) {
                void vscode.window.showWarningMessage(
                    configured
                        ? t('godot.configured_not_found', configured)
                        : t('godot.not_found')
                );
            }
            this.collection.delete(document.uri);
            return;
        }

        const probe = await probeGodot(detected.binary);
        if (!probe.ok) {
            outputChannel.appendLine(`[godot] binary not usable: ${detected.binary}`);
            if (!silent) {
                void vscode.window.showErrorMessage(t('godot.binary_unusable', detected.binary));
            }
            this.collection.delete(document.uri);
            return;
        }

        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'godot-shader-check-'));
        try {
            const staged = stageProject(document, tmpDir);
            if (!staged) {
                outputChannel.appendLine('[godot] failed to stage project');
                if (!silent) {
                    void vscode.window.showErrorMessage(t('godot.stage_failed'));
                }
                this.collection.delete(document.uri);
                return;
            }

            const res = await runCapture(
                detected.binary,
                ['--headless', '--path', staged.dir, '--script', 'res://check.gd'],
                timeoutSeconds * 1000
            );
            const output = res.stdout || '';
            outputChannel.appendLine(`[godot] ran with ${detected.binary} (${probe.version || 'unknown version'})`);
            outputChannel.appendLine(`[godot] exit code ${res.code}`);
            // 引擎输出写入输出面板，排查用
            for (const line of output.split('\n')) {
                if (line.trim()) outputChannel.appendLine(`[godot] ${line}`);
            }

            if (res.code === -2) {
                if (!silent) {
                    void vscode.window.showErrorMessage(t('godot.timeout', timeoutSeconds));
                }
                this.collection.delete(document.uri);
                return;
            }

            const loadFailed = !/GODOT_CHECK:\s*done/.test(output);
            const errors = parseEngineOutput(output);

            // 清空当前文件的旧引擎诊断，再写入新的
            this.collection.delete(document.uri);

            const currentDocDiagnostics: vscode.Diagnostic[] = [];
            const includeDiagnostics = new Map<vscode.Uri, vscode.Diagnostic[]>();

            for (const err of errors) {
                const stagedInc = err.file ? staged.flatToReal.get(err.file) : undefined;
                let targetLine: number;
                let range: vscode.Range;
                if (stagedInc) {
                    // 错误来自被 include 的文件 → 诊断挂到那个文件上，按它的行数/长度计算范围
                    targetLine = err.line >= 1 ? Math.min(err.line - 1, stagedInc.lines.length - 1) : 0;
                    const len = (stagedInc.lines[targetLine] || '').length;
                    range = new vscode.Range(targetLine, 0, targetLine, Math.max(1, len));
                } else {
                    // 错误来自当前文件
                    targetLine = err.line >= 1 ? Math.min(err.line - 1, document.lineCount - 1) : 0;
                    range = new vscode.Range(targetLine, 0, targetLine, Math.max(1, (document.lineAt(targetLine)?.text.length ?? 0)));
                }
                const diagnostic = new vscode.Diagnostic(range, err.message, vscode.DiagnosticSeverity.Error);
                diagnostic.source = 'godot';

                if (stagedInc) {
                    let arr = includeDiagnostics.get(stagedInc.uri);
                    if (!arr) { arr = []; includeDiagnostics.set(stagedInc.uri, arr); }
                    arr.push(diagnostic);
                } else {
                    currentDocDiagnostics.push(diagnostic);
                }
            }

            this.collection.set(document.uri, currentDocDiagnostics);
            for (const [uri, diags] of includeDiagnostics) {
                this.collection.set(uri, diags);
            }

            if (!silent) {
                if (loadFailed) {
                    void vscode.window.showErrorMessage(t('godot.load_failed'));
                } else if (errors.length === 0) {
                    void vscode.window.showInformationMessage(t('godot.clean', probe.version || ''));
                } else {
                    const totalIncludeErrors = [...includeDiagnostics.values()].reduce((n, arr) => n + arr.length, 0);
                    const total = currentDocDiagnostics.length + totalIncludeErrors;
                    void vscode.window.showErrorMessage(
                        t('godot.errors', total, probe.version || ''),
                        'Show Output'
                    ).then(sel => {
                        if (sel === 'Show Output') {
                            void vscode.commands.executeCommand('godotShader.showOutput');
                        }
                    });
                }
            }
        } catch (err) {
            outputChannel.appendLine(`[godot] check failed: ${String(err)}`);
            if (!silent) {
                void vscode.window.showErrorMessage(t('godot.failed', String(err)));
            }
            this.collection.delete(document.uri);
        } finally {
            try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
        }
    }
}

/** 为当前输出面板找到/创建一个 logger（复用扩展的 output channel） */
let loggerChannel: vscode.OutputChannel | null = null;
let fallbackChannel: vscode.OutputChannel | null = null;
export function setGodotCheckLogger(channel: vscode.OutputChannel | null) {
    loggerChannel = channel;
}
function getLogger(): vscode.OutputChannel {
    if (loggerChannel) return loggerChannel;
    // 兜底：由扩展在 activate 时注入正式的输出面板（这里只兜底，避免每次调用都新建面板）
    if (!fallbackChannel) fallbackChannel = vscode.window.createOutputChannel('Godot Shader');
    return fallbackChannel;
}

export type { ParsedEngineError, StagedProject };
