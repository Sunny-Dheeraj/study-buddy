export async function extractDocument({name,content}) {
  const bytes=Uint8Array.from(atob(content),x=>x.charCodeAt(0));
  if(bytes.length>3*1024*1024) throw new Error('Choose a file under 3 MB.');
  const suffix=String(name).split('.').pop().toLowerCase(); let pages=[];
  if(['txt','md'].includes(suffix)) pages=[{page:null,text:new TextDecoder().decode(bytes)}];
  else if(suffix==='pdf') {
    const pdf=await import('pdfjs-dist/build/pdf.mjs'); pdf.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
    const task=pdf.getDocument({data:bytes,isEvalSupported:false});
    try {
      const document=await task.promise;
      for(let i=1;i<=Math.min(100,document.numPages);i++) {const page=await document.getPage(i),text=await page.getTextContent();pages.push({page:i,text:text.items.map(x=>x.str).join(' ')});}
    } finally { await task.destroy(); }
  } else if(['docx','pptx'].includes(suffix)) {
    const {unzipSync}=await import('fflate'); let expanded=0;
    const files=unzipSync(bytes,{filter:file=>{expanded+=file.originalSize;if(expanded>20000000) throw new Error('Document expands beyond the import limit.');return suffix==='docx' ? file.name==='word/document.xml' : /^ppt\/slides\/slide\d+\.xml$/.test(file.name);}});
    const paths=Object.keys(files).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).slice(0,100);
    pages=paths.map((path,i)=>{
      const xml=new DOMParser().parseFromString(new TextDecoder().decode(files[path]),'application/xml');
      if(xml.querySelector('parsererror')) throw new Error('This document could not be read.');
      return {page:suffix==='pptx'?i+1:null,text:[...xml.getElementsByTagNameNS('*','t')].map(n=>n.textContent).join(' ')};
    });
  } else throw new Error('Choose a TXT, MD, DOCX, PPTX or text PDF.');
  let remaining=140000;
  pages=pages.map(p=>{const text=p.text.trim().slice(0,remaining);remaining-=text.length;return {...p,text};}).filter(p=>p.text);
  if(!pages.length) throw new Error('No readable text. Paste a transcription for scanned pages.');
  return {pages};
}
