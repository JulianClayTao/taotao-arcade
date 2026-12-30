import { parse } from 'acorn';
import * as prettier from 'prettier';
import path from 'node:path';
import { readdir, readFile } from 'node:fs/promises';

async function* projectFiles(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        if (['node_modules', '.git', 'dist'].includes(entry.name)) continue;
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) yield* projectFiles(file);
        if (entry.isFile()) yield file;
    }
}

function compare(left, right) {
    return left.length - right.length || left.localeCompare(right, 'en');
}

// 与 taotao 保持一致，按来源分组，再按路径或原始导入名的长度和字母顺序排列。
function checkImports(source, report) {
    const { body } = parse(source, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        locations: true
    });
    let previous;
    for (const node of body) {
        if (node.type !== 'ImportDeclaration') continue;
        const name = node.source.value;
        const group = /^(?:\.|@\/)/.test(name) ? 1 : 0;
        const line = node.loc.start.line;
        if (previous) {
            const different = group !== previous.group;
            if (group < previous.group || (!different && compare(previous.name, name) > 0)) {
                report(line, 'import 来源顺序');
            }
            const separated = line > previous.end + 1;
            if (different !== separated) report(line, 'import 分组空行');
        }
        const names = node.specifiers
            .filter((item) => item.imported)
            .map((item) => item.imported.name);
        if (names.some((item, index) => index && compare(names[index - 1], item) > 0)) {
            report(line, '命名导入顺序');
        }
        previous = { name, group, end: node.loc.end.line };
    }
}

for await (const file of projectFiles('.')) {
    const info = await prettier.getFileInfo(file, {
        ignorePath: ['.gitignore', '.prettierignore']
    });
    if (info.ignored || !info.inferredParser) continue;

    const report = (line, reason) => {
        console.error(`${file}:${line} ${reason}`);
        process.exitCode = 1;
    };
    const source = await readFile(file, 'utf8');
    const config = await prettier.resolveConfig(file);
    if (!(await prettier.check(source, { ...config, filepath: file })))
        report(1, '请运行 npm run format');
    if (path.basename(file).length > 32) report(1, '文件名超过 32 个字符');
    if (file.endsWith('.js')) checkImports(source, report);
}

if (!process.exitCode) console.log('项目规则检查通过');
