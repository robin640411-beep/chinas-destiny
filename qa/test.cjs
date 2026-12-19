const vm=require('vm'),fs=require('fs'),assert=require('assert').strict;
const code=['cards','board','engine','actions','events'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n')
vm.runInNewContext([code,...['scenarios','alert-scenarios','report-scenarios'].map(k=>fs.readFileSync('qa/'+k+'.js','utf8'))].join('\n'),{console,assert})

require('./rules-book-test.cjs');
