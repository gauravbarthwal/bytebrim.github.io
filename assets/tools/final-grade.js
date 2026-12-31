(function () {
  "use strict";

  var GRADE_TARGETS = [
    { letter: "A", pct: 93 },
    { letter: "A-", pct: 90 },
    { letter: "B+", pct: 87 },
    { letter: "B", pct: 83 },
    { letter: "B-", pct: 80 },
    { letter: "C", pct: 70 }
  ];

  // Tabs
  var tabButtons = document.querySelectorAll(".tab-btn[data-tab]");
  var tabPanels = document.querySelectorAll(".tab-panel[data-panel]");

  tabButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-tab");
      tabButtons.forEach(function (b) {
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      tabPanels.forEach(function (p) {
        if (p.getAttribute("data-panel") === target) {
          p.removeAttribute("hidden");
        } else {
          p.setAttribute("hidden", "hidden");
        }
      });
    });
  });

  // Tab 1: Final Exam Needed
  var elCurrent = document.getElementById("fg-current");
  var elWeight = document.getElementById("fg-weight");
  var elTarget = document.getElementById("fg-target");
  var elRequiredVal = document.getElementById("fg-required-val");
  var elRequiredSub = document.getElementById("fg-required-sub");
  var elStatusBadge = document.getElementById("fg-status-badge");
  var elMaxVal = document.getElementById("fg-max-val");
  var elMinVal = document.getElementById("fg-min-val");
  var elRefBody = document.getElementById("fg-ref-body");
  var elNotice = document.getElementById("fg-notice");

  function fmtPct(n) {
    return (Math.round(n * 100) / 100).toFixed(2) + "%";
  }

  function statusFor(required) {
    if (required <= 85) {
      return { text: "Achievable", cls: "status-pill status-ok" };
    }
    if (required <= 100) {
      return { text: "Challenging", cls: "status-pill status-warn" };
    }
    return { text: "Above 100% — Check Extra Credit", cls: "status-pill status-danger" };
  }

  function updateFinalNeeded() {
    var current = parseFloat(elCurrent.value);
    var weight = parseFloat(elWeight.value);
    var target = parseFloat(elTarget.value);

    if (isNaN(current) || isNaN(weight) || isNaN(target) || weight <= 0 || weight > 100) {
      elNotice.textContent = "Enter valid numbers. Final exam weight must be between 1% and 100%.";
      elRequiredVal.textContent = "—";
      elMaxVal.textContent = "—";
      elMinVal.textContent = "—";
      elStatusBadge.textContent = "Waiting for input";
      elStatusBadge.className = "status-pill";
      return;
    }

    elNotice.textContent = "";
    var w = weight / 100;
    var required = (target - current * (1 - w)) / w;
    var maxPossible = current * (1 - w) + 100 * w;
    var minPossible = current * (1 - w);

    elRequiredVal.textContent = fmtPct(required);
    elRequiredSub.textContent = required <= 0
      ? "Already secured " + fmtPct(target) + " even with 0% on the final."
      : "Needed on the " + fmtPct(weight) + " final exam.";

    var st = statusFor(required);
    elStatusBadge.textContent = st.text;
    elStatusBadge.className = st.cls;

    elMaxVal.textContent = fmtPct(maxPossible);
    elMinVal.textContent = fmtPct(minPossible);

    elRefBody.textContent = "";
    GRADE_TARGETS.forEach(function (g) {
      var req = (g.pct - current * (1 - w)) / w;
      var s = statusFor(req);
      var tr = document.createElement("tr");

      var tdLetter = document.createElement("td");
      tdLetter.textContent = g.letter + " (" + g.pct + "%)";

      var tdScore = document.createElement("td");
      tdScore.textContent = req <= 0 ? "0.00% (Secured)" : fmtPct(req);

      var tdStatus = document.createElement("td");
      var pill = document.createElement("span");
      pill.className = s.cls;
      pill.textContent = req <= 0 ? "Already Reached" : s.text;
      tdStatus.appendChild(pill);

      tr.appendChild(tdLetter);
      tr.appendChild(tdScore);
      tr.appendChild(tdStatus);
      elRefBody.appendChild(tr);
    });
  }

  [elCurrent, elWeight, elTarget].forEach(function (el) {
    el.addEventListener("input", updateFinalNeeded);
  });

  // Tab 2: Weighted Course Grade
  var elRows = document.getElementById("wg-rows");
  var elAddRow = document.getElementById("wg-add-row");
  var elWgAvg = document.getElementById("wg-avg");
  var elWgWeightDone = document.getElementById("wg-weight-done");
  var elWgWeightLeft = document.getElementById("wg-weight-left");
  var elWgProj80 = document.getElementById("wg-proj-80");
  var elWgProj90 = document.getElementById("wg-proj-90");
  var elWgNotice = document.getElementById("wg-notice");

  var sampleItems = [
    { name: "Homework & Labs", score: 94, weight: 20 },
    { name: "Quizzes", score: 88, weight: 15 },
    { name: "Midterm Exam", score: 82, weight: 25 },
    { name: "Group Project", score: 91, weight: 15 }
  ];

  function createWeightRow(item) {
    var row = document.createElement("div");
    row.className = "weight-row";

    var nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = "Category (e.g. Midterm)";
    nameInput.value = item.name || "";
    nameInput.setAttribute("aria-label", "Assignment or category name");

    var scoreInput = document.createElement("input");
    scoreInput.type = "number";
    scoreInput.min = "0";
    scoreInput.max = "150";
    scoreInput.step = "0.1";
    scoreInput.placeholder = "Score %";
    scoreInput.value = item.score !== undefined ? String(item.score) : "";
    scoreInput.setAttribute("aria-label", "Score percentage");

    var weightInput = document.createElement("input");
    weightInput.type = "number";
    weightInput.min = "0";
    weightInput.max = "100";
    weightInput.step = "0.1";
    weightInput.placeholder = "Weight %";
    weightInput.value = item.weight !== undefined ? String(item.weight) : "";
    weightInput.setAttribute("aria-label", "Weight percentage");

    var removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn-ghost";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", function () {
      row.parentNode.removeChild(row);
      updateWeighted();
    });

    [nameInput, scoreInput, weightInput].forEach(function (inp) {
      inp.addEventListener("input", updateWeighted);
    });

    row.appendChild(nameInput);
    row.appendChild(scoreInput);
    row.appendChild(weightInput);
    row.appendChild(removeBtn);
    return row;
  }

  function updateWeighted() {
    var rows = elRows.querySelectorAll(".weight-row");
    var weightedSum = 0;
    var totalWeight = 0;

    rows.forEach(function (row) {
      var inputs = row.querySelectorAll("input");
      var score = parseFloat(inputs[1].value);
      var weight = parseFloat(inputs[2].value);
      if (!isNaN(score) && !isNaN(weight) && weight > 0) {
        weightedSum += score * weight;
        totalWeight += weight;
      }
    });

    if (totalWeight <= 0) {
      elWgAvg.textContent = "—";
      elWgWeightDone.textContent = "0%";
      elWgWeightLeft.textContent = "100% remaining";
      elWgProj80.textContent = "—";
      elWgProj90.textContent = "—";
      elWgNotice.textContent = "Enter at least one category with a positive weight.";
      return;
    }

    var currentAvg = weightedSum / totalWeight;
    var remaining = 100 - totalWeight;

    elWgAvg.textContent = fmtPct(currentAvg);
    elWgWeightDone.textContent = fmtPct(totalWeight);

    if (remaining < 0) {
      elWgWeightLeft.textContent = fmtPct(Math.abs(remaining)) + " over 100%";
      elWgProj80.textContent = "—";
      elWgProj90.textContent = "—";
      elWgNotice.textContent = "Total weight exceeds 100%. Double-check your syllabus percentages.";
      return;
    }

    elWgNotice.textContent = "";
    elWgWeightLeft.textContent = fmtPct(remaining) + " remaining";

    var proj80 = (weightedSum + 80 * remaining) / 100;
    var proj90 = (weightedSum + 90 * remaining) / 100;
    elWgProj80.textContent = fmtPct(proj80);
    elWgProj90.textContent = fmtPct(proj90);
  }

  sampleItems.forEach(function (it) {
    elRows.appendChild(createWeightRow(it));
  });

  elAddRow.addEventListener("click", function () {
    elRows.appendChild(createWeightRow({ name: "", score: "", weight: "" }));
    updateWeighted();
  });

  updateFinalNeeded();
  updateWeighted();
})();
