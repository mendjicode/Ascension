import { cp, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const source = new URL('../dist/',import.meta.url)
const root = new URL('../../',import.meta.url)
const files=['index.html','_headers','mark.svg','assets','agents','fonts','frames','showcase','vfx']
for(const name of files)await cp(fileURLToPath(new URL(name,source)),fileURLToPath(new URL(name,root)),{recursive:true,force:true})
await writeFile(new URL('.nojekyll',root),'')
