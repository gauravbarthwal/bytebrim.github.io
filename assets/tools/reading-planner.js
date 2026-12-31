(function () {
  "use strict";

  var DENSITY_MINUTES = {
    light: 2.0,
    standard: 3.2,
    dense: 5.0
  };

  var elStart = document.getElementById("rp-start");
  var elEnd = document.getElementById("rp-end");
  var elDays = document.getElementById("rp-days");
  var elDensity = document.getElementById("rp-density");
  var elRecallPct = document.getElementById("rp-recall-pct");
  var elCopy = document.getElementById("rp-copy");
  var elPrint = document.getElementById("rp-print");
  var elNotice = document.getElementById("rp-notice");

  var elStatPages = document.getElementById("rp-stat-pages");
  var elStatPerDay = document.getElementById("rp-stat-per-day");
  var elStatTime = document.getElementById("rp-stat-time");
  var elStatTimeSub = document.getElementById("rp-stat-time-sub");
  var elWarning = document.getElementById("rp-warning");
  var elTableBody = document.getElementById("rp-table-body");

  var latestPlan = [];

  function formatMinutes(totalMin) {
    var m = Math.round(totalMin);
    if (m < 60) return m + " min";
    var hrs = Math.floor(m / 60);
    var rem = m % 60;
    return rem === 0 ? hrs + "h" : hrs + "h " + rem + "m";
  }

  function update() {
    var start = parseInt(elStart.value, 10);
    var end = parseInt(elEnd.value, 10);
    var days = parseInt(elDays.value, 10);
    var density = elDensity.value;
    var recallPct = parseInt(elRecallPct.value, 10);

    if (isNaN(start) || isNaN(end) || isNaN(days) || start < 1 || end < start || days < 1) {
      elNotice.textContent = "Ensure Start Page >= 1, End Page >= Start Page, and Days >= 1.";
      elTableBody.textContent = "";
      elStatPages.textContent = "—";
      elStatPerDay.textContent = "—";
      elStatTime.textContent = "—";
      latestPlan = [];
      return;
    }

    if (isNaN(recallPct) || recallPct < 0) recallPct = 0;
    if (recallPct > 70) recallPct = 70;

    elNotice.textContent = "";
    var totalPages = end - start + 1;
    var activeDays = Math.min(days, totalPages);
    var basePerDay = Math.floor(totalPages / activeDays);
    var remainder = totalPages % activeDays;
    var minPerPage = DENSITY_MINUTES[density] || 3.2;
    var recallShare = recallPct / 100;

    var avgPagesPerDay = totalPages / activeDays;
    var avgReadMin = avgPagesPerDay * minPerPage;
    var avgTotalMin = recallShare >= 1 ? avgReadMin : avgReadMin / (1 - recallShare);

    elStatPages.textContent = String(totalPages);
    elStatPerDay.textContent = (Math.round(avgPagesPerDay * 10) / 10).toString();
    elStatTime.textContent = formatMinutes(avgTotalMin);
    elStatTimeSub.textContent = "Includes " + recallPct + "% active recall time";

    if (avgTotalMin > 120) {
      elWarning.hidden = false;
      elWarning.textContent = "Heads up: This schedule requires over 2 hours per day. Consider adding more days or splitting the reading into two passes to prevent fatigue.";
    } else {
      elWarning.hidden = true;
      elWarning.textContent = "";
    }

    elTableBody.textContent = "";
    latestPlan = [];
    var cursor = start;

    for (var i = 0; i < activeDays; i++) {
      var count = basePerDay + (i < remainder ? 1 : 0);
      var rangeStart = cursor;
      var rangeEnd = cursor + count - 1;
      cursor = rangeEnd + 1;

      var readMin = Math.round(count * minPerPage);
      var totalMin = Math.round(readMin / (1 - recallShare));
      var recallMin = Math.max(0, totalMin - readMin);

      latestPlan.push({
        day: i + 1,
        rangeStart: rangeStart,
        rangeEnd: rangeEnd,
        pages: count,
        readMin: readMin,
        recallMin: recallMin,
        totalMin: totalMin
      });

      var tr = document.createElement("tr");

      var tdDay = document.createElement("td");
      tdDay.textContent = "Day " + (i + 1);

      var tdRange = document.createElement("td");
      tdRange.textContent = "Pages " + rangeStart + "–" + rangeEnd + " (" + count + " pg)";

      var tdRead = document.createElement("td");
      tdRead.textContent = readMin + " min";

      var tdRecall = document.createElement("td");
      tdRecall.textContent = recallMin + " min";

      var tdTotal = document.createElement("td");
      tdTotal.textContent = formatMinutes(totalMin);

      tr.appendChild(tdDay);
      tr.appendChild(tdRange);
      tr.appendChild(tdRead);
      tr.appendChild(tdRecall);
      tr.appendChild(tdTotal);
      elTableBody.appendChild(tr);
    }
  }

  function copyPlan() {
    if (latestPlan.length === 0) {
      elNotice.textContent = "Generate a reading plan first.";
      return;
    }
    var lines = [
      "ByteBrim Textbook Reading Plan (Pages " + elStart.value + "–" + elEnd.value + ")",
      "------------------------------------------------------------"
    ];
    latestPlan.forEach(function (row) {
      lines.push(
        "Day " + row.day + ": Pages " + row.rangeStart + "–" + row.rangeEnd +
        " (" + row.pages + " pg) | Read: " + row.readMin + "m | Active Recall: " +
        row.recallMin + "m | Total: " + formatMinutes(row.totalMin)
      );
    });
    var text = lines.join("\n");

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        elNotice.textContent = "Plan copied to clipboard.";
      }).catch(function () {
        elNotice.textContent = "Could not access clipboard automatically. Use Print or select the table to copy.";
      });
    } else {
      elNotice.textContent = "Clipboard API unavailable in this browser. Use Print or select the table to copy.";
    }
  }

  [elStart, elEnd, elDays, elDensity, elRecallPct].forEach(function (el) {
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });

  elCopy.addEventListener("click", copyPlan);
  elPrint.addEventListener("click", function () { window.print(); });

  update();
})();
