(function () {
  "use strict";

  var STORAGE_KEY = "bytebrim_study_timer_v1";

  var PRESETS = {
    recall: {
      name: "Read → Recall → Break",
      phases: [
        { label: "Focused Reading", minutes: 15, isBreak: false },
        { label: "Active Recall Quiz", minutes: 10, isBreak: false },
        { label: "Short Break", minutes: 5, isBreak: true }
      ]
    },
    pomodoro: {
      name: "Classic Pomodoro",
      phases: [
        { label: "Focus Block", minutes: 25, isBreak: false },
        { label: "Short Break", minutes: 5, isBreak: true }
      ]
    },
    deep: {
      name: "Deep Study",
      phases: [
        { label: "Deep Focus", minutes: 50, isBreak: false },
        { label: "Rest Break", minutes: 10, isBreak: true }
      ]
    }
  };

  var elPresetButtons = document.querySelectorAll(".tab-btn[data-preset]");
  var elTask = document.getElementById("st-task");
  var elSound = document.getElementById("st-sound");
  var elCustomWrap = document.getElementById("st-custom-wrap");

  var elPhaseLabel = document.getElementById("st-phase-label");
  var elClock = document.getElementById("st-clock");
  var elPresetName = document.getElementById("st-preset-name");
  var elStartPause = document.getElementById("st-start-pause");
  var elReset = document.getElementById("st-reset");
  var elSkip = document.getElementById("st-skip");
  var elNotice = document.getElementById("st-notice");

  var elStatToday = document.getElementById("st-stat-today");
  var elStatCycles = document.getElementById("st-stat-cycles");
  var elStatPhase = document.getElementById("st-stat-phase");
  var elLogBody = document.getElementById("st-log-body");
  var elClearLog = document.getElementById("st-clear-log");

  var activePresetKey = "recall";
  var phases = PRESETS.recall.phases.map(function (p) { return { label: p.label, minutes: p.minutes, isBreak: p.isBreak }; });
  var phaseIndex = 0;
  var secondsLeft = phases[0].minutes * 60;
  var timerId = null;
  var baseTitle = document.title;
  var sessionLog = [];

  function loadLog() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveLog() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionLog.slice(0, 100)));
    } catch (e) {
      // Ignore storage errors
    }
  }

  function playChime() {
    if (!elSound.checked) return;
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      var ctx = new AudioCtx();
      var now = ctx.currentTime;
      [523.25, 659.25].forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.16);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.16 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.16);
        osc.stop(now + idx * 0.16 + 0.48);
      });
    } catch (e) {
      // Ignore autoplay / audio context restrictions
    }
  }

  function formatClock(totalSec) {
    var s = Math.max(0, Math.floor(totalSec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function renderDurationInputs() {
    elCustomWrap.textContent = "";
    phases.forEach(function (p, idx) {
      var field = document.createElement("div");
      field.className = "field";

      var label = document.createElement("label");
      label.setAttribute("for", "st-dur-" + idx);
      label.textContent = p.label + " (min)";

      var inp = document.createElement("input");
      inp.type = "number";
      inp.id = "st-dur-" + idx;
      inp.min = "1";
      inp.max = "180";
      inp.step = "1";
      inp.value = String(p.minutes);
      inp.addEventListener("change", function () {
        var v = parseInt(inp.value, 10);
        if (isNaN(v) || v < 1) v = 1;
        if (v > 180) v = 180;
        inp.value = String(v);
        phases[idx].minutes = v;
        if (idx === phaseIndex && timerId === null) {
          secondsLeft = v * 60;
          updateDisplay();
        }
      });

      field.appendChild(label);
      field.appendChild(inp);
      elCustomWrap.appendChild(field);
    });
  }

  function updateDisplay() {
    var p = phases[phaseIndex];
    elPhaseLabel.textContent = p.label;
    elClock.textContent = formatClock(secondsLeft);
    elPresetName.textContent = PRESETS[activePresetKey].name;
    elStatPhase.textContent = (phaseIndex + 1) + " / " + phases.length;
    elStartPause.textContent = timerId === null ? "Start" : "Pause";
    document.title = timerId === null
      ? baseTitle
      : formatClock(secondsLeft) + " — " + p.label + " | ByteBrim";
  }

  function renderLog() {
    var tk = todayKey();
    var todayMin = 0;
    var todaySessions = 0;

    elLogBody.textContent = "";
    if (sessionLog.length === 0) {
      var emptyTr = document.createElement("tr");
      var emptyTd = document.createElement("td");
      emptyTd.colSpan = 4;
      emptyTd.className = "field-hint";
      emptyTd.textContent = "No completed sessions yet. Finish a focus or recall phase to log it automatically.";
      emptyTr.appendChild(emptyTd);
      elLogBody.appendChild(emptyTr);
    } else {
      sessionLog.slice(0, 20).forEach(function (entry) {
        var tr = document.createElement("tr");
        var dt = new Date(entry.ts);

        var tdTime = document.createElement("td");
        tdTime.textContent = isNaN(dt.getTime())
          ? entry.dateKey
          : dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

        var tdTask = document.createElement("td");
        tdTask.textContent = entry.task || "Study Session";

        var tdPhase = document.createElement("td");
        tdPhase.textContent = entry.phase;

        var tdMin = document.createElement("td");
        tdMin.textContent = entry.minutes + " min";

        tr.appendChild(tdTime);
        tr.appendChild(tdTask);
        tr.appendChild(tdPhase);
        tr.appendChild(tdMin);
        elLogBody.appendChild(tr);
      });
    }

    sessionLog.forEach(function (entry) {
      if (entry.dateKey === tk) {
        todayMin += Number(entry.minutes) || 0;
        todaySessions += 1;
      }
    });

    elStatToday.textContent = todayMin + " min";
    elStatCycles.textContent = String(todaySessions);
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function advancePhase(completed) {
    var current = phases[phaseIndex];
    if (completed && !current.isBreak) {
      sessionLog.unshift({
        ts: Date.now(),
        dateKey: todayKey(),
        mode: PRESETS[activePresetKey].name,
        phase: current.label,
        task: (elTask.value || "").trim() || "Study Session",
        minutes: current.minutes
      });
      saveLog();
      renderLog();
    }

    phaseIndex = (phaseIndex + 1) % phases.length;
    secondsLeft = phases[phaseIndex].minutes * 60;
    if (completed) {
      playChime();
      elNotice.textContent = "Completed " + current.label + ". Next: " + phases[phaseIndex].label + ".";
    } else {
      elNotice.textContent = "Skipped to " + phases[phaseIndex].label + ".";
    }
    updateDisplay();
  }

  function tick() {
    if (secondsLeft > 1) {
      secondsLeft -= 1;
      updateDisplay();
    } else {
      secondsLeft = 0;
      advancePhase(true);
    }
  }

  function selectPreset(key) {
    if (!PRESETS[key]) return;
    stopTimer();
    activePresetKey = key;
    phases = PRESETS[key].phases.map(function (p) { return { label: p.label, minutes: p.minutes, isBreak: p.isBreak }; });
    phaseIndex = 0;
    secondsLeft = phases[0].minutes * 60;

    elPresetButtons.forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-preset") === key ? "true" : "false");
    });

    renderDurationInputs();
    elNotice.textContent = "Switched to " + PRESETS[key].name + ".";
    updateDisplay();
  }

  elPresetButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      selectPreset(btn.getAttribute("data-preset"));
    });
  });

  elStartPause.addEventListener("click", function () {
    if (timerId === null) {
      elNotice.textContent = "";
      timerId = setInterval(tick, 1000);
    } else {
      stopTimer();
      elNotice.textContent = "Timer paused.";
    }
    updateDisplay();
  });

  elReset.addEventListener("click", function () {
    stopTimer();
    phaseIndex = 0;
    secondsLeft = phases[0].minutes * 60;
    elNotice.textContent = "Timer reset.";
    updateDisplay();
  });

  elSkip.addEventListener("click", function () {
    stopTimer();
    advancePhase(false);
  });

  elClearLog.addEventListener("click", function () {
    sessionLog = [];
    saveLog();
    renderLog();
    elNotice.textContent = "Session log cleared.";
  });

  sessionLog = loadLog();
  renderDurationInputs();
  renderLog();
  updateDisplay();
})();
