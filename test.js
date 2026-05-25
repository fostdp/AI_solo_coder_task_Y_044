console.log('Node.js 正常工作！');
console.log('当前目录:', __dirname);

try {
  const express = require('express');
  console.log('Express 已加载！');
} catch (e) {
  console.log('Express 加载失败:', e.message);
}
