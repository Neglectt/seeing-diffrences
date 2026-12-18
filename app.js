(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  if (!window.Chess) {
    $("coach-heading").textContent = "The chess rules library did not load";
    $("coach-text").textContent = "Check your internet connection and refresh the page.";
    return;
  }

  const openings = [
    {
      id:"italian", name:"Italian Game", idea:"Develop quickly, fight for the centre, and aim the bishop at the sensitive f7-square.",
      moves:[
        ["e2e4","Take space in the centre and open lines for your queen and bishop."],
        ["e7e5","Black contests the centre symmetrically."],
        ["g1f3","Develop the knight and attack the e5-pawn."],
        ["b8c6","Defend e5 and develop a knight toward the centre."],
        ["f1c4","The Italian bishop looks toward f7, a natural early target."],
        ["f8c5","Black mirrors the development and puts pressure on the centre."],
        ["c2c3","Support the d4 advance and prepare a stronger central pawn presence."],
        ["g8f6","Develop while attacking the e4-pawn."],
        ["d2d3","Support the centre and open the dark-squared bishop."]
      ]
    },
    {
      id:"queens", name:"Queen's Gambit", idea:"Offer the c-pawn to build a strong centre and develop smoothly.",
      moves:[
        ["d2d4","Claim central space and open the dark-squared bishop."],
        ["d7d5","Black stakes a claim in the centre."],
        ["c2c4","Challenge the d5-pawn. This is the Queen's Gambit offer."],
        ["e7e6","Black supports the centre and opens the light-squared bishop."],
        ["b1c3","Develop a knight and increase pressure on d5."],
        ["g8f6","Develop and contest the central squares."],
        ["c1g5","Pin the f6-knight to the queen on d8."],
        ["b8d7","Develop while adding support to the centre."],
        ["e2e3","Strengthen d4 and prepare to develop the other bishop."],
        ["f8e7","Break the pin and prepare to castle."]
      ]
    },
    {
      id:"sicilian", name:"Sicilian Defence", idea:"Black challenges White's e4-pawn from the side, creating an unbalanced fight for the centre.",
      moves:[
        ["e2e4","White takes central space with the king's pawn."],
        ["c7c5","The Sicilian challenges d4 from the c-file instead of mirroring e5."],
        ["g1f3","Develop and prepare to occupy the centre with d4."],
        ["d7d6","Support the c5-pawn and control e5."],
        ["d2d4","White challenges the centre immediately."],
        ["c5d4","Black captures the d4-pawn and opens the c-file."],
        ["f3d4","White recaptures with a developed knight."],
        ["g8f6","Black develops and attacks the e4-pawn."],
        ["b1c3","White supports e4 and develops another piece."]
      ]
    },
    {
      id:"ruy", name:"Ruy Lopez", idea:"Pressure the knight that supports e5, develop calmly, and prepare to castle.",
      moves:[
        ["e2e4","Claim the centre and open lines for development."],
        ["e7e5","Black contests the centre."],
        ["g1f3","Attack e5 while developing."],
        ["b8c6","Defend e5 and develop."],
        ["f1b5","The bishop pressures the knight that supports the e5-pawn."],
        ["a7a6","Ask the bishop to make a decision."],
        ["b5a4","Keep the bishop active on the diagonal."],
        ["g8f6","Develop and add pressure to e4."],
        ["e1g1","Castle to safety and connect the rook."],
        ["f8e7","Develop, prepare to castle, and keep the centre solid."],
        ["d2d3","Support the centre and open the c1-bishop."],
        ["b7b5","Gain space on the queenside and challenge the bishop."],
        ["a4b3","Retreat the bishop to a useful diagonal."],
        ["d7d6","Support the centre and prepare further development."]
      ]
    },
    {
      id:"french", name:"French Defence", idea:"Black challenges White's centre with ...d5 and creates a strategic pawn structure.",
      moves:[
        ["e2e4","White claims central space."],
        ["e7e6","The French prepares to challenge the centre with ...d5."],
        ["d2d4","White builds a strong two-pawn centre."],
        ["d7d5","Black strikes at e4 immediately."],
        ["b1c3","Defend e4 and develop a knight."],
        ["g8f6","Develop and increase pressure on e4."],
        ["e4e5","Gain space and ask the knight to choose a square."],
        ["f6d7","Retreat the knight to a flexible square."],
        ["f2f4","Support the advanced e5-pawn and hold space."],
        ["c7c5","Black attacks the base of White's pawn chain."]
      ]
    }
  ];

  let opening = openings[0], game = new Chess(), playerColor = "w", mode = "study";
  let stepIndex = 0, selected = null, legal = [], flipped = false, hintSquare = null;
  let lastMove = null, pendingPromotion = null, engineMoves = [], engineRequestId = 0, engineArrowsVisible = false;

  function parseUci(uci) {
    return {from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci.length>4?uci[4]:""};
  }
  function prepareLines() {
    openings.forEach(item => {
      const test = new Chess();
      item.prepared = [];
      item.moves.forEach(pair => {
        const uci = pair[0], parsed = parseUci(uci);
        const legalMove = test.moves({verbose:true}).find(m => m.from === parsed.from && m.to === parsed.to && (!parsed.promotion || m.promotion === parsed.promotion));
        if (!legalMove) throw new Error("Invalid lesson move " + uci + " in " + item.name);
        const candidateMove = {from:parsed.from,to:parsed.to}; if (parsed.promotion) candidateMove.promotion = parsed.promotion; const made = test.move(candidateMove);
        if (!made) throw new Error("Could not apply lesson move " + uci + " in " + item.name);
        item.prepared.push({uci:uci,san:made.san,explanation:pair[1],color:made.color});
      });
    });
  }
  prepareLines();

  function setCoach(title, text, isError) {
    $("coach-heading").textContent = title;
    $("coach-text").textContent = text;
    $("feedback").textContent = text;
    $("feedback").classList.toggle("error", !!isError);
  }
  function moveLabel(index) {
    const m = opening.prepared[index];
    const number = Math.floor(index/2)+1;
    return m.color === "w" ? number + ". " + m.san : number + "... " + m.san;
  }
  function renderLine() {
    const list = $("line-view");
    list.innerHTML = "";
    opening.prepared.forEach((m,i) => {
      const li = document.createElement("li");
      if (i === stepIndex && mode === "study") li.classList.add("active");
      const b = document.createElement("b");
      b.textContent = moveLabel(i);
      const span = document.createElement("span");
      span.textContent = m.explanation;
      li.append(b,span);
      list.append(li);
    });
  }
  function squareDisplay(sq) {
    const file = "abcdefgh".indexOf(sq[0]), row = 8-Number(sq[1]);
    return {x:(flipped?7-file:file)+0.5,y:(flipped?7-row:row)+0.5};
  }
  function renderArrows() {
    const svg = $("arrow-layer");
    svg.innerHTML = "";
    if (mode !== "study") return;
    const arrows = [];
    if (stepIndex < opening.prepared.length) {
      const p = parseUci(opening.prepared[stepIndex].uci);
      arrows.push({from:p.from,to:p.to,color:"#e3a83e",width:0.035});
    }
    if (engineArrowsVisible) {
      const palette = ["#55cda5","#78a7f5","#bb8cdb"];
      engineMoves.forEach((m,i) => {
        if (i < 3 && !arrows.some(a => a.from === m.from && a.to === m.to)) arrows.push({from:m.from,to:m.to,color:palette[i],width:0.025});
      });
    }
    let defs = "<defs>";
    arrows.forEach((a,i) => {
      defs += '<marker id="arrowhead' + i + '" viewBox="0 0 10 10" markerWidth="0.22" markerHeight="0.22" refX="9" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L10 5 L0 10 z" fill="' + a.color + '"/></marker>';
    });
    defs += "</defs>";
    let markup = defs;
    arrows.forEach((a,i) => {
      const s = squareDisplay(a.from), t = squareDisplay(a.to);
      const dx=t.x-s.x, dy=t.y-s.y, len=Math.hypot(dx,dy)||1, inset=.20;
      const x1=s.x+dx/len*inset, y1=s.y+dy/len*inset, x2=t.x-dx/len*inset, y2=t.y-dy/len*inset;
      markup += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + a.color + '" stroke-width="' + a.width + '" stroke-linecap="round" opacity=".78" marker-end="url(#arrowhead' + i + ')"/>';
    });
    svg.innerHTML = markup;
  }
  function renderEngineList() {
    const list = $("engine-lines");
    list.innerHTML = "";
    if (!engineMoves.length) {
      const li = document.createElement("li");
      li.className = "engine-empty";
      li.textContent = $("engine-status").textContent.indexOf("Looking") === 0 ? "Looking for a cached engine evaluation…" : "No cached engine candidates for this exact position. The lesson move is still shown with an arrow.";
      list.append(li);
      return;
    }
    engineMoves.forEach(m => {
      const li = document.createElement("li");
      li.textContent = m.san + (m.score ? " · " + m.score : "");
      list.append(li);
    });
  }
  function render() {
    const board = $("board"), matrix = game.board();
    board.innerHTML = "";
    for (let vr=0; vr<8; vr++) for (let vc=0; vc<8; vc++) {
      const r = flipped ? 7-vr : vr, c = flipped ? 7-vc : vc;
      const sq = "abcdefgh"[c] + (8-r), piece = matrix[r][c];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "square " + ((r+c)%2 ? "dark" : "light");
      b.setAttribute("role","gridcell");
      b.setAttribute("aria-label",sq + (piece ? " " + (piece.color==="w"?"white ":"black ") + piece.type : " empty"));
      b.disabled = mode === "study" || game.turn() !== playerColor || stepIndex >= opening.prepared.length;
      if (selected === sq) b.classList.add("selected");
      if (hintSquare === sq) b.classList.add("hint-source");
      if (legal.some(m => m.to === sq)) b.classList.add(piece ? "capture" : "legal");
      if (lastMove && lastMove.from === sq) b.classList.add("last-from");
      if (lastMove && lastMove.to === sq) b.classList.add("last-to");
      if (piece) {
        const span = document.createElement("span");
        const img = document.createElement("img");
        img.className = "piece";
        img.alt = (piece.color==="w"?"White ":"Black ") + ({k:"king",q:"queen",r:"rook",b:"bishop",n:"knight",p:"pawn"})[piece.type];
        img.draggable = false;
        img.src = "https://lichess1.org/assets/piece/cburnett/" + piece.color + piece.type.toUpperCase() + ".svg";
        b.append(img);
      }
      if ((!flipped && vc===0) || (flipped && vc===7)) {
        const rank = document.createElement("span"); rank.className = "coord"; rank.textContent = String(8-r); b.append(rank);
      }
      if ((!flipped && vr===7) || (flipped && vr===0)) {
        const file = document.createElement("span"); file.className = "coord file"; file.textContent = "abcdefgh"[c]; b.append(file);
      }
      b.addEventListener("click",() => tapSquare(sq));
      board.append(b);
    }
    $("turn-label").textContent = mode === "study"
      ? (stepIndex >= opening.prepared.length ? "Line shown · review or practise" : "Study position · " + (game.turn()==="w"?"White":"Black") + " to move")
      : (stepIndex >= opening.prepared.length ? "Lesson complete" : game.turn()===playerColor ? "Your move · " + (playerColor==="w"?"White":"Black") : "Coach is moving…");
    $("mode-label").textContent = mode === "study" ? "STUDY MODE" : "PRACTICE MODE";
    $("mode-chip").textContent = mode.toUpperCase();
    $("position-label").textContent = mode === "study" ? "Move " + stepIndex + " of " + opening.prepared.length : "Practice · " + stepIndex + " / " + opening.prepared.length + " plies";
    $("progress-text").textContent = (mode === "study" ? "Study step " : "Practice · ") + stepIndex + " of " + opening.prepared.length;
    $("progress-fill").style.width = (stepIndex/opening.prepared.length*100) + "%";
    $("back-btn").disabled = mode !== "study" || stepIndex === 0;
    $("next-btn").classList.toggle("hidden",mode !== "study");
    $("next-btn").disabled = stepIndex >= opening.prepared.length;
    $("hint-btn").classList.toggle("hidden",mode !== "practice");
    $("restart-btn").textContent = mode === "study" ? "Restart line" : "Restart attempt";
    $("review-btn").classList.toggle("hidden",mode !== "practice");
    $("line-card").classList.toggle("hidden",mode !== "study");
    $("engine-box").classList.toggle("hidden",mode !== "study");
    $("hint-box").classList.toggle("hidden",mode !== "practice");
    $("opening-idea").textContent = opening.idea;
    $("engine-arrows-btn").classList.toggle("hidden",mode!=="study");
    $("engine-arrows-btn").setAttribute("aria-pressed",String(engineArrowsVisible));
    $("engine-arrows-btn").textContent = engineArrowsVisible ? "Hide engine arrows" : "Show engine arrows";
    renderArrows();
    if (mode === "study") renderLine();
  }
  function startStudy() {
    const selectedId = $("opening-select").value;
    opening = openings.find(o => o.id === selectedId) || openings[0];
    playerColor = $("color-select").value;
    flipped = playerColor === "b";
    game = new Chess();
    mode = "study";
    stepIndex = 0; selected = null; legal = []; hintSquare = null; lastMove = null; pendingPromotion = null; engineMoves = [];
    $("hint-box").classList.add("hidden");
    $("engine-status").textContent = "Cloud lookup ready";
    $("coach-subtitle").textContent = "Follow the line before trying it alone.";
    setCoach("Start with the idea.", "Step through the moves. The gold arrow shows the lesson's next move; any available engine candidates appear in a different colour.", false);
    $("opening-idea").textContent = opening.idea;
    $("arrow-layer").innerHTML = "";
    render();
    refreshEngine();
  }
  function startPractice() {
    playerColor = $("color-select").value;
    opening = openings.find(o => o.id === $("opening-select").value) || openings[0];
    flipped = playerColor === "b";
    game = new Chess();
    mode = "practice";
    stepIndex = 0; selected = null; legal = []; hintSquare = null; lastMove = null; pendingPromotion = null; engineMoves = [];
    $("coach-subtitle").textContent = "The line is hidden. Recall the moves yourself.";
    $("hint-text").textContent = "Hint highlights only the piece you need to move — never the destination.";
    setCoach("Your turn to recall.", playerColor === "w" ? "Play the first move from memory. The coach will answer as Black using the selected opening line." : "The coach will start as White. Watch the reply, then play Black's next move from memory.", false);
    $("arrow-layer").innerHTML = "";
    render();
    if (game.turn() !== playerColor) window.setTimeout(playCoachMove,450);
  }
  function applyUci(uci) {
    const p = parseUci(uci);
    const move = {from:p.from,to:p.to}; if (p.promotion) move.promotion = p.promotion; return game.move(move);
  }
  function nextStudy() {
    if (mode !== "study" || stepIndex >= opening.prepared.length) return;
    const m = opening.prepared[stepIndex], made = applyUci(m.uci);
    if (!made) {
      setCoach("Lesson line problem", "This move could not be played from the current position. Restart the line and try again.", true);
      return;
    }
    lastMove = {from:made.from,to:made.to};
    stepIndex++;
    setCoach(moveLabel(stepIndex-1) + " — " + (made.color==="w"?"White":"Black"), m.explanation, false);
    if (stepIndex >= opening.prepared.length) {
      setCoach("That's the full line.", "You've seen every move. Now choose Practice from memory to play your colour against the coaching opponent without the move list or arrows.", false);
    }
    render();
    refreshEngine();
  }
  function backStudy() {
    if (mode !== "study" || stepIndex === 0) return;
    const undone = game.undo();
    if (undone) {
      stepIndex--;
      lastMove = null;
      engineMoves = [];
      setCoach("One move back.", "Look at the position again, then use Next move when you're ready.", false);
      render();
      refreshEngine();
    }
  }
  function refreshEngine() {
    const request = ++engineRequestId;
    if (mode !== "study") return;
    const fen = game.fen();
    $("engine-status").textContent = "Looking for analysis…";
    renderEngineList();
    fetch("https://lichess.org/api/cloud-eval?fen=" + encodeURIComponent(fen) + "&multiPv=3", {headers:{Accept:"application/json"}})
      .then(response => { if (!response.ok) throw new Error("No cloud evaluation"); return response.json(); })
      .then(data => {
        if (request !== engineRequestId || mode !== "study" || game.fen() !== fen) return;
        const pvs = Array.isArray(data.pvs) ? data.pvs : [];
        engineMoves = pvs.slice(0,3).map(pv => {
          const uci = (pv.moves || "").split(" ")[0];
          if (!uci || uci.length < 4) return null;
          const p = parseUci(uci), candidate = game.moves({verbose:true}).find(m => m.from === p.from && m.to === p.to && (!p.promotion || m.promotion === p.promotion));
          if (!candidate) return null;
          const score = pv.cp != null ? ((pv.cp/100) > 0 ? "+" : "") + (pv.cp/100).toFixed(2) : pv.mate != null ? "mate " + pv.mate : "";
          return {from:p.from,to:p.to,san:candidate.san,score:score};
        }).filter(Boolean);
        $("engine-status").textContent = engineMoves.length ? "Cached engine lines" : "No cached lines";
        renderEngineList();
        renderArrows();
      })
      .catch(() => {
        if (request !== engineRequestId) return;
        engineMoves = [];
        $("engine-status").textContent = "Lesson arrow available";
        renderEngineList();
        renderArrows();
      });
  }
  function tapSquare(sq) {
    if (mode !== "practice" || game.turn() !== playerColor || stepIndex >= opening.prepared.length) return;
    const piece = game.get(sq);
    if (selected) {
      const candidate = legal.find(m => m.to === sq);
      if (candidate) {
        if (candidate.flags.indexOf("p") !== -1) {
          pendingPromotion = {from:selected,to:sq};
          $("promotion").classList.remove("hidden");
          return;
        }
        attemptMove(selected,sq,"");
        return;
      }
    }
    if (piece && piece.color === playerColor) {
      selected = sq;
      legal = game.moves({square:sq,verbose:true});
    } else {
      selected = null;
      legal = [];
    }
    render();
  }
  function attemptMove(from,to,promotion) {
    const expected = opening.prepared[stepIndex];
    const attempt = from + to + (promotion || "");
    if (!expected || attempt !== expected.uci) {
      selected = null; legal = [];
      render();
      setCoach("Not quite — try again.", "That move is legal, but it isn't the move in this opening line. The board has not changed. Try another move, or use Hint to highlight the piece that moves next.", true);
      return;
    }
    const move = {from:from,to:to}; if (promotion) move.promotion = promotion; const made = game.move(move);
    if (!made) return;
    selected = null; legal = []; hintSquare = null; lastMove = {from:made.from,to:made.to}; stepIndex++;
    $("hint-text").textContent = "Hint highlights only the piece you need to move — never the destination.";
    if (stepIndex >= opening.prepared.length) {
      render();
      setCoach("Opening line mastered!", "You completed the whole line from memory. Restart to try again, or review the moves and explanations.", false);
      return;
    }
    setCoach("Correct — " + made.san, expected.explanation, false);
    render();
    if (game.turn() !== playerColor) window.setTimeout(playCoachMove,550);
  }
  function playCoachMove() {
    if (mode !== "practice" || stepIndex >= opening.prepared.length || game.turn() === playerColor) return;
    const lesson = opening.prepared[stepIndex], made = applyUci(lesson.uci);
    if (!made) {
      setCoach("The coach couldn't continue.", "Restart this attempt to return to the beginning of the selected line.", true);
      return;
    }
    lastMove = {from:made.from,to:made.to};
    stepIndex++;
    if (stepIndex >= opening.prepared.length) {
      render();
      setCoach("Opening line complete.", "You have reached the end of this training line. Review it or restart and practise it again.", false);
      return;
    }
    setCoach("Coach plays " + made.san, lesson.explanation, false);
    render();
  }
  function toggleHint() {
    if (mode !== "practice" || stepIndex >= opening.prepared.length) return;
    if (hintSquare) {
      hintSquare = null;
      $("hint-text").textContent = "Hint hidden. Try to remember which piece moves next.";
      $("hint-btn").textContent = "Hint: show piece";
    } else {
      const expected = opening.prepared[stepIndex];
      hintSquare = expected.uci.slice(0,2);
      $("hint-text").textContent = "The highlighted piece is the one you need. Work out its destination yourself.";
      $("hint-btn").textContent = "Hide hint";
    }
    render();
  }
  function restartCurrent() {
    if (mode === "study") { startStudy(); return; }
    startPractice();
  }
  function fillOpeningSelect() {
    openings.forEach(o => {
      const option = document.createElement("option");
      option.value = o.id; option.textContent = o.name;
      $("opening-select").append(option);
    });
    $("opening-select").value = opening.id;
  }

  $("study-btn").addEventListener("click",startStudy);
  $("practice-btn").addEventListener("click",startPractice);
  $("next-btn").addEventListener("click",nextStudy);
  $("back-btn").addEventListener("click",backStudy);
  $("hint-btn").addEventListener("click",toggleHint);
  $("restart-btn").addEventListener("click",restartCurrent);
  $("review-btn").addEventListener("click",startStudy);
  $("flip-btn").addEventListener("click",() => {flipped = !flipped;render();});
  $("engine-arrows-btn").addEventListener("click",() => {engineArrowsVisible=!engineArrowsVisible;render();});
  $("opening-select").addEventListener("change",startStudy);
  $("color-select").addEventListener("change",startStudy);
  document.querySelectorAll("[data-piece]").forEach(button => button.addEventListener("click",() => {
    if (!pendingPromotion) return;
    const p = pendingPromotion; pendingPromotion = null;
    $("promotion").classList.add("hidden");
    attemptMove(p.from,p.to,button.dataset.piece);
  }));
  $("promotion").addEventListener("click",event => {
    if (event.target.id === "promotion") {
      $("promotion").classList.add("hidden"); pendingPromotion = null;
    }
  });

  fillOpeningSelect();
  startStudy();
})();