// ==================== APP STATE ====================
let mode='study';
let state=JSON.parse(localStorage.getItem('eng_state')||'{"cloze":{},"longread":{},"careful":{},"trans":{},"essay":{},"wrongBook":[]}');
if(!state.wrongBook) state.wrongBook=[];
function saveState(){localStorage.setItem('eng_state',JSON.stringify(state));}

// ==================== WRONG BOOK HELPERS ====================
function addWrong(section,pid,qnum,userAns,correctAns,text,explanation){
  const entry={section,pid,qnum,userAns,correctAns,text,explanation};
  state.wrongBook=state.wrongBook.filter(w=>!(w.section===section&&w.pid===pid&&w.qnum===qnum));
  if(userAns!==correctAns) state.wrongBook.push(entry);
  saveState();
}
function removeWrongs(section,pid){
  state.wrongBook=state.wrongBook.filter(w=>!(w.section===section&&w.pid===pid));
  saveState();
}

// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown',e=>{
  const tag=e.target.tagName;
  if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT') return;
  const section=document.querySelector('[data-nav].active')?.dataset.nav||'dashboard';

  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    const dir=e.key==='ArrowRight'?1:-1;
    if(section==='cloze'){clozePid=Math.max(0,Math.min(D.cloze.length-1,clozePid+dir));navigate('cloze');}
    else if(section==='longread'){lrPid=Math.max(0,Math.min(D.longread.length-1,lrPid+dir));navigate('longread');}
    else if(section==='careful'){crPid=Math.max(0,Math.min(D.careful.length-1,crPid+dir));navigate('careful');}
    else if(section==='trans'){transPid=Math.max(0,Math.min(D.trans.length-1,transPid+dir));navigate('trans');}
    else if(section==='essay'){essayPid=Math.max(0,Math.min(D.essay.length-1,essayPid+dir));navigate('essay');}
    return;
  }

  if(e.key>='1'&&e.key<='4'&&(section==='longread'||section==='careful')){
    const blocks=document.querySelectorAll('.question-block:not(.correct):not(.wrong)');
    if(blocks.length>0){
      const btns=blocks[0].querySelectorAll('.opt-btn');
      const idx=parseInt(e.key)-1;
      if(btns[idx]) btns[idx].click();
    }
    return;
  }

  if(e.key===' '){
    e.preventDefault();
    const flashBack=document.querySelector('.flashcard .back');
    if(flashBack&&flashBack.style.display==='none'){flashBack.style.display='block';return;}
    const hints=document.querySelectorAll('.hint-reveal:not(.show)');
    if(hints.length>0){hints[0].classList.add('show');return;}
    const transBtn=Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('显示英文'));
    if(transBtn){transBtn.click();return;}
  }

  if(e.key==='Enter'&&section==='cloze'){
    const btn=Array.from(document.querySelectorAll('.btn-primary')).find(b=>b.textContent.includes('提交'));
    if(btn) btn.click();
  }
});

// ==================== NAVIGATION ====================
document.querySelectorAll('[data-nav]').forEach(a=>{
  a.addEventListener('click',e=>{
    e.preventDefault();
    document.querySelectorAll('[data-nav]').forEach(x=>x.classList.remove('active'));
    a.classList.add('active');
    navigate(a.dataset.nav,0);
  });
});

document.querySelectorAll('.mode-btn').forEach(b=>{
  b.addEventListener('click',()=>{
    document.querySelectorAll('.mode-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    mode=b.dataset.mode;
    const section=document.querySelector('[data-nav].active')?.dataset.nav||'dashboard';
    navigate(section);
  });
});

let transPid=0,essayPid=0;
function navigate(section, pid){
  if(section==='cloze') clozePid=(pid!=null?pid:clozePid);
  if(section==='longread') lrPid=(pid!=null?pid:lrPid);
  if(section==='careful') crPid=(pid!=null?pid:crPid);
  if(section==='trans') transPid=(pid!=null?pid:transPid);
  if(section==='essay') essayPid=(pid!=null?pid:essayPid);
  const c=document.getElementById('main-content');
  switch(section){
    case 'dashboard': renderDashboard(c); break;
    case 'cloze': renderCloze(c); break;
    case 'longread': renderLongRead(c); break;
    case 'careful': renderCareful(c); break;
    case 'trans': renderTrans(c); break;
    case 'essay': renderEssay(c); break;
    case 'wrongbook': renderWrongBook(c); break;
  }
}

// ==================== HELPERS ====================
function clozeProgress(i){
  const p=D.cloze[i];let done=0;
  p.answers.forEach((_,j)=>{if(state.cloze[p.id+'_'+j])done++;});
  return {done,total:p.answers.length};
}
function lrProgress(i){
  const p=D.longread[i];let done=0;
  p.questions.forEach(q=>{if(state.longread[p.id+'_'+q.num])done++;});
  return {done,total:p.questions.length};
}
function crProgress(i){
  const p=D.careful[i];let done=0;
  p.questions.forEach(q=>{if(state.careful[p.id+'_'+q.num])done++;});
  return {done,total:p.questions.length};
}
function transProgress(i){return {done:state.trans[i]?1:0,total:1};}
function essayProgress(i){return {done:state.essay[i]?1:0,total:1};}

function dotClass(done,total){
  if(done===total)return'done';
  if(done>0)return'partial';
  return'';
}

function findLastUnfinished(){
  const sections=[
    {key:'cloze',data:D.cloze,progress:clozeProgress},
    {key:'longread',data:D.longread,progress:lrProgress},
    {key:'careful',data:D.careful,progress:crProgress},
    {key:'trans',data:D.trans,progress:transProgress},
    {key:'essay',data:D.essay,progress:essayProgress}
  ];
  for(const s of sections){
    for(let i=0;i<s.data.length;i++){
      const pg=s.progress(i);
      if(pg.done>0&&pg.done<pg.total) return {section:s.key,pid:i};
    }
  }
  for(const s of sections){
    for(let i=0;i<s.data.length;i++){
      const pg=s.progress(i);
      if(pg.done===0) return {section:s.key,pid:i};
    }
  }
  return null;
}

function wrongCount(){
  return state.wrongBook.length;
}

function dismissAnnounce(){
  localStorage.setItem('eng_announce_dismissed','1');
  const card=document.getElementById('announce-card');
  if(card) card.style.display='none';
  navigate('dashboard');
}
function showAnnounce(){
  localStorage.removeItem('eng_announce_dismissed');
  navigate('dashboard');
}

// ==================== DASHBOARD ====================
function renderDashboard(c){
  const lr=D.longread, cr=D.careful, tr=D.trans, es=D.essay;
  let totalDone=0,totalItems=0;
  D.cloze.forEach((_,i)=>{const p=clozeProgress(i);totalDone+=p.done;totalItems+=p.total;});
  lr.forEach((_,i)=>{const p=lrProgress(i);totalDone+=p.done;totalItems+=p.total;});
  cr.forEach((_,i)=>{const p=crProgress(i);totalDone+=p.done;totalItems+=p.total;});
  tr.forEach((_,i)=>{totalDone+=transProgress(i).done;totalItems++;});
  es.forEach((_,i)=>{totalDone+=essayProgress(i).done;totalItems++;});

  let h='<h2>学习仪表盘</h2>';

  // Announcement
  const dismissed=localStorage.getItem('eng_announce_dismissed');
  if(!dismissed){
    h+='<div class="announce-card" id="announce-card"><button class="announce-dismiss" onclick="dismissAnnounce()">关闭</button><div class="announce-body"><h3>一份小小的使用说明</h3>'+
      '<p>大家好！</p>'+
      '<p>当你在看这段话的时候，说明你已经开始复习英语了——或者至少，你打开了这个系统，这是一个很好的开始。</p>'+
      '<p>这个系统的诞生逻辑很简单：期末考试题型固定，范围明确，那还等什么？我花了一天时间，把所有要考的内容从课本和试卷里扒出来、排好版、搭成系统。主打一个"信息差消灭"，别人有的资料你也有，而且你打开的姿势还更优雅。</p>'+
      '<p>关于听力板块：我知道有人在找——别找了，没做。不是偷懒，是我算了一笔账：我把听力内容塞进来，你听完还得自己去理解。不如直接打开 U 校园，Passage 和 Conversation 各听一遍，再刷几套四级听力真题，效率高出一倍。所以这个板块被我主动下架了。</p>'+
      '<p>目前已收录：</p>'+
      '<ul>'+
        '<li><strong>选词填空</strong> — 课本原题，一字不落，少一个空你来找我</li>'+
        '<li><strong>长篇阅读 + 仔细阅读</strong> — 四级卷子要考的，全拖进来了</li>'+
        '<li><strong>翻译</strong> — 书上喊你背的那些，一题一题给你拆好了</li>'+
        '<li><strong>作文</strong> — 老师说五个主题随机考一个，我：五个全做，来，你随便抽</li>'+
      '</ul>'+
      '<p>两种模式，请对号入座：</p>'+
      '<ul>'+
        '<li><strong>认真学习模式</strong> — 逐题做、批改、看解析。适合时间充裕的卷王，做完你就是行走的答案册</li>'+
        '<li><strong>快速记忆模式</strong> — 答案直接糊脸，中文摘要、翻译全摊开给你看。适合明天考试今天才开始翻书的极限运动员，别躲，说的就是你</li>'+
      '</ul>'+
      '<p>哪怕只帮你多拿了一分，这系统就没白做。如果发现知识性错误或者有改进的想法，QQ 上找我。祝各位期末稳过，考的全会，蒙的全对 🎯</p>'+
      '</div></div>';
  }else{
    h+='<div style="text-align:center;margin-bottom:16px"><span class="announce-toggle" onclick="showAnnounce()">查看使用说明</span></div>';
  }

  // Continue last
  const last=findLastUnfinished();
  if(last){
    const names={cloze:'选词填空',longread:'长篇阅读',careful:'仔细阅读',trans:'翻译',essay:'作文'};
    h+='<div class="continue-bar"><div class="continue-info">'+
      '<strong>继续上次</strong> — '+names[last.section]+' 第'+(last.pid+1)+'篇'+
      '</div>'+
      '<button class="btn btn-primary" onclick="navigate(\''+last.section+'\','+last.pid+')">继续学习</button>'+
      '</div>';
  }

  // Stats
  const pct=totalItems?Math.round(totalDone/totalItems*100):0;
  h+='<div class="stats">'+
    '<div class="stat-card" onclick="navigate(\'cloze\')"><div class="stat-num">'+pct+'%</div><div class="stat-label">完成进度 '+totalDone+'/'+totalItems+'</div><div class="progress-mini"><div class="progress-mini-fill" style="width:'+pct+'%"></div></div></div>'+
    '<div class="stat-card" onclick="navigate(\'cloze\')"><div class="stat-num">5</div><div class="stat-label">选词填空</div></div>'+
    '<div class="stat-card" onclick="navigate(\'longread\')"><div class="stat-num">5</div><div class="stat-label">长篇阅读</div></div>'+
    '<div class="stat-card" onclick="navigate(\'careful\')"><div class="stat-num">10</div><div class="stat-label">仔细阅读</div></div>'+
    '<div class="stat-card" onclick="navigate(\'trans\')"><div class="stat-num">5</div><div class="stat-label">翻译</div></div>'+
    '<div class="stat-card" onclick="navigate(\'essay\')"><div class="stat-num">10</div><div class="stat-label">作文</div></div>'+
    '</div>';

  // Mode bar
  const wc=wrongCount();
  h+='<div class="card" style="padding:16px 28px;margin-bottom:16px">'+
    '<span style="font-size:14px">当前模式：<strong>'+(mode==='study'?'认真学习':'快速记忆')+'</strong></span>'+
    '<span style="color:var(--sub);font-size:13px;margin-left:16px">'+(mode==='study'
      ?'逐题练习，提交后显示详解'
      :'直接显示答案，考前速记')+'</span>'+
    (wc>0?'<button class="btn btn-outline btn-sm" style="margin-left:12px;color:var(--danger);border-color:var(--danger)" onclick="navigate(\'wrongbook\')">错题本 ('+wc+')</button>':'')+
    '<button class="btn btn-outline btn-sm" style="float:right" onclick="resetAll()">重置全部进度</button>'+
    '</div>';

  // Cloze section
  h+='<div class="dash-section"><h3>选词填空</h3><div class="dash-items">';
  D.cloze.forEach((p,i)=>{
    const pg=clozeProgress(i);
    h+='<span class="dash-item" onclick="navigate(\'cloze\','+i+')"><span class="dot '+dotClass(pg.done,pg.total)+'"></span>'+p.title+' <span style="color:var(--sub);font-size:11px">'+pg.done+'/'+pg.total+'</span></span>';
  });
  h+='</div></div>';

  // Long reading section
  h+='<div class="dash-section"><h3>长篇阅读</h3><div class="dash-items">';
  lr.forEach((p,i)=>{
    const pg=lrProgress(i);
    h+='<span class="dash-item" onclick="navigate(\'longread\','+i+')"><span class="dot '+dotClass(pg.done,pg.total)+'"></span>'+p.exam+' <span style="color:var(--sub);font-size:11px">'+pg.done+'/'+pg.total+'</span></span>';
  });
  h+='</div></div>';

  // Careful reading section
  h+='<div class="dash-section"><h3>仔细阅读</h3><div class="dash-items">';
  cr.forEach((p,i)=>{
    const pg=crProgress(i);
    h+='<span class="dash-item" onclick="navigate(\'careful\','+i+')"><span class="dot '+dotClass(pg.done,pg.total)+'"></span>'+p.exam+' <span style="color:var(--sub);font-size:11px">'+pg.done+'/'+pg.total+'</span></span>';
  });
  h+='</div></div>';

  // Translation section
  h+='<div class="dash-section"><h3>翻译</h3><div class="dash-items">';
  tr.forEach((t,i)=>{
    const pg=transProgress(i);
    h+='<span class="dash-item" onclick="navigate(\'trans\','+i+')"><span class="dot '+dotClass(pg.done,pg.total)+'"></span>翻译第'+(i+1)+'题 <span style="color:var(--sub);font-size:11px">'+pg.done+'/'+pg.total+'</span></span>';
  });
  h+='</div></div>';

  // Essay section
  h+='<div class="dash-section"><h3>作文</h3><div class="dash-items">';
  es.forEach((e,i)=>{
    const pg=essayProgress(i);
    h+='<span class="dash-item" onclick="navigate(\'essay\','+i+')"><span class="dot '+dotClass(pg.done,pg.total)+'"></span>'+e.topic+' <span style="color:var(--sub);font-size:11px">'+pg.done+'/'+pg.total+'</span></span>';
  });
  h+='</div></div>';

  // Shortcut hints
  h+='<div class="shortcut-bar"><span>快捷键：</span><kbd>←</kbd><kbd>→</kbd>切换篇章 <span style="margin-left:8px">答题时</span><kbd>1</kbd>-<kbd>4</kbd>选择选项 <kbd>Space</kbd>翻牌 <kbd>Enter</kbd>提交</div>';

  c.innerHTML=h;
}

function resetAll(){
  if(confirm('确定要重置所有学习进度吗？此操作不可撤销！')){
    state={cloze:{},longread:{},careful:{},trans:{},essay:{},wrongBook:[]};
    clozePid=0;lrPid=0;crPid=0;transPid=0;essayPid=0;
    saveState();navigate('dashboard');
  }
}

// ==================== WRONG BOOK ====================
function renderWrongBook(c){
  const wb=state.wrongBook;
  if(wb.length===0){
    c.innerHTML='<h2>错题本</h2><div class="wrong-empty">暂无错题记录。<br>做题时答错的题目会自动汇集到这里，方便针对性复习。</div>';
    return;
  }
  const names={cloze:'选词填空',longread:'长篇阅读',careful:'仔细阅读'};
  let h='<h2>错题本 <span class="text-sub">- '+wb.length+' 道错题</span></h2>'+
    '<p class="section-intro">所有答错的题目按模块归类。重新做对后会自动从错题本移除。点击题目可跳回原题重做。</p>'+
    '<button class="btn btn-outline btn-sm mb-16" onclick="if(confirm(\'确定清空所有错题？\')){state.wrongBook=[];saveState();navigate(\'wrongbook\');}">清空错题本</button>';

  let lastSection='';
  wb.forEach((w,i)=>{
    if(w.section!==lastSection){
      lastSection=w.section;
      h+='<div class="wrong-section-header">'+names[w.section]+'</div>';
    }
    h+='<table class="wrong-book-table"><tr>'+
      '<td style="width:60px"><span class="result-badge wrong">✗ 错</span></td>'+
      '<td style="width:80px"><strong>我的：'+w.userAns+'</strong></td>'+
      '<td style="width:60px;color:var(--success)"><strong>正确：'+w.correctAns+'</strong></td>'+
      '<td style="font-size:13px">'+w.text.substring(0,150)+'</td>'+
      '<td style="width:80px"><button class="btn btn-sm btn-outline" onclick="jumpToWrong(\''+w.section+'\','+w.pid+','+w.qnum+')">重做</button></td>'+
      '</tr></table>';
  });
  c.innerHTML=h;
}

function jumpToWrong(section,pid,qnum){
  if(section==='cloze'){clozePid=pid;navigate('cloze');}
  if(section==='longread'){lrPid=pid;navigate('longread');setTimeout(()=>{const el=document.getElementById('lr-q-'+qnum);if(el)el.scrollIntoView({behavior:'smooth'});},100);}
  if(section==='careful'){crPid=pid;navigate('careful');setTimeout(()=>{const el=document.getElementById('cr-q-'+qnum);if(el)el.scrollIntoView({behavior:'smooth'});},100);}
}

// ==================== CLOZE ====================
let clozePid=0;

function renderCloze(c){
  const p=D.cloze[clozePid];
  const allDone=p.answers.every((_,i)=>state.cloze[p.id+'_'+i]);
  const doneCount=p.answers.filter((_,i)=>state.cloze[p.id+'_'+i]).length;

  if(mode==='memory'){
    let h='<h2>选词填空 <span class="text-sub">- 快速记忆模式</span></h2>'+
    '<div class="passage-nav">'+D.cloze.map((x,i)=>'<button class="passage-btn'+(i===clozePid?' active':'')+'" onclick="clozePid='+i+';renderCloze(document.getElementById(\'main-content\'))">'+x.title+'</button>').join('')+'</div>'+
    '<div class="card"><h3>本篇用到的词</h3><div class="word-tags">'+p.words.filter(w=>p.answers.includes(w.l)).map(w=>'<span class="word-tag">'+w.l+'. '+w.w+' ('+w.c+')</span>').join('')+'</div></div>'+
    '<div class="card"><h3>答案速记表</h3>'+
    '<table class="cheat-table"><tr><th>#</th><th>答案</th><th>单词</th><th>信号提示</th></tr>'+
    p.answers.map((a,i)=>'<tr><td class="ans-col">'+(i+1)+'</td><td class="ans-col">'+a+'</td><td>'+p.words.find(w=>w.l===a).w+'</td><td style="font-size:12px">'+p.explanations[i].substring(0,80)+'</td></tr>').join('')+
    '</table></div>'+
    '<div class="card"><h3>原文（含答案高亮）</h3><div class="passage-text" id="cloze-filled"></div></div>';
    c.innerHTML=h;
    let txt=p.text, idx=0;
    txt=txt.replace(/______/g,()=>{
      const ans=p.words.find(w=>w.l===p.answers[idx]);
      idx++;
      return '<span class="highlight">'+ans.w+'</span>';
    });
    document.getElementById('cloze-filled').innerHTML=txt.replace(/\n/g,'<br>');
    return;
  }

  let h='<h2>选词填空 <span class="text-sub">- '+p.title+' ('+doneCount+'/10)</span></h2>'+
  '<div class="passage-nav">'+D.cloze.map((x,i)=>'<button class="passage-btn'+(i===clozePid?' active':'')+'" onclick="clozePid='+i+';renderCloze(document.getElementById(\'main-content\'))">'+x.title+'</button>').join('')+'</div>'+
  '<div class="card"><h3>选项词库</h3><div class="word-tags">'+p.words.map(w=>'<span class="word-tag">'+w.l+'. '+w.w+' <small>('+w.c+')</small></span>').join('')+'</div></div>'+
  '<div class="card"><h3>原文</h3><div class="passage-text" id="cloze-text"></div></div>'+
  '<div class="btn-group"><button class="btn btn-primary" onclick="checkCloze('+p.id+')">提交答案</button>'+
  '<button class="btn btn-outline" onclick="resetCloze('+p.id+')">重置本篇</button>'+
  '<button class="btn btn-outline" onclick="showClozeAnswers('+p.id+')">直接显示答案</button></div>'+
  '<div id="cloze-result"></div>';
  c.innerHTML=h;

  let txt='', bi=0;
  const parts=p.text.split(/(______)/g);
  parts.forEach(part=>{
    if(part==='______'){
      const saved=state.cloze[p.id+'_'+bi];
      const opts=p.words.map(w=>'<option value="'+w.l+'"'+(saved===w.l?' selected':'')+'>'+w.l+'. '+w.w+'</option>').join('');
      const cls=saved?(saved===p.answers[bi]?'correct-sel':'wrong-sel'):'';
      txt+='<select class="inline-select '+cls+'" id="cloze-sel-'+bi+'"'+(saved?' disabled':'')+'>'+opts+'</select>';
      bi++;
    }else{txt+=part.replace(/\n/g,'<br>');}
  });
  document.getElementById('cloze-text').innerHTML=txt;
  if(allDone) showClozeResults(p);
}

function checkCloze(pid){
  const p=D.cloze.find(x=>x.id===pid);
  removeWrongs('cloze',pid);
  p.answers.forEach((ans,i)=>{
    const sel=document.getElementById('cloze-sel-'+i);
    if(sel&&!sel.disabled){
      const val=sel.value;
      state.cloze[pid+'_'+i]=val;
      sel.disabled=true;
      sel.classList.add(val===ans?'correct-sel':'wrong-sel');
      addWrong('cloze',pid,i,val||'未选',ans,'第'+(i+1)+'空',p.explanations[i]);
    }
  });
  saveState();
  showClozeResults(p);
}

function showClozeResults(p){
  const allDone=p.answers.every((_,i)=>state.cloze[p.id+'_'+i]);
  let h='';
  p.answers.forEach((ans,i)=>{
    const user=state.cloze[p.id+'_'+i];
    const ok=user===ans;
    h+='<div class="question-block '+(ok?'correct':'wrong')+'"><div class="q-num">第'+(i+1)+'空 <span class="result-badge '+(ok?'correct':'wrong')+'">'+(ok?'✓ 正确':'✗ 错误')+'</span>'+(ok?'':' 你的答案: '+(user||'未选')+' → 正确答案: '+ans+'. '+p.words.find(w=>w.l===ans).w)+'</div><div class="explanation show"><strong>解析：</strong>'+p.explanations[i]+'</div></div>';
  });
  // Auto-next
  if(allDone&&clozePid<D.cloze.length-1){
    h+='<div class="auto-next-bar"><div class="done-msg">本篇已完成！</div>'+
      '<button class="btn btn-primary" onclick="clozePid='+(clozePid+1)+';navigate(\'cloze\')">下一篇章 →</button></div>';
  }else if(allDone){
    h+='<div class="auto-next-bar"><div class="done-msg">全部选词填空已完成！</div></div>';
  }
  document.getElementById('cloze-result').innerHTML=h;
}

function resetCloze(pid){
  const p=D.cloze.find(x=>x.id===pid);
  p.answers.forEach((_,i)=>{delete state.cloze[pid+'_'+i];});
  removeWrongs('cloze',pid);
  saveState();
  renderCloze(document.getElementById('main-content'));
}

function showClozeAnswers(pid){
  const p=D.cloze.find(x=>x.id===pid);
  removeWrongs('cloze',pid);
  p.answers.forEach((ans,i)=>{
    const sel=document.getElementById('cloze-sel-'+i);
    if(sel&&!sel.disabled){sel.value=ans;sel.disabled=true;sel.classList.add('correct-sel');state.cloze[pid+'_'+i]=ans;}
  });
  saveState();
  showClozeResults(p);
}

// ==================== LONG READING ====================
let lrPid=0;

function highlightSignal(text, signal){
  if(!signal) return text;
  let result=text;
  const words=signal.split(/[,，\/→、]/);
  words.forEach(w=>{
    w=w.trim();
    if(w.length>=2){
      const escaped=w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      result=result.replace(new RegExp('('+escaped+')','gi'),'<span class="signal-hl">$1</span>');
    }
  });
  return result;
}

function renderLongRead(c){
  const p=D.longread[lrPid];
  const doneCount=p.questions.filter(q=>state.longread[p.id+'_'+q.num]).length;

  if(mode==='memory'){
    let h='<h2>长篇阅读 <span class="text-sub">- 快速记忆</span></h2>'+
    '<div class="passage-nav">'+D.longread.map((x,i)=>'<button class="passage-btn'+(i===lrPid?' active':'')+'" onclick="lrPid='+i+';renderLongRead(document.getElementById(\'main-content\'))">'+x.exam+'<br><small>'+x.title.substring(0,22)+'</small></button>').join('')+'</div>'+
    '<div class="card"><h3>答案速记表</h3>'+
    '<table class="cheat-table"><tr><th>题号</th><th>答</th><th>信号词链</th><th>原文关键句</th></tr>'+
    p.questions.map(q=>'<tr><td class="ans-col">'+q.num+'</td><td class="ans-col">'+q.answer+'</td><td style="font-size:12px">'+q.signal+'</td><td style="font-size:12px">'+q.clue.substring(0,80)+'</td></tr>').join('')+
    '</table></div>'+
    (p.summaries?'<div class="card"><h3>原文段落 & 中文摘要</h3>'+p.paragraphs.map((pa,i)=>{
      const isAnswer=p.questions.some(q=>q.answer===pa.label);
      const summary=p.summaries[i]||'';
      return '<div class="para-block'+(isAnswer?' para-answer':'')+'">'+
        '<span class="plabel">['+pa.label+']</span> '+
        (isAnswer?'<span class="answer-marker">出题段落</span> ':'')+
        '<span class="para-summary">'+summary+'</span>'+
        '<div class="para-text">'+pa.text+'</div>'+
        '</div>';
    }).join('')+'</div>':'')+
    '<div class="btn-group"><button class="btn btn-primary" onclick="lrFlashcard('+p.id+')">闪卡模式</button></div>'+
    '<div id="lr-flash"></div>';
    c.innerHTML=h;return;
  }

  let h='<h2>长篇阅读 <span class="text-sub">- '+p.exam+': '+p.title+' ('+doneCount+'/'+p.questions.length+')</span></h2>'+
  '<div class="passage-nav">'+D.longread.map((x,i)=>'<button class="passage-btn'+(i===lrPid?' active':'')+'" onclick="lrPid='+i+';renderLongRead(document.getElementById(\'main-content\'))">'+x.exam+'<br><small>'+x.title.substring(0,22)+'</small></button>').join('')+'</div>'+
  '<div class="card"><h3>原文段落</h3><div class="passage-text">'+p.paragraphs.map(pa=>'<p><span class="plabel">['+pa.label+']</span> '+pa.text+'</p>').join('')+'</div></div>'+
  '<div class="card"><h3>题目（点击段落按钮匹配）</h3>'+
  '<div class="shortcut-bar" style="justify-content:flex-start;margin-bottom:8px"><kbd>1</kbd>-<kbd>'+Math.min(4,p.paragraphs.length)+'</kbd> 快速选择段落</div>'+
  p.questions.map(q=>{
    const saved=state.longread[p.id+'_'+q.num];
    const ok=saved===q.answer;
    return '<div class="question-block'+(saved?(ok?' correct':' wrong'):'')+'" id="lr-q-'+q.num+'">'+
      '<div class="q-num">第'+q.num+'题 '+(saved?'<span class="result-badge '+(ok?'correct':'wrong')+'">'+(ok?'✓ 正确':'✗ 你的:'+saved)+'</span>':'')+'</div>'+
      '<div class="q-text">'+highlightSignal(q.text,q.signal)+'</div>'+
      (saved
        ?'<div class="explanation show"><strong>正确答案：段落 '+q.answer+'</strong><br>原文依据：'+q.clue+'<br>信号词：'+q.signal+'</div>'
        :'<div class="options">'+p.paragraphs.map(pa=>'<button class="opt-btn" onclick="answerLR('+p.id+','+q.num+',\''+pa.label+'\')">段落 '+pa.label+'</button>').join('')+'</div>')+
    '</div>';
  }).join('')+
  '</div>'+
  '<div class="btn-group"><button class="btn btn-outline" onclick="resetLR('+p.id+')">重置本篇</button></div>';
  c.innerHTML=h;

  // Auto-next if all done
  if(doneCount===p.questions.length&&lrPid<D.longread.length-1){
    const resultEl=document.getElementById('main-content');
    const bar=document.createElement('div');
    bar.className='auto-next-bar';
    bar.innerHTML='<div class="done-msg">本篇已完成！</div><button class="btn btn-primary" onclick="lrPid='+(lrPid+1)+';navigate(\'longread\')">下一篇章 →</button>';
    resultEl.appendChild(bar);
  }
}

function answerLR(pid,qnum,answer){
  const p=D.longread.find(x=>x.id===pid);
  const q=p.questions.find(x=>x.num===qnum);
  state.longread[pid+'_'+qnum]=answer;
  addWrong('longread',pid,qnum,answer,q.answer,q.text,'正确答案: 段落 '+q.answer+' | 信号词: '+q.signal);
  saveState();
  renderLongRead(document.getElementById('main-content'));
}

function resetLR(pid){
  const p=D.longread.find(x=>x.id===pid);
  p.questions.forEach(q=>{delete state.longread[pid+'_'+q.num];});
  removeWrongs('longread',pid);
  saveState();
  renderLongRead(document.getElementById('main-content'));
}

let lrFlashIdx=0;
function lrFlashcard(pid){
  const p=D.longread.find(x=>x.id===pid);
  const q=p.questions[lrFlashIdx];
  document.getElementById('lr-flash').innerHTML=
    '<div class="flashcard mt-16"><div class="front">第'+q.num+'题</div>'+
    '<div style="font-size:16px">'+q.text+'</div>'+
    '<div class="hint" id="lr-hint" style="display:none">'+q.signal+'</div>'+
    '<div class="back" id="lr-back" style="display:none">段落 <b>'+q.answer+'</b><br><small>'+q.clue+'</small></div>'+
    '<div class="btn-group">'+
      '<button class="btn btn-outline btn-sm" onclick="document.getElementById(\'lr-hint\').style.display=\'block\'">提示</button>'+
      '<button class="btn btn-primary btn-sm" onclick="document.getElementById(\'lr-back\').style.display=\'block\';document.getElementById(\'lr-hint\').style.display=\'block\'">显示答案</button>'+
      '<button class="btn btn-sm btn-outline" onclick="lrFlashIdx=Math.min('+(p.questions.length-1)+',lrFlashIdx+1);lrFlashcard('+pid+')">下一题 →</button>'+
    '</div>'+
    '<div class="text-sub">'+(lrFlashIdx+1)+' / '+p.questions.length+'</div></div>';
}

// ==================== CAREFUL READING ====================
let crPid=0;

function renderCareful(c){
  const p=D.careful[crPid];
  const doneCount=p.questions.filter(q=>state.careful[p.id+'_'+q.num]).length;

  if(mode==='memory'){
    let h='<h2>仔细阅读 <span class="text-sub">- 快速记忆</span></h2>'+
    '<div class="passage-nav">'+D.careful.map((x,i)=>'<button class="passage-btn'+(i===crPid?' active':'')+'" onclick="crPid='+i+';renderCareful(document.getElementById(\'main-content\'))">'+x.exam+'<br><small>'+x.title.substring(0,22)+'</small></button>').join('')+'</div>'+
    '<div class="card"><h3>答案速记表</h3>'+
    '<table class="cheat-table"><tr><th>题号</th><th>答案</th><th>题目关键信息</th><th>解析</th></tr>'+
    p.questions.map(q=>'<tr><td class="ans-col">'+q.num+'</td><td class="ans-col">'+q.answer+'</td><td style="font-size:12px">'+q.text.substring(0,70)+'</td><td style="font-size:12px">'+(q.explanation||'').substring(0,60)+'</td></tr>').join('')+
    '</table></div>'+
    (p.summaries?'<div class="card"><h3>原文段落 & 中文摘要</h3>'+p.paragraphs.map((t,i)=>{
      const summary=p.summaries[i]||'';
      return '<div class="para-block">'+
        '<span class="para-summary">'+(i+1)+'. '+summary+'</span>'+
        '<div class="para-text">'+t+'</div>'+
        '</div>';
    }).join('')+'</div>':'')+
    '<div class="btn-group"><button class="btn btn-primary" onclick="crFlashcard('+p.id+')">闪卡模式</button></div>'+
    '<div id="cr-flash"></div>';
    c.innerHTML=h;return;
  }

  let h='<h2>仔细阅读 <span class="text-sub">- '+p.exam+': '+p.title+' ('+doneCount+'/'+p.questions.length+')</span></h2>'+
  '<div class="passage-nav">'+D.careful.map((x,i)=>'<button class="passage-btn'+(i===crPid?' active':'')+'" onclick="crPid='+i+';renderCareful(document.getElementById(\'main-content\'))">'+x.exam+'<br><small>'+x.title.substring(0,22)+'</small></button>').join('')+'</div>'+
  '<div class="card"><h3>原文</h3><div class="passage-text">'+p.paragraphs.map(t=>'<p>'+t+'</p>').join('')+'</div></div>'+
  '<div class="card"><h3>题目</h3>'+
  '<div class="shortcut-bar" style="justify-content:flex-start;margin-bottom:8px"><kbd>1</kbd>-<kbd>4</kbd> 快速选择ABCD</div>'+
  p.questions.map(q=>{
    const saved=state.careful[p.id+'_'+q.num];
    const ok=saved===q.answer;
    return '<div class="question-block'+(saved?(ok?' correct':' wrong'):'')+'" id="cr-q-'+q.num+'">'+
      '<div class="q-num">第'+q.num+'题 '+(saved?'<span class="result-badge '+(ok?'correct':'wrong')+'">'+(ok?'✓':'✗ 你的:'+saved)+'</span>':'')+'</div>'+
      '<div class="q-text">'+q.text+'</div>'+
      (saved
        ?'<div class="explanation show"><strong>正确答案：'+q.answer+'</strong> — '+q.options.find(o=>o.l===q.answer).text+'<br>'+(q.explanation||'')+'</div>'
        :'<div class="options">'+q.options.map(o=>'<button class="opt-btn" onclick="answerCR('+p.id+','+q.num+',\''+o.l+'\')">'+o.l+') '+o.text+'</button>').join('')+'</div>')+
    '</div>';
  }).join('')+
  '</div>'+
  '<div class="btn-group"><button class="btn btn-outline" onclick="resetCR('+p.id+')">重置本篇</button></div>';
  c.innerHTML=h;

  // Auto-next if all done
  if(doneCount===p.questions.length&&crPid<D.careful.length-1){
    const resultEl=document.getElementById('main-content');
    const bar=document.createElement('div');
    bar.className='auto-next-bar';
    bar.innerHTML='<div class="done-msg">本篇已完成！</div><button class="btn btn-primary" onclick="crPid='+(crPid+1)+';navigate(\'careful\')">下一篇章 →</button>';
    resultEl.appendChild(bar);
  }
}

function answerCR(pid,qnum,answer){
  const p=D.careful.find(x=>x.id===pid);
  const q=p.questions.find(x=>x.num===qnum);
  state.careful[pid+'_'+qnum]=answer;
  addWrong('careful',pid,qnum,answer,q.answer,q.text,(q.explanation||'正确答案: '+q.answer));
  saveState();
  renderCareful(document.getElementById('main-content'));
}

function resetCR(pid){
  const p=D.careful.find(x=>x.id===pid);
  p.questions.forEach(q=>{delete state.careful[pid+'_'+q.num];});
  removeWrongs('careful',pid);
  saveState();
  renderCareful(document.getElementById('main-content'));
}

let crFlashIdx=0;
function crFlashcard(pid){
  const p=D.careful.find(x=>x.id===pid);
  const q=p.questions[crFlashIdx];
  document.getElementById('cr-flash').innerHTML=
    '<div class="flashcard mt-16"><div class="front">第'+q.num+'题</div>'+
    '<div style="font-size:16px">'+q.text+'</div>'+
    '<div class="back" id="cr-back" style="display:none"><b>'+q.answer+'</b>. '+q.options.find(o=>o.l===q.answer).text+'<br><small>'+(q.explanation||'')+'</small></div>'+
    '<div class="btn-group">'+
      '<button class="btn btn-primary btn-sm" onclick="document.getElementById(\'cr-back\').style.display=\'block\'">显示答案</button>'+
      '<button class="btn btn-sm btn-outline" onclick="crFlashIdx=Math.min('+(p.questions.length-1)+',crFlashIdx+1);crFlashcard('+pid+')">下一题 →</button>'+
    '</div>'+
    '<div class="text-sub">'+(crFlashIdx+1)+' / '+p.questions.length+'</div></div>';
}

// ==================== TRANSLATION ====================
function renderTrans(c){
  const highlightIdx=(typeof transPid!=='undefined')?transPid:-1;
  if(mode==='memory'){
    let h='<h2>翻译 <span class="text-sub">- 快速记忆模式</span></h2><p class="section-intro">共5道翻译题，考试原题。重点记忆关键句型和高频表达。</p>';
    D.trans.forEach((t,i)=>{
      const done=state.trans[i];
      h+='<div class="card trans-block" id="trans-item-'+i+'" style="'+(i===highlightIdx?'border:2px solid var(--accent)':'')+'"><h3>'+(done?'✓ ':'')+'第'+(i+1)+'题</h3>'+
      '<div class="trans-zh">'+t.cn+'</div>'+
      '<div class="trans-en show">'+t.en.replace(/\n/g,'<br>')+'</div>'+
      (t.keyPatterns?'<div style="margin-top:8px"><strong>关键句型：</strong>'+t.keyPatterns+'</div>':'')+
      '</div>';
    });
    c.innerHTML=h;
    if(highlightIdx>=0) document.getElementById('trans-item-'+highlightIdx)?.scrollIntoView({behavior:'smooth'});
    return;
  }

  let h='<h2>翻译 <span class="text-sub">- 认真学习模式</span></h2><p class="section-intro">共5道翻译题，来自考试原题。通过渐进提示逐步掌握翻译技巧：先看关键词，再看句型，最后看答案。</p>';
  D.trans.forEach((t,i)=>{
    h+='<div class="card trans-block" id="trans-item-'+i+'" style="'+(i===highlightIdx?'border:2px solid var(--accent)':'')+'"><h3>第'+(i+1)+'题</h3>'+
    '<div class="trans-zh">'+t.cn+'</div>'+
    (t.hints?'<div class="hint-row">'+
      '<button class="hint-btn" onclick="var n=document.getElementById(\'hint-k-'+i+'\');n.classList.toggle(\'show\');this.textContent=n.classList.contains(\'show\')?\'隐藏关键词\':\'提示1：关键词\'">提示1：关键词</button>'+
      '<button class="hint-btn" onclick="var n=document.getElementById(\'hint-s-'+i+'\');n.classList.toggle(\'show\');this.textContent=n.classList.contains(\'show\')?\'隐藏句型\':\'提示2：句型结构\'">提示2：句型结构</button>'+
      '<button class="hint-btn" onclick="var n=document.getElementById(\'hint-f-'+i+'\');n.classList.toggle(\'show\');this.textContent=n.classList.contains(\'show\')?\'隐藏答案\':\'提示3：完整答案\'">提示3：完整答案</button>'+
      '</div>':'')+
    (t.hints?'<div class="hint-reveal k" id="hint-k-'+i+'"><strong>关键词汇：</strong>'+t.hints.k+'</div>':'')+
    (t.hints?'<div class="hint-reveal s" id="hint-s-'+i+'"><strong>句型结构：</strong><br>'+t.hints.s+'</div>':'')+
    '<div class="hint-reveal f" id="hint-f-'+i+'"><strong>完整答案：</strong><br>'+t.en.replace(/\n/g,'<br>')+'</div>'+
    (t.keyPatterns?'<div style="margin-top:8px"><strong>关键句型：</strong>'+t.keyPatterns+'</div>':'')+
    '</div>';
  });
  c.innerHTML=h;
  if(highlightIdx>=0) document.getElementById('trans-item-'+highlightIdx)?.scrollIntoView({behavior:'smooth'});
}

// ==================== ESSAY ====================
function renderEssay(c){
  const highlightIdx=(typeof essayPid!=='undefined')?essayPid:-1;

  // Universal patterns section
  const patternsSection=(D.essayPatterns&&D.essayPatterns.length>0)
    ?'<div class="card" style="margin-bottom:16px"><h3>万能句型库 <span class="text-sub">- 考场直接套用</span></h3>'+
      D.essayPatterns.map(cat=>'<div class="pattern-cat"><h4>'+cat.cat+'</h4>'+
        cat.patterns.map(p=>'<div class="pattern-card"><div class="p-en">'+p.en+'</div><div class="p-zh">'+p.zh+'</div><div class="p-use">'+p.use+'</div></div>').join('')+
        '</div>').join('')+
      '</div>'
    :'';

  if(mode==='memory'){
    let h='<h2>作文 <span class="text-sub">- 快速记忆模式</span></h2><p class="section-intro">共10道作文题，覆盖5个单元。重点记忆核心词汇+三段式框架，考场直接套用。</p>'+
    patternsSection;
    D.essay.forEach((e,i)=>{
      h+='<div class="card essay-card" id="essay-item-'+i+'" style="'+(i===highlightIdx?'border:2px solid var(--accent)':'')+'"><div class="essay-topic">题目'+(i+1)+'：'+e.topic+'</div>'+
      '<div><strong>题型：</strong>'+e.type+' | <strong>单元：</strong>'+e.unit+'</div>'+
      '<div class="word-tags">'+(e.keywords||[]).map(k=>'<span class="word-tag">'+k+'</span>').join('')+'</div>'+
      '<div style="margin-top:8px"><strong>框架：</strong>'+e.structure+'</div>'+
      '<div class="essay-sample show" style="margin-top:8px"><strong>参考范文：</strong><br>'+e.sample.replace(/\n/g,'<br>')+'</div>'+
      '</div>';
    });
    c.innerHTML=h;
    if(highlightIdx>=0) document.getElementById('essay-item-'+highlightIdx)?.scrollIntoView({behavior:'smooth'});
    return;
  }

  let h='<h2>作文 <span class="text-sub">- 认真学习模式</span></h2><p class="section-intro">共10道作文题，覆盖5个单元。先看题目自己构思，再参考范文。万能句型库可帮助快速搭建文章框架。</p>'+
  patternsSection;
  D.essay.forEach((e,i)=>{
    h+='<div class="card essay-card" id="essay-item-'+i+'" style="'+(i===highlightIdx?'border:2px solid var(--accent)':'')+'"><div class="essay-topic">题目'+(i+1)+'：'+e.topic+'</div>'+
    '<div><strong>题型：</strong>'+e.type+' | <strong>单元：</strong>'+e.unit+'</div>'+
    '<div class="word-tags">'+(e.keywords||[]).map(k=>'<span class="word-tag">'+k+'</span>').join('')+'</div>'+
    '<div style="margin-top:8px"><strong>框架：</strong>'+e.structure+'</div>'+
    '<button class="btn btn-primary btn-sm mt-16" onclick="var n=this.nextElementSibling;n.classList.toggle(\'show\');this.textContent=n.classList.contains(\'show\')?\'隐藏范文\':\'显示参考范文\'">显示参考范文</button>'+
    '<div class="essay-sample">'+e.sample.replace(/\n/g,'<br>')+'</div>'+
    '</div>';
  });
  c.innerHTML=h;
  if(highlightIdx>=0) document.getElementById('essay-item-'+highlightIdx)?.scrollIntoView({behavior:'smooth'});
}

// ==================== INIT ====================
navigate('dashboard');
