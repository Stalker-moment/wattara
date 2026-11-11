import fs from 'node:fs/promises';
import {Presentation,PresentationFile} from '@oai/artifact-tool';
const p=Presentation.create({slideSize:{width:1280,height:720}});
const s=p.slides.add();s.background.fill='#101013';
const t=s.shapes.add({geometry:'textbox',position:{left:72,top:100,width:1100,height:120},fill:'none',line:{fill:'none',width:0}});t.text='Wattara';t.text.style={fontFamily:'Arial',fontSize:64,color:'#bba2f5',bold:true};s.speakerNotes.text='Catatan presenter';
await fs.writeFile('probe.png',new Uint8Array(await (await p.export({slide:s,format:'png',scale:1})).arrayBuffer()));
await(await PresentationFile.exportPptx(p)).save('probe.pptx');
console.log('Probe exported');
