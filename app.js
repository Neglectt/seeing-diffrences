(() => {
  const $ = id => document.getElementById(id);
  if (!window.Chess) { $("coach-heading").textContent="Board library didn't load"; $("coach-text").textContent="Please refresh while connected to the internet."; return; }
  const game = new Chess();
  const symbols = {wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
  let selected=null, legal=[], flipped=false, hintVisible=false, pendingPromotion=null, lastMove=null;
  const files="abcdefgh";
  const coach = (heading, text) => { $("coach-heading").textContent=heading; $("coach-text").textContent=text; };
  const squareName=(r,c)=>files[c]+(8-r);
  function render(){
    const board=$("board"); board.innerHTML="";
    const arr=game.board();
    for(let vr=0;vr<8;vr++) for(let vc=0;vc<8;vc++){
      const r=flipped?7-vr:vr, c=flipped?7-vc:vc, sq=squareName(r,c), p=arr[r][c];
      const b=document.createElement("button"); b.className="square "+((r+c)%2?"dark":"light");
      b.setAttribute("role","gridcell"); b.setAttribute("aria-label",sq+(p? " "+(p.color==="w"?"white ":"black ")+p.type:" empty"));
      if(selected===sq)b.classList.add("selected");
      if(legal.some(m=>m.to===sq))b.classList.add(p?"capture":"legal");
      if(p){const span=document.createElement("span");span.className="piece "+(p.color==="w"?"white":"black");span.textContent=symbols[p.color+p.type];b.append(span);}
      if((!flipped&&vr===7)|| (flipped&&vr===0)){const coord=document.createElement("span");coord.className="coord";coord.textContent=files[c];b.append(coord);}
      if((!flipped&&vc===0)||(flipped&&vc===7)){const coord=document.createElement("span");coord.className="coord";coord.style.left="auto";coord.style.right="4px";coord.style.top="auto";coord.style.bottom="3px";coord.textContent=8-r;b.append(coord);}
      b.addEventListener("click",()=>tap(sq));board.append(b);
    }
    $("turn-label").textContent=game.turn()==="w"?"White":"Black";
    $("position-label").textContent=game.history().length?game.history().length+" ply played":"Starting position";
    $("move-count").textContent=game.history().length+" half-moves";
    const hist=game.history(); $("move-list").innerHTML="";
    if(!hist.length){const li=document.createElement("li");li.className="empty";li.textContent="Your moves will appear here."; $("move-list").append(li);}
    hist.forEach((m,i)=>{if(i%2===0){const li=document.createElement("li");li.textContent=(Math.floor(i/2)+1)+". "+m;$("move-list").append(li);}else{$("move-list").lastChild.textContent+="  "+m;}});
  }
  function tap(sq){
    if(game.game_over())return;
    const piece=game.get(sq);
    if(selected && legal.some(m=>m.to===sq)){
      const move=legal.find(m=>m.to===sq);
      if(move.flags.includes("p")){pendingPromotion={from:selected,to:sq};$("promotion").classList.remove("hidden");return;}
      play(selected,sq);return;
    }
    if(piece && piece.color===game.turn()){selected=sq;legal=game.moves({square:sq,verbose:true});}
    else {selected=null;legal=[];}
    render();
  }
  function play(from,to,promotion="q"){
    const before=game.fen(); const mover=game.turn(); const piece=game.get(from); const sanMove=game.move({from,to,promotion});
    if(!sanMove)return;
    lastMove={before,move:sanMove}; selected=null;legal=[]; $("promotion").classList.add("hidden"); render();
    explainMove(sanMove,piece,mover); askEngine();
  }
  document.querySelectorAll("[data-piece]").forEach(b=>b.addEventListener("click",()=>{if(pendingPromotion){const p=pendingPromotion;pendingPromotion=null;play(p.from,p.to,b.dataset.piece);}}));
  $("promotion").addEventListener("click",e=>{if(e.target.id==="promotion"){$("promotion").classList.add("hidden");pendingPromotion=null;}});
  function explainMove(m,piece,mover){
    let title="Nice move."; let explanation="";
    const names={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"};
    if(m.flags.includes("k")||m.flags.includes("q")){title="Your king is castled.";explanation="Castling moves your king to safety and brings a rook toward the centre. It's one of the most useful ways to protect your king.";}
    else if(m.captured){title="You captured a piece.";explanation="You took your opponent's "+names[m.captured]+". Before capturing, it's always worth checking whether your own piece can be recaptured.";}
    else if(piece.type==="p"&&["d4","e4","d5","e5"].includes(m.to)){title="You are fighting for the centre.";explanation="Central pawns influence important squares and make it easier for your other pieces to become active.";}
    else if(piece.type==="n"||piece.type==="b"){title="You developed a piece.";explanation="Getting knights and bishops off their starting squares helps you control more squares and prepares you to castle.";}
    else if(m.flags.includes("e")){title="En passant!";explanation="This special pawn capture is only possible immediately after an enemy pawn advances two squares past your pawn.";}
    else {title="A move with a purpose.";explanation="Every move changes which squares your pieces control. Look for threats, undefended pieces, and ways to improve your least active piece.";}
    if(m.san.includes("+")){title="Check!";explanation+=" You also gave check, so your opponent must deal with the attack on their king.";}
    if(m.san.includes("#")){title="Checkmate!";explanation="The king is in check and has no legal escape. That's the end of the game — well played!";}
    coach(title,explanation);
    $("hint-text").textContent="Tap “Show hint” for a simple idea to look for in this position.";
    $("engine-text").textContent="Checking for a strong continuation…";
    if(game.in_checkmate()){$("engine-text").textContent="Game over: checkmate.";}
    else if(game.in_draw()){$("engine-text").textContent="The game is drawn.";}
  }
  async function askEngine(){
    if(game.game_over())return;
    const fen=encodeURIComponent(game.fen());
    $("engine-status").innerHTML="<i></i> Looking for analysis…";
    try{
      const res=await fetch("https://lichess.org/api/cloud-eval?fen="+fen+"&multiPv=2",{headers:{Accept:"application/json"}});
      if(!res.ok)throw new Error("No cloud analysis for this position");
      const data=await res.json();
      if(data.pvs&&data.pvs.length){
        const best=data.pvs[0].moves.split(" ")[0];
        $("engine-text").textContent="Stockfish cloud analysis suggests "+best.slice(0,2)+" → "+best.slice(2,4)+". Evaluation: "+(data.pvs[0].cp!=null?(data.pvs[0].cp/100).toFixed(2)+" pawns": "mate in "+Math.abs(data.pvs[0].mate))+". This is a strong candidate, not the only move worth considering.";
        $("engine-status").innerHTML="<i></i> Analysis found";
      }else throw new Error("No lines returned");
    }catch(e){
      $("engine-text").textContent="No stored Stockfish analysis is available for this exact position. Keep learning the basics: check for checks, captures, and threats before choosing a move.";
      $("engine-status").innerHTML="<i></i> Coach mode";
    }
  }
  $("hint-btn").addEventListener("click",()=>{
    hintVisible=!hintVisible;
    if(!hintVisible){$("hint-text").textContent="Tap “Show hint” for a simple idea to look for in this position."; $("hint-btn").textContent="Show hint";return;}
    $("hint-btn").textContent="Hide hint";
    const moves=game.moves({verbose:true});
    if(game.game_over()){$("hint-text").textContent="The game is over. Start a new game to keep practising.";return;}
    const checks=moves.filter(m=>m.san.includes("+"));
    const captures=moves.filter(m=>m.captured);
    if(checks.length)$("hint-text").textContent="Look at the checking moves first. A check forces your opponent to respond to the king's safety.";
    else if(captures.length)$("hint-text").textContent="Check whether any captures are safe. Count what could take your piece back before you commit.";
    else if(game.turn()==="w"||game.turn()==="b")$("hint-text").textContent="Try to develop a knight or bishop, or improve a piece that is still on its starting square. Avoid moving the same piece repeatedly without a reason.";
  });
  $("undo-btn").addEventListener("click",()=>{if(game.history().length){game.undo();game.undo();selected=null;legal=[];render();coach("Move taken back.","Try a different idea. Look at the centre, your king's safety, and any pieces that might be under attack.");$("engine-text").textContent="Make another move to request an engine lookup."; $("engine-status").innerHTML="<i></i> Coach ready";}});
  $("new-btn").addEventListener("click",()=>{game.reset();selected=null;legal=[];lastMove=null;render();coach("Fresh board, fresh ideas.","Start by moving a pawn toward the centre. Then develop your knights and bishops before bringing your queen out.");$("hint-text").textContent="Try clicking a white pawn, then a highlighted square.";$("engine-text").textContent="After a move, the coach will look for a strong continuation when an analysis is available.";$("engine-status").innerHTML="<i></i> Coach ready";});
  $("flip-btn").addEventListener("click",()=>{flipped=!flipped;render();});
  render();
})();