'use strict';
// The flash image comes directly from the Intel HEX records in MICROPROCSSOR.
// ATmega32 I/O addresses include the AVR data-space offset of 0x20.
function bootMotor(flash,port,count,reverse,preset=0) {
  const {CPU,avrInstruction}=avr8js;
  const words=new Uint16Array(16384);
  words.fill(0xffff);
  const bytes=atob(flash);
  for(let i=0;i<bytes.length;i+=2)
    words[i>>1]=bytes.charCodeAt(i)|((i+1<bytes.length?bytes.charCodeAt(i+1):255)<<8);
  const cpu=new CPU(words,2048-0xa0);
  const [pin,output,limitReg]={C:[0x10,0x35,20],D:[0x20,0x32,21],B:[0x40,0x38,22]}[port];
  const pina=preset?0:((count&63)|(reverse?0x80:0));
  const pinb=pin|0x80;
  const pind=preset?1<<(preset+3):0;
  cpu.data[0x39]=pina;
  cpu.data[0x36]=pinb;
  cpu.data[0x30]=pind;
  const trace=[];
  // Run every instruction, including the busy waits. Pause immediately
  // before the next write or when the firmware starts waiting for reset.
  let idle=false,requested;
  function advance(){
    for(let i=0;i<300000;i++){
      const op=words[cpu.pc];
      // Capture the count at CP R29, R20/R21/R22, before the port limit is applied.
      if(op===0x17c0+limitReg && requested===undefined)requested=cpu.data[29];
      const io=32+(op&15)+((op>>5)&48);
      if((op&0xf800)===0xb800 && io===output && cpu.pc>=0x0427)return;
      if((op&0xf800)===0xb000 && io===0x36 && trace.length){
        idle=true;
        return;
      }
      avrInstruction(cpu);
    }
    throw new Error('Exceeded the expected interval between AVR port writes.');
  }
  advance();
  const effective=cpu.data[29];
  const limit=cpu.data[limitReg];
  const direction=cpu.data[24]&128?'Reverse':'Forward';
  cpu.data[0x36]=pin;
  function step(){
    if(idle)return;
    const pc=cpu.pc;
    avrInstruction(cpu);
    trace.push({pc,word:cpu.data[output]&15,cycles:cpu.cycles});
    advance();
  }
  return {trace,step,requested,effective,limit,direction,pina,pinb,pind,get done(){return idle}};
}

projectDemos.register('motors', function ({view, el, shell, select, metrics, fmt, slider}, data) {
  shell(
    select('port','Motor port',['PORTC','PORTD','PORTB'].map(p=>[p[4],p]))+
    select('preset','Input',[['0','Manual'],['1','Saved 1 · PD4'],['2','Saved 2 · PD5'],['3','Saved 3 · PD6'],['4','Saved 4 · PD7']])+
    select('direction','Direction',[['1','Forward'],['-1','Reverse']]),
    `<div class="motor"><div class="panel">
    <svg class="dial" viewBox="0 0 300 290" role="img" aria-label="Step counter and active motor phase">
    <circle cx="150" cy="145" r="115" fill="#101d17" stroke="#2a4535"/>
    <circle cx="150" cy="145" r="90" fill="none" stroke="#2a4535" stroke-width="8"/>
    <circle id="progress" cx="150" cy="145" r="90" fill="none" stroke="#baff64" stroke-width="8" pathLength="100" transform="rotate(-90 150 145)" />
    <g id="ticks"></g>
    <text id="count" x="150" y="146" font-size="54" text-anchor="middle" font-weight="800" fill="#e8f7ec"></text>
    <text x="150" y="170" class="dial-label" fill="#a7beb1" text-anchor="middle">Steps sent</text>
    <text id="phase" x="150" y="193" font-size="13" fill="#a7beb1" text-anchor="middle"></text>
    </svg>
    <div class="label" id="bit-label"></div><div class="bits" id="bits"></div></div>
    <div class="panel alt"><h5>Last four port writes</h5><p id="order"></p>${slider('steps','Requested steps',1,63,12)}
    <div class="switches"><button type="button" class="primary" id="run">Run</button><button type="button" id="one">Step</button><button type="button" id="reset">Reset</button></div>
    <p id="motor-state" role="status"></p><p id="registers"></p>
    <p class="note">Each step runs the firmware to one motor output. Playback slows down the writes so you can read the bits. The dial measures output count against the port limit. Reset restarts the emulator.</p></div></div>
    <p class="caption motor-caption">The <a href="https://github.com/wokwi/avr8js" target="_blank" rel="noopener">AVR8js processor emulator ↗</a> runs the original HEX file with simulated input pins. A run ends when the program waits for the reset signal. Shaft position and electrical behavior are outside this model.</p>`,
    [['motor','Assembly source'],['hex','Compiled HEX']],'MICROPROCSSOR · ATmega32');
  let timer=null,machine;
  const bits=n=>n.toString(2).padStart(4,'0');
  const hex=(n,width=2)=>'0x'+n.toString(16).toUpperCase().padStart(width,'0');
  function draw(){
    const {trace,limit,effective:steps,direction,pina,pinb,pind}=machine;
    const port=el('port').value,done=trace.length;
    const last=trace.at(-1),word=last?.word??0;
    el('bit-label').textContent='PORT'+port+' · bits 3 to 0';
    el('bits').innerHTML=word.toString(2).padStart(4,'0').split('').map(v=>`<span class="${v==='1'?'on':''}">${v}</span>`).join('');
    el('order').textContent=Array.from({length:4},(_,i)=>trace.slice(-4)[i]).map(t=>t?bits(t.word):'····').join(' → ');
    el('count').textContent=done;
    el('phase').textContent=done?'Output 0x0'+word:'Ready';
    el('progress').setAttribute('stroke-dasharray',(done/limit*100)+' 100');
    el('ticks').innerHTML=Array.from({length:limit},(_,i)=>`<path d="M150 40v9" stroke-width="2.5" stroke="${i<done?'#baff64':'#496451'}" transform="rotate(${360*i/limit} 150 145)"/>`).join('');
    el('run').textContent=timer!==null?'Pause':machine.done?'Replay':done?'Resume':'Run';
    el('one').disabled=timer!==null||machine.done;
    const capped=machine.requested>limit?'Capped at '+limit+' steps. ':'';
    el('motor-state').textContent=capped+(machine.done?'Sequence complete.':(steps-done)+' steps remaining.');
    el('registers').textContent=last?'OUT at '+hex(last.pc,4)+' · '+fmt(last.cycles)+' CPU cycles':'Start inputs · PA '+hex(pina)+' · PB '+hex(pinb)+' · PD '+hex(pind);
  }
  function stop(){clearInterval(timer);timer=null}
  function step(){machine.step();if(machine.done)stop();draw()}
  function reset(){
    stop();
    const preset=+el('preset').value;
    machine=bootMotor(data.flash,el('port').value,+el('steps').value,el('direction').value==='-1',preset);
    el('direction').disabled=el('steps').disabled=Boolean(preset);
    el('direction').closest('label').hidden=Boolean(preset);
    el('steps-value').textContent=machine.requested;
    el('steps').closest('label').classList.toggle('saved',Boolean(preset));
    metrics([['Output','PORT'+el('port').value],['Direction',machine.direction],['Commanded steps',machine.effective],['Port limit',machine.limit]]);
    draw();
  }
  el('run').onclick=()=>{
    if(timer!==null){stop();draw();return}
    if(machine.done)reset();
    timer=setInterval(step,330);
    step();
  };
  el('one').onclick=step;
  el('reset').onclick=reset;
  view.oninput=reset;
  reset();
  return stop;
},
// Pinned project data. Source links are displayed with the results.
{"flash":"/8P/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////ECQCFf////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8A4Aq7AL+Jsw/gB7sEuwG7AOAIuwDgC7uQ4ETiUuFp4HDglrOX//3PibPYL7/j2yOAMGn0gLOAMKHz8uCE/Q3Ahf0OwIb9D8CH/RDA6s+U/RDAlf0RwJb9EsDg4dSR98/h4dSR9M/i4dSR8c/j4dSR7s+H/x7ABsCH/0vAMcCH/3rAYMDUF5j0BOAFuyDgMOAjlTOVMTnp9y8/0fcGlQAwIfDaldAwifd/wAjg+s/UL+vP1BeY9AHgBbsg4DDgI5UzlTE56fcvP9H3AA8AMSHw2pXQMIn3aMAB4PrP1C/rz9UXqPQE4AK7IOAw4COVM5UxOen3Lz/R9waVADAx8NqV0DCJ93H/XMCMzwjg+M/VL+nP1Reo9AHgArsg4DDgI5UzlTE56fcvP9H3AA8AMTHw2pXQMIn3cP9DwHPPAeD4z9Uv6c/WF6j0BOAIuyDgMOAjlTOVMTnp9y8/0fcGlQAwMfDaldAwifdw/zbAWs8I4PjP1i/pz9YXqPQB4Ai7IOAw4COVM5UxOen3Lz/R9wAPADEx8NqV0DCJ93D/HcBBzwHg+M/WL+nPlrOX//3PcODYL7/j2yMDs3/gh/8wwBjAlrOX//3PcODYL7/j2yMAs3/gh/9SwDrAlrOX//3PcODYL7/j2yMGs3/gh/90wFzA1BeY9NOVBbsg4DDgI5UzlTE56fcvP9H3AA8AMSHw2pXQMIn3Bs8B4PrP1C/sz9QXmPTTlQW7IOAw4COVM5UxOen3Lz/R9waVADAh8NqV0DCJ9+/OCOD6z9Qv7M/VF5j005UCuyDgMOAjlTOVMTnp9y8/0fcADwAxIfDaldAwiffYzgHg+s/VL+zP1ReY9NOVArsg4DDgI5UzlTE56fcvP9H3BpUAMCHw2pXQMIn3wc4I4PrP1S/sz9YXmPTTlQi7IOAw4COVM5UxOen3Lz/R9wAPADEh8NqV0DCJ96rOAeD6z9Yv7M/WF5j005UIuyDgMOAjlTOVMTnp9y8/0fcGlQAwIfDaldAwifeTzgjg+s/WL+zP","files":{"motor":"https://github.com/houman-nr/MICROPROCSSOR/blob/d8154a0fb8628ebbbf3633db8af5a210dc221f2c/PROJECT%20MICRO%202.0/PROJECT_MICRO2.0/PROJECT_MICRO2.0/PROJECT_MICRO2.0.asm","hex":"https://github.com/houman-nr/MICROPROCSSOR/blob/d8154a0fb8628ebbbf3633db8af5a210dc221f2c/PROJECT%20MICRO%202.0/PROJECT_MICRO2.0/PROJECT_MICRO2.0/Debug/PROJECT_MICRO2.0.hex"}});
