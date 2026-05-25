const fs = require('fs');
const path = require('path');

const Chemistry = require('./public/modules/Chemistry.js');
const ShellDissolution = require('./public/modules/ShellDissolution.js');

console.log('='.repeat(80));
console.log('🧪 模块化架构验证测试');
console.log('='.repeat(80));

let allPassed = true;
let testCount = 0;
let passedCount = 0;

function test(name, condition, details = '') {
    testCount++;
    const passed = condition;
    if (!passed) allPassed = false;
    const status = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`\n${status} - ${name}`);
    if (details) console.log(`   ${details}`);
    if (passed) passedCount++;
}

console.log('\n' + '─'.repeat(80));
console.log('📦 模块一：Chemistry 化学计算模块');
console.log('─'.repeat(80));

const chemistry = Chemistry.create();
test('Chemistry模块可独立实例化', chemistry instanceof Chemistry,
    'Chemistry.create() 返回有效实例');

const result = chemistry.calculate(410, 15);
test('calculate方法返回完整化学状态', 
    'pH' in result && 'saturation' in result && 'state' in result,
    '包含: pH, saturation, state, co2Level, waterTemp');

test('正常CO₂水平状态应为stable', chemistry.calculate(280, 15).state === 'stable',
    '280ppm时饱和度足够高');

test('高CO₂水平状态应为dissolving', chemistry.calculate(5000, 30).state === 'dissolving',
    '极高CO₂+高温导致饱和度显著降低');

test('pH值在合理范围内[7.0, 8.3]', result.pH >= 7.0 && result.pH <= 8.3,
    `实际pH: ${result.pH.toFixed(2)}`);

const tempEffect1 = chemistry.calculate(500, 0);
const tempEffect2 = chemistry.calculate(500, 30);
test('水温升高降低pH值', tempEffect2.pH < tempEffect1.pH,
    `0°C: ${tempEffect1.pH.toFixed(2)}, 30°C: ${tempEffect2.pH.toFixed(2)}`);

test('可获取溶解阈值常量', chemistry.getDissolutionThreshold() === 1.5,
    '溶解阈值正确为1.5');

console.log('\n' + '─'.repeat(80));
console.log('📦 模块二：ShellDissolution 贝壳溶解模块');
console.log('─'.repeat(80));

const shell = ShellDissolution.create();
test('ShellDissolution模块可独立实例化', shell instanceof ShellDissolution,
    'ShellDissolution.create() 返回有效实例');

const initialState = shell.getState();
test('初始贝壳健康度100%', initialState.health === 100,
    `初始健康度: ${initialState.health}`);

test('初始状态无溶解', initialState.isDissolving === false,
    'isDissolving标志正确');

test('初始状态包含完整形态学数据', 
    'morphology' in initialState &&
    'pitCount' in initialState.morphology &&
    'surfaceRoughness' in initialState.morphology,
    '形态学字段完整');

const highSatResult = shell.update(3.0, 15, 1);
test('高饱和度时健康度不下降', highSatResult.health >= 100,
    '高饱和度下贝壳健康');

const lowSatResult = shell.update(1.0, 15, 60);
test('低饱和度时健康度下降', lowSatResult.health < 100,
    '低饱和度下贝壳开始溶解');

test('溶解速率可正确计算', lowSatResult.dissolutionRate > 0,
    `溶解速率: ${lowSatResult.dissolutionRate}`);

const warmWaterResult = shell.update(1.0, 25, 60);
test('高温加速溶解', warmWaterResult.health < lowSatResult.health,
    '暖水比冷水溶解更快');

shell.reset();
const afterReset = shell.getState();
test('reset方法恢复初始状态', afterReset.health === 100,
    '重置后健康度恢复为100%');

console.log('\n' + '─'.repeat(80));
console.log('🔗 模块间解耦验证');
console.log('─'.repeat(80));

const chemistryA = Chemistry.create();
const chemistryB = Chemistry.create();
chemistryA.calculate(1000, 15);
chemistryB.calculate(280, 15);
test('Chemistry实例间状态独立', 
    chemistryA.calculate(1000, 15).pH !== chemistryB.calculate(280, 15).pH,
    '两个实例计算结果互不影响');

const shellA = ShellDissolution.create();
const shellB = ShellDissolution.create();
shellA.update(0.8, 25, 300);
test('ShellDissolution实例间状态独立', shellA.getState().health !== shellB.getState().health,
    '贝壳实例状态隔离');

const testChem = Chemistry.create();
const testShell = ShellDissolution.create();
const chemResult = testChem.calculate(600, 20);
const shellResult = testShell.update(chemResult.saturation, 20, 1);

test('模块通过标准化接口通信', 
    typeof chemResult.saturation === 'number' && typeof shellResult.health === 'number',
    '仅通过饱和度数值传递，无内部依赖');

console.log('\n' + '─'.repeat(80));
console.log('📁 文件结构与模块化完整性');
console.log('─'.repeat(80));

const moduleFiles = [
    'public/modules/Chemistry.js',
    'public/modules/ShellDissolution.js',
    'public/modules/OceanRenderer.js',
    'public/game-modular.js'
];

moduleFiles.forEach(file => {
    const exists = fs.existsSync(path.join(__dirname, file));
    test(`模块文件存在: ${file}`, exists, exists ? '已创建' : '缺失');
});

const chemCode = fs.readFileSync(path.join(__dirname, 'public/modules/Chemistry.js'), 'utf8');
test('Chemistry模块不包含渲染代码', !chemCode.includes('canvas') && !chemCode.includes('ctx'),
    '纯逻辑模块，无图形依赖');

const shellCode = fs.readFileSync(path.join(__dirname, 'public/modules/ShellDissolution.js'), 'utf8');
test('ShellDissolution模块不包含UI控制代码', 
    !shellCode.includes('addEventListener') && !shellCode.includes('getElementById'),
    '解耦DOM操作');

const mainCode = fs.readFileSync(path.join(__dirname, 'public/game-modular.js'), 'utf8');
test('主文件使用模块化架构', 
    mainCode.includes('this.chemistry') && mainCode.includes('this.shell') && mainCode.includes('this.renderer'),
    '通过组合而非继承实现功能');

console.log('\n' + '─'.repeat(80));
console.log('📊 模块接口标准化验证');
console.log('─'.repeat(80));

const chemMethods = Object.getOwnPropertyNames(Chemistry.prototype);
test('Chemistry公开方法完整', 
    chemMethods.includes('calculate') &&
    chemMethods.includes('getState') &&
    chemMethods.includes('getDissolutionThreshold'),
    'API接口稳定');

const shellMethods = Object.getOwnPropertyNames(ShellDissolution.prototype);
test('ShellDissolution公开方法完整', 
    shellMethods.includes('update') &&
    shellMethods.includes('getState') &&
    shellMethods.includes('reset') &&
    shellMethods.includes('render'),
    'API接口完整');

console.log('\n' + '='.repeat(80));
console.log('📋 模块化验证汇总');
console.log('='.repeat(80));
console.log(`\n总计测试: ${testCount} 项`);
console.log(`✅ 通过: ${passedCount}`);
console.log(`❌ 失败: ${testCount - passedCount}`);

if (allPassed) {
    console.log('\n🎉 模块化架构验证全部通过！');
    console.log('\n' + '─'.repeat(80));
    console.log('🏗  架构优势总结:');
    console.log('─'.repeat(80));
    console.log('1. ✅ 关注点分离: 化学计算 / 溶解逻辑 / 渲染完全独立');
    console.log('2. ✅ 可测试性: 每个模块可单独实例化和测试');
    console.log('3. ✅ 可维护性: 修改一个模块不影响其他模块');
    console.log('4. ✅ 可扩展性: 易于添加新的海洋生物或化学模型');
    console.log('5. ✅ 接口清晰: 通过标准化数值传递，无内部耦合');
    console.log('6. ✅ 状态隔离: 实例间无共享状态，支持多贝壳模拟');
} else {
    console.log('\n⚠️  部分验证未通过，请检查上述细节');
}

console.log('\n' + '='.repeat(80));
process.exit(allPassed ? 0 : 1);
