const fs=require('fs'),assert=require('assert').strict;
const engine=['cards','board','engine','actions','events','ai'].map(n=>fs.readFileSync('destiny/dist/'+n+'.js','utf8')).join('\n');
new Function('assert','totalGames',engine+'\n'+fs.readFileSync('qa/ai-scenarios.js','utf8'))(assert,Number(process.argv[2]||36))
