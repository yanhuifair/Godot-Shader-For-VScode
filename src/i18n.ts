// Copyright (c) 2026 Fair
// SPDX-License-Identifier: AGPL-3.0

import * as vscode from 'vscode';
import { EN_DESCRIPTIONS } from './en-descriptions';

type Lang = 'zh' | 'en';

// 缓存的 lang 值，避免每次 t()/td() 都调用 getConfiguration
let cachedLang: Lang = 'en';

// 订阅配置变更，lang 变化时刷新缓存
vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration('godot-shader.general.language')) {
        const config = vscode.workspace.getConfiguration('godot-shader');
        cachedLang = config.get<Lang>('general.language', 'en');
    }
});

function getLang(): Lang {
    return cachedLang;
}

// 初始化：读取用户配置中的语言设置
function initLang(): void {
    try {
        const config = vscode.workspace.getConfiguration('godot-shader');
        cachedLang = config.get<Lang>('general.language', 'en');
    } catch {
        // VS Code API 尚未就绪时使用默认值
    }
}
initLang();

// ============================================================================
// 翻译表
// ============================================================================

const zh: Record<string, string> = {};
const en: Record<string, string> = {};

// uniform/varying

// 诊断（被旧代码引用，保留）
zh['diag.missing_semicolon'] = '缺少分号 ;';
en['diag.missing_semicolon'] = 'Missing semicolon ;';
zh['diag.missing_shader_type'] = '缺少 shader_type 声明';
en['diag.missing_shader_type'] = 'Missing shader_type declaration';

// 快速修复
zh['fix.add_semicolon'] = '添加分号 ;';
en['fix.add_semicolon'] = 'Add semicolon ;';
zh['fix.add_shader_type'] = '添加 shader_type canvas_item;';
en['fix.add_shader_type'] = 'Add shader_type canvas_item;';
zh['fix.add_brace'] = '补全缺少的反大括号 }';
en['fix.add_brace'] = 'Add missing closing brace }';
zh['fix.remove_unused'] = '删除未使用的声明';
en['fix.remove_unused'] = 'Remove unused declaration';
zh['fix.rename_function'] = '改为 {0}';
en['fix.rename_function'] = 'Change to {0}';
zh['fix.create_include'] = '创建文件 "{0}"';
en['fix.create_include'] = 'Create file "{0}"';
zh['fix.organize_includes'] = '整理 #include（排序 + 去重，删除 {0} 条）';
en['fix.organize_includes'] = 'Organize #include (sort + dedupe, {0} removed)';
zh['cmd.switch_type.not_include'] = '.gdshaderinc 片段里不需要 shader_type（它由包含它的 .gdshader 决定）';
en['cmd.switch_type.not_include'] = 'A .gdshaderinc fragment does not need shader_type — the including .gdshader provides it';
zh['rename.entry_point'] = "'{0}' 是引擎按名字调用的入口函数，改名会让着色器失效";
en['rename.entry_point'] = "'{0}' is called by the engine by name — renaming it breaks the shader";
zh['fix.fix_all'] = '修复所有可自动修复的问题（{0} 处）';
en['fix.fix_all'] = 'Fix all auto-fixable problems ({0})';
zh['fix.remove_brace'] = '删除多余的反大括号 }';
en['fix.remove_brace'] = 'Remove unexpected closing brace }';

// 粘贴 / 拖拽自动补 include
zh['paste.add_includes'] = '粘贴并添加 {0} 个 #include';
en['paste.add_includes'] = 'Paste and add {0} #include(s)';
zh['drop.add_includes'] = '插入 {0} 个 #include';
en['drop.add_includes'] = 'Insert {0} #include(s)';

// 侧栏视图
zh['view.uniforms'] = '参数与变量';
en['view.uniforms'] = 'Uniforms & Varyings';
zh['view.includes'] = '包含文件';
en['view.includes'] = 'Includes';
zh['view.shaders'] = '工作区着色器';
en['view.shaders'] = 'Workspace Shaders';
zh['view.group_count'] = '{0} 项';
en['view.group_count'] = '{0} item(s)';
zh['view.missing'] = '未找到';
en['view.missing'] = 'not found';
zh['view.missing_tooltip'] = '找不到 {0}（可能尚未创建）';
en['view.missing_tooltip'] = 'Cannot find {0} (may not exist yet)';
zh['view.open'] = '打开';
zh['view.empty_hint'] = '打开一个 Godot 着色器文件以查看参数与包含关系';
en['view.open'] = 'Open';
en['view.empty_hint'] = 'Open a Godot shader file to inspect its uniforms and includes';

// 资源管理器装饰
zh['deco.errors'] = '{0} 个错误';
en['deco.errors'] = '{0} error(s)';
zh['deco.warnings'] = '{0} 个警告';
en['deco.warnings'] = '{0} warning(s)';
zh['deco.included_by'] = '被 {0} 包含';
en['deco.included_by'] = 'Included by {0}';

// 命令：定位

// 聊天参与者
zh['chat.need_shader_file'] = '请先打开一个 Godot 着色器文件（.gdshader / .gdshaderinc）。';
en['chat.need_shader_file'] = 'Open a Godot shader file (.gdshader / .gdshaderinc) first.';
zh['chat.no_uniforms'] = '当前文件没有 uniform / varying / const 声明。';
en['chat.no_uniforms'] = 'This file declares no uniform / varying / const.';
zh['chat.no_diagnostics'] = '当前文件没有诊断信息。';
en['chat.no_diagnostics'] = 'No diagnostics for this file.';
zh['chat.diagnostics_count'] = '条诊断：';
en['chat.diagnostics_count'] = 'diagnostic(s):';
zh['chat.line'] = '第 {0} 行';
en['chat.line'] = 'line {0}';
zh['chat.col.name'] = '名称';
en['chat.col.name'] = 'Name';
zh['chat.col.type'] = '类型';
en['chat.col.type'] = 'Type';
zh['chat.col.hint'] = 'hint';
en['chat.col.hint'] = 'Hint';
zh['chat.docs_usage'] = '用法：`@shader /docs TIME`、`@shader /docs texture`';
en['chat.docs_usage'] = 'Usage: `@shader /docs TIME`, `@shader /docs texture`';
zh['chat.docs_unknown'] = '没有找到 `{0}` 的文档。';
en['chat.docs_unknown'] = 'No documentation found for `{0}`.';
zh['chat.no_model'] = '没有可用的语言模型（需要 GitHub Copilot 等提供程序的会话）。`/expand`、`/uniforms`、`/diagnostics`、`/docs` 无需模型即可使用。';
en['chat.no_model'] = 'No language model available (requires a provider such as GitHub Copilot). `/expand`, `/uniforms`, `/diagnostics` and `/docs` work without one.';
zh['chat.system_context'] = '下面是当前 Godot 着色器文件的完整源码，请基于它回答：';
en['chat.system_context'] = 'Here is the full source of the current Godot shader file. Answer based on it:';
zh['chat.includes_ctx'] = '已包含的 include 文件：{0}';
en['chat.includes_ctx'] = 'Included files: {0}';

// 可用 shader_type
zh['available_in'] = '适用的着色器类型';
en['available_in'] = 'Available in';

// 状态栏
zh['statusbar.tooltip'] = '当前着色器类型';
en['statusbar.tooltip'] = 'Current shader type';
zh['statusbar.unknown'] = '未知';
en['statusbar.unknown'] = 'Unknown';

// 分隔符
zh['separator'] = '、';
en['separator'] = ', ';

// completion 提示
zh['uniform_only'] = '只用于 uniform 声明';
en['uniform_only'] = 'uniform declarations only';

// hover 标签
zh['description'] = '描述';
en['description'] = 'Description';
zh['valid_values'] = '有效值';
en['valid_values'] = 'Valid Values';
zh['valid_in_prefix'] = '适用于';
en['valid_in_prefix'] = 'Valid in';
zh['group'] = '分组';
en['group'] = 'Group';
zh['items'] = '项';
en['items'] = 'items';
zh['hint_declare_shader_type'] = '提示: 建议在文件开头添加 shader_type 声明以查看当前类型的可行选项。';
en['hint_declare_shader_type'] = 'Tip: Add a shader_type declaration at the top of the file to see valid options for your shader type.';
zh['all_render_modes'] = '所有渲染模式';
en['all_render_modes'] = 'All render modes';
zh['available_functions'] = '可用函数';
en['available_functions'] = 'Available Functions';
zh['type_label'] = '类型';
en['type_label'] = 'Type';
zh['not_available_in_current'] = '当前着色器类型中不可用';
en['not_available_in_current'] = 'Not available in current shader type';
zh['signature'] = '签名';
en['signature'] = 'Signature';
zh['experimental'] = '实验性功能';
en['experimental'] = 'Experimental';
zh['only_available_in_spatial'] = '仅适用于 spatial 着色器';
en['only_available_in_spatial'] = 'Only available in spatial shaders';

// ============================================================================
// 诊断消息
// ============================================================================

zh['diag.invalid_syntax_shader_type'] = 'shader_type 语法错误。正确格式: shader_type type;';
en['diag.invalid_syntax_shader_type'] = 'Invalid shader_type syntax. Correct format: shader_type type;';
zh['diag.invalid_shader_type'] = '无效的 shader_type: {0}。有效值: {1}';
en['diag.invalid_shader_type'] = 'Invalid shader_type: {0}. Valid: {1}';
zh['diag.extra_closing_brace'] = '多余的反大括号 }';
en['diag.extra_closing_brace'] = 'Unexpected closing brace }';
zh['diag.missing_braces'] = '缺少 {0} 个反大括号 }';
en['diag.missing_braces'] = 'Missing {0} closing brace(s) }';
zh['diag.invalid_render_mode'] = "render_mode '{0}' 对 {1} 无效。有效选项: {2}";
en['diag.invalid_render_mode'] = "render_mode '{0}' is invalid for {1}. Valid: {2}";
zh['diag.invalid_type'] = "无效的类型 '{0}'。有效类型: {1}";
en['diag.invalid_type'] = "Invalid type '{0}'. Valid types: {1}";
zh['diag.invalid_hint'] = "无效的 hint/flags: '{0}'";
en['diag.invalid_hint'] = "Invalid hint/flag: '{0}'";
zh['diag.reserved_word'] = "'{0}' 是保留字，在 Godot Shader 中不允许使用";
en['diag.reserved_word'] = "'{0}' is a reserved word and cannot be used in Godot Shader";
zh['diag.not_available_in'] = "'{0}' 仅用于 {1} 着色器，在 {2} 中不可用";
en['diag.not_available_in'] = "'{0}' is only available in {1} shader(s), not in {2}";
zh['diag.duplicate_declaration'] = "重复声明 '{0}'（首次声明在第 {1} 行）";
en['diag.duplicate_declaration'] = "Duplicate declaration of '{0}' (first declared at line {1})";
zh['diag.first_declared_here'] = '首次声明于第 {0} 行';
en['diag.first_declared_here'] = 'First declared at line {0}';
zh['diag.const_must_init'] = "常量 '{0}' 必须初始化";
en['diag.const_must_init'] = "'const' variable '{0}' must be initialized";
zh['diag.global_var_must_init'] = "全局变量 '{0}' 必须初始化（或声明为 uniform/varying/const）";
en['diag.global_var_must_init'] = "Global variable '{0}' must be initialized (or declared as uniform/varying/const)";
zh['diag.type_mismatch_assignment'] = "无法将 '{1}' 类型赋值给 '{0}' 变量（{2} 是 {1} 类型）";
en['diag.type_mismatch_assignment'] = "Cannot assign '{1}' value to '{0}' variable ('{2}' is of type '{1}')";
zh['diag.invalid_constructor_trunc'] = "无效的构造函数：不能在 {0}() 中从 {1} 截断";
en['diag.invalid_constructor_trunc'] = "Invalid constructor: cannot truncate from {1} in {0}()";
zh['diag.deprecated_function'] = "'{0}' 不是有效的函数，请使用 '{1}'";
en['diag.deprecated_function'] = "'{0}' is not a valid function, use '{1}' instead";
zh['diag.readonly_builtin'] = "'{0}' 在 {1} 中是只读变量，不能赋值";
en['diag.readonly_builtin'] = "'{0}' is read-only in {1}, cannot be assigned to";
zh['diag.unused_local'] = "'{0}' 已声明但从未使用";
en['diag.unused_local'] = "'{0}' is declared but never used";
zh['diag.invalid_varying_type'] = "无效的 varying 类型 '{0}'。有效类型: {1}";
en['diag.invalid_varying_type'] = "Invalid varying type '{0}'. Valid types: {1}";
zh['diag.discard_outside_fragment'] = "'discard' 只能在 fragment() 或 light() 着色器函数中使用";
en['diag.discard_outside_fragment'] = "'discard' can only be used in fragment() or light() shader function";
zh['diag.keyword_outside_loop'] = "'{0}' 只能在循环 (for/while/do) 中使用";
en['diag.keyword_outside_loop'] = "'{0}' can only be used inside a loop (for/while/do)";
zh['diag.stencil_read_no_alpha'] = 'stencil_mode 含 read 读取但不在透明通道。请在 render_mode 中添加 alpha 混合（blend_*）或 depth_draw_never / depth_draw_always / depth_test_disabled。';
en['diag.stencil_read_no_alpha'] = 'Attempting to use a shader that reads stencil but is not in the alpha queue. Ensure the material uses alpha blending (blend_*) or has depth_draw_never / depth_draw_always / depth_test_disabled.';
zh['diag.invalid_number'] = "无效的数字格式 '{0}'";
en['diag.invalid_number'] = "Invalid number format '{0}'";
zh['diag.invalid_uniform_syntax'] = 'uniform 声明语法错误：类型与变量名之间多了一个标识符（{0}）。正确格式: uniform type name;';
en['diag.invalid_uniform_syntax'] = 'Invalid uniform declaration: extra identifier ({0}) between type and name. Expected: uniform type name;';
zh['diag.shader_type_not_first'] = 'shader_type 必须是文件中的第一条语句（注释与预处理指令除外）';
en['diag.shader_type_not_first'] = 'shader_type must be the first statement in the file (comments and preprocessor directives excepted)';
zh['diag.include_missing'] = "找不到被包含的文件：'{0}'";
en['diag.include_missing'] = "Included file not found: '{0}'";

// 新增诊断（v1.0.65+）
zh['diag.unused_uniform'] = "uniform '{0}' 已声明但从未使用";
en['diag.unused_uniform'] = "uniform '{0}' is declared but never used";
zh['diag.unused_varying'] = "varying '{0}' 已声明但从未使用";
en['diag.unused_varying'] = "varying '{0}' is declared but never used";
zh['diag.shader_func_not_available'] = "'{0}()' 在 shader_type {1} 中不可用。{1} 的可用函数: {2}";
en['diag.shader_func_not_available'] = "'{0}()' is not available in shader_type {1}. Available functions for {1}: {2}";
zh['diag.perf_discard_mobile'] = "'discard' 在移动端渲染器中可能影响性能，建议用 ALPHA 替代";
en['diag.perf_discard_mobile'] = "'discard' may hurt performance on mobile renderers, consider using ALPHA instead";
zh['diag.perf_texture_in_loop'] = "循环内采样纹理可能严重影响性能";
en['diag.perf_texture_in_loop'] = "Texture sampling inside a loop may severely impact performance";

// hover 标签和示例
zh['hover.example'] = '示例';
en['hover.example'] = 'Example';
zh['hover.returns'] = '返回值';
en['hover.returns'] = 'Returns';
zh['hover.params'] = '参数';
en['hover.params'] = 'Parameters';
zh['hover.hint'] = '提示';
en['hover.hint'] = 'Hint';
zh['hover.inspector_hint'] = '可在检查器（Inspector）中编辑该参数';
zh['hover.used_by'] = '用于';
zh['hover.from_file'] = '来自 {0}';
zh['link.open_include'] = '打开 {0}';
en['hover.used_by'] = 'Used by';
en['hover.from_file'] = 'from {0}';
en['link.open_include'] = 'Open {0}';
en['hover.inspector_hint'] = 'Editable in the Inspector';

// 悬停：统一版式用的标签与短句
zh['hover.kind_label'] = '种类';
en['hover.kind_label'] = 'Kind';
zh['hover.kind.uniform'] = 'Uniform 参数';
en['hover.kind.uniform'] = 'Uniform';
zh['hover.kind.varying'] = 'Varying 插值变量';
en['hover.kind.varying'] = 'Varying';
zh['hover.kind.const'] = '常量';
en['hover.kind.const'] = 'Constant';
zh['hover.kind.local'] = '局部变量';
en['hover.kind.local'] = 'Local variable';
zh['hover.kind.param'] = '函数参数';
en['hover.kind.param'] = 'Parameter';
zh['hover.kind.global'] = '全局对象';
en['hover.kind.global'] = 'Global object';
zh['hover.kind.variable'] = '变量';
en['hover.kind.variable'] = 'Variable';
zh['hover.kind.macro'] = '宏';
en['hover.kind.macro'] = 'Macro';
zh['hover.field_of'] = '所属结构体';
en['hover.field_of'] = 'In struct';
zh['hover.param_of'] = '所属函数';
en['hover.param_of'] = 'In function';
zh['hover.local_of'] = '所属函数';
en['hover.local_of'] = 'In function';
zh['hover.fields'] = '字段数';
en['hover.fields'] = 'Fields';
zh['hover.varying_desc'] = '从 `vertex()` 插值到 `fragment()`';
en['hover.varying_desc'] = 'Interpolated from `vertex()` to `fragment()`';
zh['hover.include_title'] = '`#include`';
en['hover.include_title'] = '`#include`';
zh['hover.include_resolved'] = '解析为';
en['hover.include_resolved'] = 'Resolves to';
zh['hover.include_symbols'] = '导出的符号';
en['hover.include_symbols'] = 'Exported symbols';
zh['hover.include_missing_file'] = '文件不存在';
en['hover.include_missing_file'] = 'File not found';
zh['hover.include_unresolved'] = '无法解析路径：`{0}`';
en['hover.include_unresolved'] = 'Cannot resolve `{0}`';
zh['hover.include_open_hint'] = 'Ctrl+Click 打开文件';
en['hover.include_open_hint'] = 'Ctrl+Click to open';
zh['hover.role_label'] = '角色';
en['hover.role_label'] = 'Role';
zh['hover.role.vertex_out'] = '`vertex()` 的输出';
en['hover.role.vertex_out'] = 'output of `vertex()`';
zh['hover.role.vertex_in'] = '`vertex()` 中只读';
en['hover.role.vertex_in'] = 'read in `vertex()`';
zh['hover.role.fragment_out'] = '`fragment()` 的输出';
en['hover.role.fragment_out'] = 'output of `fragment()`';
zh['hover.role.fragment_in'] = '`fragment()` 中只读';
en['hover.role.fragment_in'] = 'read in `fragment()`';
zh['hover.role.light_out'] = '`light()` 的输出';
en['hover.role.light_out'] = 'output of `light()`';
zh['hover.role.light_in'] = '`light()` 中只读';
en['hover.role.light_in'] = 'read in `light()`';
zh['hover.role.particles_out'] = '`process()` 的输出';
en['hover.role.particles_out'] = 'output of `process()`';
zh['hover.role.particles_in'] = '`process()` 的输入';
en['hover.role.particles_in'] = 'read in `process()`';
zh['hover.macro_value'] = '展开值';
en['hover.macro_value'] = 'Value';
zh['no_render_modes'] = '`{0}` 没有可用的 render_mode';
en['no_render_modes'] = '`{0}` takes no render_mode';

// 自动导入
zh['completion.auto_import'] = '自动导入';
en['completion.auto_import'] = 'auto import';

// include 展开预览
zh['expand.header'] = '只读预览：所有 #include 已就地展开（原文件未被修改）';
en['expand.header'] = 'Read-only preview: all #include files expanded inline (source untouched)';
zh['expand.source'] = '源文件：{0}';
en['expand.source'] = 'Source: {0}';
zh['expand.expired'] = '预览已过期，请重新运行命令 Godot Shader: 展开 #include 预览';
en['expand.expired'] = 'Preview expired — run "Godot Shader: Expand #include" again';
zh['expand.too_deep'] = 'include 层级过深，已停止展开';
en['expand.too_deep'] = 'Include depth limit reached, stopped expanding';
zh['expand.unresolved'] = '无法解析 include 路径 "{0}"';
en['expand.unresolved'] = 'Cannot resolve include path "{0}"';
zh['expand.duplicate'] = '重复的 include "{0}"（已在上方展开，此处跳过）';
en['expand.duplicate'] = 'Duplicate include "{0}" (already expanded above, skipped)';
zh['expand.missing'] = '找不到文件 "{0}"';
en['expand.missing'] = 'File not found "{0}"';
zh['expand.need_shader_file'] = '请先打开一个 .gdshader 或 .gdshaderinc 文件';
en['expand.need_shader_file'] = 'Open a .gdshader or .gdshaderinc file first';

// 命令
zh['cmd.switch_type.title'] = '切换 shader_type';
en['cmd.switch_type.title'] = 'Switch shader_type';
zh['cmd.switch_type.placeholder'] = '选择着色器类型';
en['cmd.switch_type.placeholder'] = 'Pick a shader type';
zh['cmd.template.title'] = '插入着色器模板';
en['cmd.template.title'] = 'Insert shader template';
zh['cmd.template.placeholder'] = '选择模板';
en['cmd.template.placeholder'] = 'Pick a template';
zh['cmd.template.canvas'] = '2D 画布着色器';
en['cmd.template.canvas'] = '2D canvas shader';
zh['cmd.template.spatial'] = '3D 空间着色器';
en['cmd.template.spatial'] = '3D spatial shader';
zh['cmd.template.sky'] = '程序化天空';
en['cmd.template.sky'] = 'Procedural sky';
zh['cmd.template.fog'] = '体积雾';
en['cmd.template.fog'] = 'Volumetric fog';
zh['cmd.template.particles'] = '粒子';
zh['cmd.template.blit'] = '纹理 blit 模板 —— DrawableTexture2D 的 blit() 函数';
en['cmd.template.blit'] = 'Texture blit template — the blit() function of DrawableTexture2D';
en['cmd.template.particles'] = 'Particles';
zh['cmd.reload.done'] = '符号缓存已重建';
en['cmd.reload.done'] = 'Symbol caches reloaded';
zh['output.expand_done'] = '已生成展开预览';
en['output.expand_done'] = 'Expanded preview generated';
zh['output.reloaded'] = '已重建 include 与工作区符号缓存';
en['output.reloaded'] = 'Include and workspace symbol caches cleared';

// include 补全标签
zh['include.gdshaderinc'] = 'Godot Shader 包含文件';en['include.gdshaderinc'] = 'Godot Shader Include';
zh['include.gdshader'] = 'Godot Shader 文件';
en['include.gdshader'] = 'Godot Shader File';

// render_mode / stencil_mode 分组标题
zh['cat.Blend Mode'] = '混合模式'; en['cat.Blend Mode'] = 'Blend Mode';
zh['cat.Depth'] = '深度'; en['cat.Depth'] = 'Depth';
zh['cat.Culling'] = '剔除'; en['cat.Culling'] = 'Culling';
zh['cat.Shading'] = '着色'; en['cat.Shading'] = 'Shading';
zh['cat.Shadows'] = '阴影'; en['cat.Shadows'] = 'Shadows';
zh['cat.Lighting'] = '光照'; en['cat.Lighting'] = 'Lighting';
zh['cat.Diffuse Model'] = '漫反射模型'; en['cat.Diffuse Model'] = 'Diffuse Model';
zh['cat.Specular Model'] = '高光模型'; en['cat.Specular Model'] = 'Specular Model';
zh['cat.Fog'] = '雾效'; en['cat.Fog'] = 'Fog';
zh['cat.Vertex Transform'] = '顶点变换'; en['cat.Vertex Transform'] = 'Vertex Transform';
zh['cat.Particles'] = '粒子'; en['cat.Particles'] = 'Particles';
// Godot 引擎校验
zh['godot.validating'] = '正在用 Godot 引擎校验着色器…';
en['godot.validating'] = 'Validating shader with the Godot engine…';
zh['godot.skip_inc'] = '当前文件是 .gdshaderinc 片段：请用 Godot 校验它所包含的 .gdshader';
en['godot.skip_inc'] = 'This is a .gdshaderinc fragment — validate the .gdshader that includes it instead';
zh['godot.not_found'] = '未找到 Godot 可执行文件。请配置 godot-shader.godot.executable 或把 godot 加到 PATH';
en['godot.not_found'] = 'Godot not found. Set godot-shader.godot.executable or add godot to PATH';
zh['godot.configured_not_found'] = '配置的 Godot 路径不存在: {0}';
en['godot.configured_not_found'] = 'Configured Godot path not found: {0}';
zh['godot.binary_unusable'] = 'Godot 可执行文件不可用: {0}';
en['godot.binary_unusable'] = 'Godot binary is unusable: {0}';
zh['godot.stage_failed'] = '无法为引擎校验准备临时工程';
en['godot.stage_failed'] = 'Failed to stage a temporary project for Godot validation';
zh['godot.load_failed'] = 'Godot 无法加载该着色器，校验失败';
en['godot.load_failed'] = 'Godot could not load this shader — validation failed';
zh['godot.clean'] = 'Godot 校验通过（{0}），着色器可编译';
en['godot.clean'] = 'Godot validation passed ({0}) — shader compiles';
zh['godot.errors'] = 'Godot 校验发现 {0} 个错误（{1}）';
en['godot.errors'] = 'Godot found {0} error(s) ({1})';
zh['godot.timeout'] = 'Godot 校验超时（{0} 秒）';
en['godot.timeout'] = 'Godot validation timed out after {0}s';
zh['godot.failed'] = 'Godot 校验失败: {0}';
en['godot.failed'] = 'Godot validation failed: {0}';

zh['cat.Alpha'] = '透明度'; en['cat.Alpha'] = 'Alpha';
zh['cat.SSS Mode'] = '次表面散射'; en['cat.SSS Mode'] = 'SSS Mode';
zh['cat.Sky'] = '天空'; en['cat.Sky'] = 'Sky';
zh['cat.Debug'] = '调试'; en['cat.Debug'] = 'Debug';
zh['cat.Canvas Item'] = '画布元素'; en['cat.Canvas Item'] = 'Canvas Item';
zh['cat.Operation'] = '操作'; en['cat.Operation'] = 'Operation';
zh['cat.Compare'] = '比较'; en['cat.Compare'] = 'Compare';
zh['cat.Other'] = '其他'; en['cat.Other'] = 'Other';

// 预编译占位符数组，避免 t() 中反复 new RegExp
const PLACEHOLDERS = ['{0}', '{1}', '{2}', '{3}', '{4}', '{5}', '{6}', '{7}'];

/**
 * 获取当前语言的翻译文本
 * @param key 翻译键
 * @param args 可选参数，替换 {0}, {1} 等占位符
 */
export function t(key: string, ...args: (string | number)[]): string {
    const lang = getLang();
    const map = lang === 'en' ? en : zh;
    let text = map[key] || key;
    for (let i = 0; i < args.length; i++) {
        text = text.split(PLACEHOLDERS[i]).join(String(args[i]));
    }
    return text;
}

/**
 * 获取当前语言代码
 */
export function getLanguage(): Lang {
    return getLang();
}

// 直接从内部导出 getLang 供方便使用
export { getLang };

/**
 * 获取内置变量/函数/类型的本地化描述
 * @param name 变量/函数名称
 * @param zhDesc 中文描述（fallback）
 */
export function td(name: string, zhDesc: string): string {
    return getLang() === 'en' ? (EN_DESCRIPTIONS[name] || zhDesc) : zhDesc;
}
