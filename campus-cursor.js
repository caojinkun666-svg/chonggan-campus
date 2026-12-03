'use strict';
(() => {
 const storageKey='campus-large-cursor', body=document.body, guide=document.querySelector('#guide'), open=guide.onclick;
 try {body.classList.toggle('campus-large-cursor',localStorage.getItem(storageKey)==='1');}catch{}
 guide.onclick=e=>{
  open.call(guide,e);
  const settings=document.createElement('fieldset');
  settings.className='campus-cursor-settings';
  const title=document.createElement('legend');title.textContent='菜单光标';settings.append(title);
  for(const [large,label] of [[false,'标准'],[true,'大号']]){
   const option=document.createElement('label'),radio=document.createElement('input'),preview=new Image();
   radio.type='radio';radio.name='campus-cursor-size';radio.checked=large===body.classList.contains('campus-large-cursor');
   preview.src=large?'campus-nib-48.png':'campus-nib-32.png';preview.alt='';preview.width=large?31:23;
   radio.onchange=()=>{body.classList.toggle('campus-large-cursor',large);try{localStorage.setItem(storageKey,large?'1':'0');}catch{}};
   option.append(radio,preview,document.createTextNode(label));settings.append(option);
  }
  document.querySelector('#content').append(settings);
 };
})();
