import { archiveLimit, inspectZip } from './archive-zip.mjs';

self.addEventListener('message',async ({data:file})=>{
  try {
    if (!file.size || file.size>archiveLimit) throw new Error('Az importcsomag túl nagy vagy üres.');
    inspectZip(new Uint8Array(await file.arrayBuffer()));
    self.postMessage({});
  } catch(error) {
    self.postMessage({error:error.message});
  }
});
