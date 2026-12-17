import {DefaultLoadingManager as loading} from 'three'
// The portable build uses the exact same scene and loaders as the hosted
// build. Its packaged files are decoded lazily to local object URLs.
export function asset(url){
 if(!globalThis.islandFiles)return url
 const name=url.replace(/^\.\//,'').replace(/^\//,'')
 const file=globalThis.islandFiles[name]
 if(!file)return url
 if(typeof file==='string')return file
 const [type,raw]=file
 const bin=atob(raw),bytes=new Uint8Array(bin.length)
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
 return globalThis.islandFiles[name]=URL.createObjectURL(new Blob([bytes],{type}))
}
let wait=Promise.resolve(),finish
loading.setURLModifier(asset)
loading.onStart=()=>{wait=new Promise(resolve=>{finish=resolve})}
loading.onLoad=()=>finish?.()
loading.onError=url=>console.error('Unable to load',url)
export const ready=()=>wait
