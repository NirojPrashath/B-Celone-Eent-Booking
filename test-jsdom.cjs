const { JSDOM } = require('jsdom');
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/dist/index.html', 'utf8');

const dom = new JSDOM(html, {
  url: 'http://localhost/',
  runScripts: 'dangerously',
  pretendToBeVisual: true
});

dom.window.addEventListener('error', (e) => {
  console.error('JSDOM Error:', e.error || e.message);
});

dom.window.console.error = (...args) => console.error('JSDOM Console Error:', ...args);
dom.window.console.warn = (...args) => console.warn('JSDOM Console Warn:', ...args);
dom.window.console.log = (...args) => console.log('JSDOM Console Log:', ...args);

setTimeout(() => {
  console.log('App root content length:', dom.window.document.getElementById('root').innerHTML.length);
}, 2000);
