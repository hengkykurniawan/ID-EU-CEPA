import {createHash} from 'node:crypto';
const base='https://hengkykurniawan.github.io/ID-EU-CEPA/';
const expected=process.env.EXPECTED_SHA;
for(let attempt=0;attempt<12;attempt++){
 try{
 const get=async path=>{const r=await fetch(base+path+'?check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(path+': '+r.status);return r;};
 const version=await (await get('version.json')).json();
 if(!/^[a-f0-9]{40}$/.test(version.commit)||expected&&version.commit!==expected)throw Error('Revision mismatch');
 const bytes=Buffer.from(await (await get('data/observatory.json')).arrayBuffer());
 if(createHash('sha256').update(bytes).digest('hex')!==version.datasetChecksum)throw Error('Dataset checksum mismatch');
 const origin=Buffer.from(await (await get('data/origin.json')).arrayBuffer());
 if(createHash('sha256').update(origin).digest('hex')!==version.originChecksum)throw Error('Origin dataset checksum mismatch');
 console.log('Verified public release',version.commit,version.datasetChecksum,version.originChecksum);break;
 }catch(e){if(attempt===11)throw e;await new Promise(r=>setTimeout(r,5000));}
}
