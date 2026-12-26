import {readFile, writeFile} from 'node:fs/promises';
const source=await readFile('head/scripts/measure-lighthouse.mjs','utf8');
const setup=source.slice(0,source.indexOf("  console.log('## Lighthouse mobile"))
  .replace('buildFixture(baseDirectory, base)','buildFixture(baseDirectory, base, photoFixtures())')
  .replace('buildFixture(headDirectory, head)','buildFixture(headDirectory, head, photoFixtures())');
await writeFile('head/scripts/photo-review.mjs',setup+`
  for(const [name,route] of routes){
    const groups={base:[],head:[]};
    for(let n=0;n<5;n++){
      const pair=[['base',baseServer],['head',headServer]];
      for(const [label,server] of n%2?pair.reverse():pair){
        const {data,requests,lcpNode}=await navigate(server,chrome,route);
        const bytes={html:0,css:0,js:0,images:0,other:0};
        for(const {file,bytes:size} of requests){
          const ext=file.split('.').pop();
          bytes[['css','js'].includes(ext)?ext:['jpg','png','webp','svg','jpeg'].includes(ext)?'images':file===route.split('?')[0]?'html':'other']+=size||0;
        }
        groups[label].push(data);
        if(!n) console.log('Transfer',name,label,JSON.stringify(bytes),lcpNode);
      }
    }
    console.log('Photos',name,format(median(groups.base)),format(median(groups.head)));
  }
} finally {
  await chrome?.kill();
  baseServer.close();
  headServer.close();
  lazyIconServer.close();
  await rm(scratch,{recursive:true,force:true});
}
`);
