(function () {
  "use strict";

  var STORAGE_KEY = "bytebrim_sr_scheduler_v1";
  var DEFAULT_TOPICS = [
    "Chapter 1: Core Definitions & Mental Models",
    "Chapter 2: Mechanisms & Processes",
    "Chapter 3: Key Models & Comparisons",
    "Chapter 4: Worked Problems & Edge Cases",
    "Chapter 5: Synthesis & Past Exam Review"
  ].join("\n");

  var elExamName = document.getElementById("sr-exam-name");
  var elExamDate = document.getElementById("sr-exam-date");
  var elIntensity = document.getElementById("sr-intensity");
  var elTopics = document.getElementById("sr-topics");
  var elGenerate = document.getElementById("sr-generate");
  var elExportCsv = document.getElementById("sr-export-csv");
  var elExportIcs = document.getElementById("sr-export-ics");
  var elPrint = document.getElementById("sr-print");
  var elReset = document.getElementById("sr-reset");
  var elNotice = document.getElementById("sr-notice");

  var elStatDays = document.getElementById("sr-stat-days");
  var elStatSessions = document.getElementById("sr-stat-sessions");
  var elStatCompleted = document.getElementById("sr-stat-completed");
  var elStatCompletedSub = document.getElementById("sr-stat-completed-sub");
  var elOutput = document.getElementById("sr-output");

  var currentSessions = [];
  var completedMap = {};

  function toIsoDate(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function parseIsoDate(str) {
    var parts = (str || "").split("-");
    if (parts.length !== 3) return null;
    var y = Number(parts[0]);
    var m = Number(parts[1]) - 1;
    var d = Number(parts[2]);
    var dt = new Date(y, m, d);
    return isNaN(dt.getTime()) ? null : dt;
  }

  function startOfToday() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function addDays(date, n) {
    var copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    copy.setDate(copy.getDate() + n);
    return copy;
  }

  function formatReadableDate(iso) {
    var d = parseIsoDate(iso);
    if (!d) return iso;
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric"
    });
  }

  function setNotice(msg) {
    if (elNotice) elNotice.textContent = msg;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          examName: elExamName.value,
          examDate: elExamDate.value,
          intensity: elIntensity.value,
          topics: elTopics.value,
          completed: completedMap
        })
      );
    } catch (e) {
      // Ignore storage quota / privacy mode errors
    }
  }

  function getIntervals(daysLeft, intensity) {
    var base;
    if (daysLeft <= 7) {
      base = [0, 1, 3, 5];
    } else if (daysLeft <= 18) {
      base = [0, 2, 6, 11];
    } else {
      base = [0, 2, 6, 13, 22];
    }

    if (intensity === "sprint" && base.length > 3) {
      return base.slice(0, 3);
    }
    if (intensity === "deep") {
      var extended = base.slice();
      if (daysLeft >= 10 && extended.indexOf(daysLeft - 1) === -1) {
        extended.push(daysLeft - 1);
      }
      return extended.sort(function (a, b) { return a - b; });
    }
    return base;
  }

  function phaseForIndex(idx, total) {
    if (idx === 0) {
      return { label: "First Pass", cls: "phase-learn" };
    }
    if (idx === total - 1 && total >= 3) {
      return { label: "Exam Simulation", cls: "phase-exam" };
    }
    return { label: "Practice Recall", cls: "phase-practice" };
  }

  function buildSchedule() {
    var today = startOfToday();
    var examDate = parseIsoDate(elExamDate.value);
    if (!examDate) {
      setNotice("Please choose a valid exam date.");
      return [];
    }

    var diffMs = examDate.getTime() - today.getTime();
    var daysLeft = Math.round(diffMs / 86400000);
    if (daysLeft < 1) {
      setNotice("Exam date must be at least 1 day in the future. Showing a 1-day cram review.");
      daysLeft = 1;
    } else {
      setNotice("");
    }

    var rawTopics = elTopics.value
      .split(/\r?\n/)
      .map(function (t) { return t.trim(); })
      .filter(function (t) { return t.length > 0; });

    if (rawTopics.length === 0) {
      setNotice("Add at least one topic or chapter (one per line).");
      elStatDays.textContent = String(daysLeft);
      elStatSessions.textContent = "0";
      elStatCompleted.textContent = "0%";
      elStatCompletedSub.textContent = "0 of 0 done";
      return [];
    }

    var intensity = elIntensity.value;
    var lastStudyDay = Math.max(0, daysLeft - 1);
    var introWindow = Math.max(0, Math.floor(daysLeft * 0.4));
    var intervals = getIntervals(daysLeft, intensity);
    var sessions = [];

    rawTopics.forEach(function (topic, tIdx) {
      var startOffset = rawTopics.length === 1
        ? 0
        : Math.round((tIdx / (rawTopics.length - 1)) * introWindow);
      if (startOffset > lastStudyDay) startOffset = lastStudyDay;

      var seenDays = {};
      var plannedOffsets = [];

      intervals.forEach(function (iv) {
        var dayOffset = startOffset + iv;
        if (dayOffset > lastStudyDay) dayOffset = lastStudyDay;
        if (!seenDays[dayOffset]) {
          seenDays[dayOffset] = true;
          plannedOffsets.push(dayOffset);
        }
      });

      // Ensure at least a Day-of-intro review plus a final pass when possible
      if (plannedOffsets.length === 1 && lastStudyDay > startOffset) {
        plannedOffsets.push(lastStudyDay);
      }

      plannedOffsets.sort(function (a, b) { return a - b; });

      plannedOffsets.forEach(function (dayOffset, pIdx) {
        var dt = addDays(today, dayOffset);
        var iso = toIsoDate(dt);
        var phase = phaseForIndex(pIdx, plannedOffsets.length);
        var id = iso + "::" + tIdx + "::" + pIdx;
        sessions.push({
          id: id,
          date: iso,
          dayOffset: dayOffset,
          topic: topic,
          pass: pIdx + 1,
          totalPasses: plannedOffsets.length,
          phase: phase.label,
          phaseCls: phase.cls
        });
      });
    });

    sessions.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.pass !== b.pass) return a.pass - b.pass;
      return a.topic.localeCompare(b.topic);
    });

    elStatDays.textContent = String(daysLeft);
    return sessions;
  }

  function updateCompletionStats() {
    var total = currentSessions.length;
    var done = 0;
    currentSessions.forEach(function (s) {
      if (completedMap[s.id]) done += 1;
    });
    var pct = total === 0 ? 0 : Math.round((done / total) * 100);
    elStatSessions.textContent = String(total);
    elStatCompleted.textContent = pct + "%";
    elStatCompletedSub.textContent = done + " of " + total + " done";
  }

  function render() {
    currentSessions = buildSchedule();
    updateCompletionStats();
    saveState();

    elOutput.textContent = "";
    if (currentSessions.length === 0) {
      var empty = document.createElement("p");
      empty.className = "field-hint";
      empty.textContent = "Enter your exam date and at least one topic to generate a spaced schedule.";
      elOutput.appendChild(empty);
      return;
    }

    var grouped = {};
    var order = [];
    currentSessions.forEach(function (s) {
      if (!grouped[s.date]) {
        grouped[s.date] = [];
        order.push(s.date);
      }
      grouped[s.date].push(s);
    });

    order.forEach(function (iso) {
      var dayWrap = document.createElement("div");
      dayWrap.className = "schedule-day";

      var head = document.createElement("div");
      head.className = "schedule-day-head";

      var headTitle = document.createElement("span");
      headTitle.textContent = formatReadableDate(iso) + " (" + iso + ")";

      var headCount = document.createElement("span");
      headCount.className = "field-hint";
      var count = grouped[iso].length;
      headCount.textContent = count + (count === 1 ? " session" : " sessions");

      head.appendChild(headTitle);
      head.appendChild(headCount);
      dayWrap.appendChild(head);

      var ul = document.createElement("ul");
      ul.className = "schedule-items";

      grouped[iso].forEach(function (s) {
        var li = document.createElement("li");
        var lbl = document.createElement("label");

        var cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(completedMap[s.id]);
        cb.addEventListener("change", function () {
          if (cb.checked) {
            completedMap[s.id] = true;
          } else {
            delete completedMap[s.id];
          }
          updateCompletionStats();
          saveState();
        });

        var text = document.createElement("span");
        text.textContent = s.topic + " (Pass " + s.pass + "/" + s.totalPasses + ")";

        lbl.appendChild(cb);
        lbl.appendChild(text);

        var badge = document.createElement("span");
        badge.className = "phase-badge " + s.phaseCls;
        badge.textContent = s.phase;

        li.appendChild(lbl);
        li.appendChild(badge);
        ul.appendChild(li);
      });

      dayWrap.appendChild(ul);
      elOutput.appendChild(dayWrap);
    });
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function csvEscape(val) {
    var s = String(val || "").replace(/"/g, '""');
    return '"' + s + '"';
  }

  function exportCsv() {
    if (currentSessions.length === 0) {
      setNotice("Generate a schedule first before exporting CSV.");
      return;
    }
    var rows = [["Exam", "Date", "Topic", "Pass", "Phase", "Completed"].join(",")];
    currentSessions.forEach(function (s) {
      rows.push(
        [
          csvEscape(elExamName.value || "Exam"),
          csvEscape(s.date),
          csvEscape(s.topic),
          csvEscape(s.pass + "/" + s.totalPasses),
          csvEscape(s.phase),
          csvEscape(completedMap[s.id] ? "Yes" : "No")
        ].join(",")
      );
    });
    downloadFile("spaced-repetition-schedule.csv", rows.join("\r\n"), "text/csv;charset=utf-8");
    setNotice("Downloaded spaced-repetition-schedule.csv");
  }

  function icsEscape(str) {
    return String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\r?\n/g, "\\n");
  }

  function icsDate(iso) {
    return iso.replace(/-/g, "");
  }

  function exportIcs() {
    if (currentSessions.length === 0) {
      setNotice("Generate a schedule first before exporting calendar events.");
      return;
    }
    var stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    var examTitle = (elExamName.value || "Exam").trim();
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ByteBrim//Spaced Repetition Scheduler//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];

    currentSessions.forEach(function (s, idx) {
      var start = parseIsoDate(s.date);
      var end = addDays(start, 1);
      var summary = "[" + s.phase + "] " + s.topic + " (" + examTitle + ")";
      var desc = "Pass " + s.pass + " of " + s.totalPasses + " for " + examTitle + ". Generated at https://bytebrim.com/tools/spaced-repetition-scheduler/";
      lines.push("BEGIN:VEVENT");
      lines.push("UID:bytebrim-sr-" + idx + "-" + icsDate(s.date) + "@bytebrim.com");
      lines.push("DTSTAMP:" + stamp);
      lines.push("DTSTART;VALUE=DATE:" + icsDate(s.date));
      lines.push("DTEND;VALUE=DATE:" + icsDate(toIsoDate(end)));
      lines.push("SUMMARY:" + icsEscape(summary));
      lines.push("DESCRIPTION:" + icsEscape(desc));
      lines.push("END:VEVENT");
    });

    lines.push("END:VCALENDAR");
    downloadFile("spaced-repetition-schedule.ics", lines.join("\r\n"), "text/calendar;charset=utf-8");
    setNotice("Downloaded spaced-repetition-schedule.ics — import into Google, Apple, or Outlook Calendar.");
  }

  function init() {
    var saved = loadState();
    var defaultDate = toIsoDate(addDays(startOfToday(), 14));

    if (saved) {
      elExamName.value = saved.examName || "Midterm Exam";
      elExamDate.value = saved.examDate || defaultDate;
      elIntensity.value = saved.intensity || "balanced";
      elTopics.value = saved.topics || DEFAULT_TOPICS;
      completedMap = saved.completed && typeof saved.completed === "object" ? saved.completed : {};
    } else {
      elExamName.value = "Midterm Exam";
      elExamDate.value = defaultDate;
      elIntensity.value = "balanced";
      elTopics.value = DEFAULT_TOPICS;
      completedMap = {};
    }

    elGenerate.addEventListener("click", render);
    elExamDate.addEventListener("change", render);
    elIntensity.addEventListener("change", render);
    elExportCsv.addEventListener("click", exportCsv);
    elExportIcs.addEventListener("click", exportIcs);
    elPrint.addEventListener("click", function () { window.print(); });
    elReset.addEventListener("click", function () {
      completedMap = {};
      elExamName.value = "Midterm Exam";
      elExamDate.value = defaultDate;
      elIntensity.value = "balanced";
      elTopics.value = DEFAULT_TOPICS;
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      render();
      setNotice("Reset schedule to defaults.");
    });

    render();
  }

  init();
})();
