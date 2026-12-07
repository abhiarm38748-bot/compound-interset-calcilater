// Global Application State & Chart Instances
let currentCategory = "general"; // 'general', 'home_loan', 'personal_loan', 'car_loan', 'education_loan'
let currentCurrency = "$";
let currentTimeUnit = "Y"; // 'Y' for Years, 'M' for Months
let currentViewMode = "both"; // 'both', 'simple', 'compound'
let currentTheme = "light"; // Default to White, Navy Blue & Olive Green bright theme
let latestScheduleData = [];

let donutChartInstance = null;
let lineChartInstance = null;

// Preset Configuration by Loan Category
const categoryDefaults = {
    general: {
        title: "Investment Parameters",
        sub: "Adjust values to see real-time wealth projection",
        labelP: "Principal Amount",
        labelT: "Time Period",
        pVal: 10000, pMin: 1000, pMax: 1000000, pStep: 1000,
        rVal: 8.5, rMin: 0.5, rMax: 30,
        tVal: 5, tMin: 1, tMax: 40,
        icon: "fa-sliders",
        btnText: "Calculate Wealth"
    },
    home_loan: {
        title: "Home Loan EMI Parameters",
        sub: "Calculate monthly EMI and total home loan repayment schedule",
        labelP: "Home Loan Amount",
        labelT: "Loan Tenure",
        pVal: 250000, pMin: 10000, pMax: 2000000, pStep: 10000,
        rVal: 8.5, rMin: 5, rMax: 20,
        tVal: 20, tMin: 1, tMax: 30,
        icon: "fa-house-chimney",
        btnText: "Calculate Home Loan EMI"
    },
    personal_loan: {
        title: "Personal Loan EMI Parameters",
        sub: "Calculate monthly EMI for high-yield personal financing",
        labelP: "Personal Loan Amount",
        labelT: "Loan Tenure",
        pVal: 15000, pMin: 1000, pMax: 100000, pStep: 1000,
        rVal: 12.5, rMin: 8, rMax: 30,
        tVal: 3, tMin: 1, tMax: 5,
        icon: "fa-user",
        btnText: "Calculate Personal Loan EMI"
    },
    car_loan: {
        title: "Car Loan EMI Parameters",
        sub: "Estimate monthly auto loan payments and interest costs",
        labelP: "Car Loan Amount",
        labelT: "Loan Tenure",
        pVal: 35000, pMin: 5000, pMax: 200000, pStep: 2500,
        rVal: 9.0, rMin: 4, rMax: 20,
        tVal: 5, tMin: 1, tMax: 7,
        icon: "fa-car",
        btnText: "Calculate Car Loan EMI"
    },
    education_loan: {
        title: "Education Loan EMI Parameters",
        sub: "Calculate student loan EMI and flexible repayment schedule",
        labelP: "Education Loan Amount",
        labelT: "Loan Tenure",
        pVal: 50000, pMin: 5000, pMax: 300000, pStep: 5000,
        rVal: 9.5, rMin: 5, rMax: 20,
        tVal: 10, tMin: 1, tMax: 15,
        icon: "fa-graduation-cap",
        btnText: "Calculate Education Loan EMI"
    }
};

document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initEventListeners();
    initCharts();
    parseURLParams();
    performCalculation();
});

// Parse Query Parameters from URL Link
function parseURLParams() {
    const urlParams = new URLSearchParams(window.location.search);
    
    const catParam = urlParams.get("category") || urlParams.get("cat");
    if (catParam && categoryDefaults[catParam.toLowerCase()]) {
        currentCategory = catParam.toLowerCase();
        document.querySelectorAll(".cat-tab").forEach(t => {
            t.classList.toggle("active", t.getAttribute("data-cat") === currentCategory);
        });
        applyCategoryTheme(currentCategory, false);
    }

    const curParam = urlParams.get("currency") || urlParams.get("cur");
    if (curParam) {
        currentCurrency = curParam;
        document.getElementById("currencySelect").value = curParam;
        document.querySelectorAll(".currency-symbol").forEach(el => el.textContent = currentCurrency);
    }

    const pParam = urlParams.get("principal") || urlParams.get("p");
    if (pParam) {
        const pVal = parseFloat(pParam);
        if (!isNaN(pVal) && pVal > 0) {
            document.getElementById("principalInput").value = pVal;
            document.getElementById("principalSlider").value = pVal;
        }
    }

    const rParam = urlParams.get("rate") || urlParams.get("r");
    if (rParam) {
        const rVal = parseFloat(rParam);
        if (!isNaN(rVal) && rVal >= 0) {
            document.getElementById("rateInput").value = rVal;
            document.getElementById("rateSlider").value = rVal;
        }
    }

    const unitParam = urlParams.get("unit") || urlParams.get("u");
    if (unitParam && (unitParam.toUpperCase() === "Y" || unitParam.toUpperCase() === "M")) {
        switchTimeUnit(unitParam.toUpperCase());
    }

    const tParam = urlParams.get("time") || urlParams.get("t");
    if (tParam) {
        const tVal = parseFloat(tParam);
        if (!isNaN(tVal) && tVal > 0) {
            document.getElementById("timeInput").value = tVal;
            document.getElementById("timeSlider").value = tVal;
        }
    }

    const freqParam = urlParams.get("freq") || urlParams.get("f");
    if (freqParam) {
        document.getElementById("freqSelect").value = freqParam;
    }

    [document.getElementById("principalSlider"), document.getElementById("rateSlider"), document.getElementById("timeSlider")].forEach(updateSliderBackground);
}

// Generate Sharable URL Link
function generateSharableURLLink() {
    const p = document.getElementById("principalInput").value;
    const r = document.getElementById("rateInput").value;
    const t = document.getElementById("timeInput").value;
    const f = document.getElementById("freqSelect").value;

    const baseURL = window.location.origin + window.location.pathname;
    const params = new URLSearchParams({
        category: currentCategory,
        principal: p,
        rate: r,
        time: t,
        unit: currentTimeUnit,
        currency: currentCurrency
    });

    if (currentCategory === "general") {
        params.append("freq", f);
    }

    return `${baseURL}?${params.toString()}`;
}

// Copy Sharable Link to Clipboard
function copySharableLink() {
    const shareableURL = generateSharableURLLink();
    navigator.clipboard.writeText(shareableURL).then(() => {
        const btnText = document.getElementById("shareBtnText");
        const orig = btnText.textContent;
        btnText.textContent = "Copied Link! ✓";
        setTimeout(() => btnText.textContent = orig, 2500);
    }).catch(err => {
        console.error("Copy failed:", err);
        prompt("Copy this URL link:", shareableURL);
    });
}

// Theme Management (Light / Dark)
function initTheme() {
    const savedTheme = localStorage.getItem("interestcraft_theme") || "light";
    setTheme(savedTheme);
}

function setTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("interestcraft_theme", theme);

    const themeIcon = document.getElementById("themeIcon");
    const themeText = document.getElementById("themeText");

    if (theme === "light") {
        themeIcon.className = "fa-solid fa-sun";
        themeText.textContent = "Bright White";
    } else {
        themeIcon.className = "fa-solid fa-moon";
        themeText.textContent = "Dark Navy";
    }

    updateChartThemeColors();
}

function toggleTheme() {
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
}

function updateChartThemeColors() {
    if (!lineChartInstance || !donutChartInstance) return;

    const textColor = currentTheme === "light" ? "#0f172a" : "#ffffff";
    const gridColor = currentTheme === "light" ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.1)";

    lineChartInstance.options.scales.x.ticks.color = textColor;
    lineChartInstance.options.scales.x.grid.color = gridColor;
    lineChartInstance.options.scales.y.ticks.color = textColor;
    lineChartInstance.options.scales.y.grid.color = gridColor;

    if (lineChartInstance.options.plugins.legend) {
        lineChartInstance.options.plugins.legend.labels.color = textColor;
    }

    if (donutChartInstance.options.plugins.legend) {
        donutChartInstance.options.plugins.legend.labels.color = textColor;
    }

    lineChartInstance.update();
    donutChartInstance.update();
}

function initEventListeners() {
    document.getElementById("themeToggleBtn").addEventListener("click", toggleTheme);
    document.getElementById("btnShareLink").addEventListener("click", copySharableLink);

    document.querySelectorAll(".cat-tab").forEach(tab => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".cat-tab").forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            currentCategory = tab.getAttribute("data-cat");
            applyCategoryTheme(currentCategory);
        });
    });

    const principalInput = document.getElementById("principalInput");
    const principalSlider = document.getElementById("principalSlider");

    principalInput.addEventListener("input", () => {
        let val = parseFloat(principalInput.value) || 0;
        principalSlider.value = Math.min(val, parseFloat(principalSlider.max));
        updateSliderBackground(principalSlider);
        performCalculation();
    });

    principalSlider.addEventListener("input", () => {
        principalInput.value = principalSlider.value;
        updateSliderBackground(principalSlider);
        performCalculation();
    });

    const rateInput = document.getElementById("rateInput");
    const rateSlider = document.getElementById("rateSlider");

    rateInput.addEventListener("input", () => {
        let val = parseFloat(rateInput.value) || 0;
        rateSlider.value = Math.min(val, parseFloat(rateSlider.max));
        updateSliderBackground(rateSlider);
        performCalculation();
    });

    rateSlider.addEventListener("input", () => {
        rateInput.value = rateSlider.value;
        updateSliderBackground(rateSlider);
        performCalculation();
    });

    const timeInput = document.getElementById("timeInput");
    const timeSlider = document.getElementById("timeSlider");

    timeInput.addEventListener("input", () => {
        let val = parseFloat(timeInput.value) || 0;
        timeSlider.value = Math.min(val, parseFloat(timeSlider.max));
        updateSliderBackground(timeSlider);
        performCalculation();
    });

    timeSlider.addEventListener("input", () => {
        timeInput.value = timeSlider.value;
        updateSliderBackground(timeSlider);
        performCalculation();
    });

    document.getElementById("unitYears").addEventListener("click", () => switchTimeUnit("Y"));
    document.getElementById("unitMonths").addEventListener("click", () => switchTimeUnit("M"));

    document.getElementById("freqSelect").addEventListener("change", performCalculation);

    document.getElementById("currencySelect").addEventListener("change", (e) => {
        currentCurrency = e.target.value;
        document.querySelectorAll(".currency-symbol").forEach(el => el.textContent = currentCurrency);
        performCalculation();
    });

    const presetBtn = document.getElementById("presetBtn");
    const presetMenu = document.getElementById("presetMenu");

    presetBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        presetMenu.classList.toggle("active");
    });

    document.addEventListener("click", () => {
        presetMenu.classList.remove("active");
    });

    document.querySelectorAll(".preset-item").forEach(item => {
        item.addEventListener("click", () => {
            const cat = item.getAttribute("data-cat");
            if (cat !== currentCategory) {
                currentCategory = cat;
                document.querySelectorAll(".cat-tab").forEach(t => {
                    t.classList.toggle("active", t.getAttribute("data-cat") === cat);
                });
                applyCategoryTheme(cat, false);
            }

            document.getElementById("principalInput").value = item.getAttribute("data-p");
            document.getElementById("principalSlider").value = item.getAttribute("data-p");
            
            document.getElementById("rateInput").value = item.getAttribute("data-r");
            document.getElementById("rateSlider").value = item.getAttribute("data-r");
            
            switchTimeUnit(item.getAttribute("data-u"));
            document.getElementById("timeInput").value = item.getAttribute("data-t");
            document.getElementById("timeSlider").value = item.getAttribute("data-t");
            
            updateSliderBackground(principalSlider);
            updateSliderBackground(rateSlider);
            updateSliderBackground(timeSlider);
            
            presetMenu.classList.remove("active");
            performCalculation();
        });
    });

    document.getElementById("btnCalculate").addEventListener("click", performCalculation);
    document.getElementById("btnReset").addEventListener("click", resetForm);

    document.querySelectorAll(".tab-btn").forEach(tab => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".tab-btn").forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            currentViewMode = tab.getAttribute("data-view");
            updateViewModeDisplay();
        });
    });

    document.getElementById("btnExportCsv").addEventListener("click", exportScheduleToCSV);

    [principalSlider, rateSlider, timeSlider].forEach(updateSliderBackground);
}

function applyCategoryTheme(catKey, resetValues = true) {
    const config = categoryDefaults[catKey] || categoryDefaults.general;

    document.getElementById("catHeaderIcon").className = `fa-solid ${config.icon}`;
    document.getElementById("catHeaderTitle").textContent = config.title;
    document.getElementById("catHeaderSub").textContent = config.sub;
    document.getElementById("labelPrincipal").textContent = config.labelP;
    document.getElementById("labelTime").textContent = config.labelT;
    document.getElementById("btnCalcText").textContent = config.btnText;

    const pSlider = document.getElementById("principalSlider");
    pSlider.min = config.pMin;
    pSlider.max = config.pMax;
    pSlider.step = config.pStep;

    document.getElementById("minPLabel").textContent = currentCurrency + (config.pMin / 1000) + "K";
    document.getElementById("midPLabel").textContent = currentCurrency + (config.pMax / 2000) + "K";
    document.getElementById("maxPLabel").textContent = currentCurrency + (config.pMax / 1000) + "K";

    const tSlider = document.getElementById("timeSlider");
    tSlider.max = config.tMax;

    if (resetValues) {
        document.getElementById("principalInput").value = config.pVal;
        pSlider.value = config.pVal;

        document.getElementById("rateInput").value = config.rVal;
        document.getElementById("rateSlider").value = config.rVal;

        switchTimeUnit("Y");
        document.getElementById("timeInput").value = config.tVal;
        tSlider.value = config.tVal;
    }

    const freqGroup = document.getElementById("freqGroup");
    const viewTabsContainer = document.getElementById("viewTabsContainer");

    if (catKey === "general") {
        freqGroup.style.display = "flex";
        viewTabsContainer.style.display = "flex";
    } else {
        freqGroup.style.display = "none";
        viewTabsContainer.style.display = "none";
    }

    [pSlider, document.getElementById("rateSlider"), tSlider].forEach(updateSliderBackground);
    performCalculation();
}

function switchTimeUnit(unit) {
    if (currentTimeUnit === unit) return;
    currentTimeUnit = unit;

    const timeInput = document.getElementById("timeInput");
    const timeSlider = document.getElementById("timeSlider");
    const unitYearsBtn = document.getElementById("unitYears");
    const unitMonthsBtn = document.getElementById("unitMonths");

    const minTick = document.getElementById("minTimeTick");
    const midTick = document.getElementById("midTimeTick");
    const maxTick = document.getElementById("maxTimeTick");

    const config = categoryDefaults[currentCategory] || categoryDefaults.general;

    if (unit === "Y") {
        unitYearsBtn.classList.add("active");
        unitMonthsBtn.classList.remove("active");
        
        timeSlider.min = 1;
        timeSlider.max = config.tMax;
        timeSlider.value = Math.max(1, Math.round(parseFloat(timeInput.value) / 12) || config.tVal);
        timeInput.value = timeSlider.value;
        
        minTick.textContent = "1 Yr";
        midTick.textContent = Math.round(config.tMax / 2) + " Yrs";
        maxTick.textContent = config.tMax + " Yrs";
    } else {
        unitMonthsBtn.classList.add("active");
        unitYearsBtn.classList.remove("active");
        
        const maxMonths = config.tMax * 12;
        timeSlider.min = 1;
        timeSlider.max = maxMonths;
        timeSlider.value = Math.max(1, Math.round(parseFloat(timeInput.value) * 12) || (config.tVal * 12));
        timeInput.value = timeSlider.value;
        
        minTick.textContent = "1 Mo";
        midTick.textContent = Math.round(maxMonths / 2) + " Mos";
        maxTick.textContent = maxMonths + " Mos";
    }

    updateSliderBackground(timeSlider);
    performCalculation();
}

function updateSliderBackground(slider) {
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const val = parseFloat(slider.value);
    const percentage = ((val - min) / (max - min)) * 100;
    const activeColor = "#65a30d"; // Rich Olive Green
    const trackColor = currentTheme === "light" ? "rgba(15, 23, 42, 0.1)" : "rgba(255, 255, 255, 0.1)";
    slider.style.background = `linear-gradient(to right, ${activeColor} 0%, ${activeColor} ${percentage}%, ${trackColor} ${percentage}%, ${trackColor} 100%)`;
}

function resetForm() {
    applyCategoryTheme(currentCategory, true);
}

// Perform Flask API Calculation
async function performCalculation() {
    const principal = parseFloat(document.getElementById("principalInput").value) || 0;
    const rate = parseFloat(document.getElementById("rateInput").value) || 0;
    const timePeriod = parseFloat(document.getElementById("timeInput").value) || 0;
    const compoundingFreq = parseInt(document.getElementById("freqSelect").value) || 1;

    if (principal <= 0 || timePeriod <= 0) return;

    const payload = {
        calc_category: currentCategory,
        principal: principal,
        rate: rate,
        time_period: timePeriod,
        time_unit: currentTimeUnit,
        compounding_freq: compoundingFreq
    };

    try {
        const response = await fetch("/api/calculate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (data.status === "success") {
            renderResults(data);
        } else {
            console.error("Calculation Error:", data.message);
        }
    } catch (err) {
        console.error("API Fetch Failed:", err);
    }
}

function formatCurrency(val) {
    return currentCurrency + " " + Number(val).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Render Results Dashboard
function renderResults(data) {
    const isLoan = currentCategory !== "general";
    const P = data.inputs.principal;
    const unitLabel = currentTimeUnit === "Y" ? "Years" : "Months";

    const investmentMetrics = document.getElementById("investmentMetrics");
    const loanMetrics = document.getElementById("loanMetrics");

    if (isLoan) {
        investmentMetrics.style.display = "none";
        loanMetrics.style.display = "grid";

        const loan = data.loan_details;
        document.getElementById("valEmi").textContent = formatCurrency(loan.monthly_emi);
        document.getElementById("valLoanInterest").textContent = formatCurrency(loan.total_interest_payable);
        document.getElementById("valLoanTotal").textContent = formatCurrency(loan.total_payment);

        document.getElementById("bannerTitle").textContent = `${data.category.name} Summary`;
        document.getElementById("bannerDesc").innerHTML = `Monthly EMI is <strong>${formatCurrency(loan.monthly_emi)}</strong>. Total interest represents <strong>${loan.interest_to_principal_ratio}%</strong> of principal over ${data.inputs.time_period} ${unitLabel}.`;

        document.getElementById("donutChartTitle").textContent = "Loan Outflow Breakdown";
        document.getElementById("lineChartTitle").textContent = `Amount vs Time (${unitLabel})`;

        latestScheduleData = data.loan_schedule;
        updateLoanCharts(P, loan.total_interest_payable, data.loan_schedule, unitLabel);
        populateLoanScheduleTable(data.loan_schedule, unitLabel);

    } else {
        investmentMetrics.style.display = "grid";
        loanMetrics.style.display = "none";

        const SI = data.simple_interest;
        const CI = data.compound_interest;
        const Comp = data.comparison;

        document.getElementById("valPrincipal").textContent = formatCurrency(P);
        document.getElementById("valSiInterest").textContent = formatCurrency(SI.interest);
        document.getElementById("valSiTotal").textContent = formatCurrency(SI.total_amount);
        document.getElementById("valCiInterest").textContent = formatCurrency(CI.interest);
        document.getElementById("valCiTotal").textContent = formatCurrency(CI.total_amount);

        document.getElementById("bannerTitle").textContent = "Compounding Power Boost!";
        document.getElementById("bannerDesc").innerHTML = `Compound Interest earns <strong>${formatCurrency(Comp.difference)}</strong> extra compared to Simple Interest over ${data.inputs.time_period} ${unitLabel}.`;

        document.getElementById("donutChartTitle").textContent = "Wealth Breakdown";
        document.getElementById("lineChartTitle").textContent = `Amount vs Time (${unitLabel})`;

        latestScheduleData = data.investment_schedule;
        updateInvestmentCharts(P, SI.interest, CI.interest, data.investment_schedule, unitLabel);
        populateInvestmentScheduleTable(data.investment_schedule, unitLabel);
        updateViewModeDisplay();
    }
}

function updateViewModeDisplay() {
    if (currentCategory !== "general") return;

    const cardSimple = document.getElementById("cardSimple");
    const cardCompound = document.getElementById("cardCompound");
    const bonusBanner = document.getElementById("bonusBanner");

    if (currentViewMode === "both") {
        cardSimple.style.display = "flex";
        cardCompound.style.display = "flex";
        bonusBanner.style.display = "flex";
    } else if (currentViewMode === "simple") {
        cardSimple.style.display = "flex";
        cardCompound.style.display = "none";
        bonusBanner.style.display = "none";
    } else if (currentViewMode === "compound") {
        cardSimple.style.display = "none";
        cardCompound.style.display = "flex";
        bonusBanner.style.display = "flex";
    }

    if (lineChartInstance) {
        lineChartInstance.data.datasets[1].hidden = (currentViewMode === "compound");
        lineChartInstance.data.datasets[2].hidden = (currentViewMode === "simple");
        lineChartInstance.update();
    }
}

// Chart.js Initialization & Render with Navy Blue, White & Olive Green Colors
function initCharts() {
    const textColor = currentTheme === "light" ? "#0f172a" : "#ffffff";
    const gridColor = currentTheme === "light" ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.1)";

    const ctxDonut = document.getElementById("donutChart").getContext("2d");
    donutChartInstance = new Chart(ctxDonut, {
        type: 'doughnut',
        data: {
            labels: ['Principal Invested', 'Simple Interest', 'Compound Extra Gain'],
            datasets: [{
                data: [10000, 4250, 786.56],
                backgroundColor: ['#0f172a', '#64748b', '#65a30d'],
                borderWidth: 0,
                hoverOffset: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true, position: 'bottom', labels: { color: textColor, font: { family: 'Inter' } } },
                tooltip: {
                    callbacks: {
                        label: function(ctx) { return ` ${ctx.label}: ${formatCurrency(ctx.raw)}`; }
                    }
                }
            },
            cutout: '70%'
        }
    });

    const ctxLine = document.getElementById("lineChart").getContext("2d");
    lineChartInstance = new Chart(ctxLine, {
        type: 'line',
        data: {
            labels: ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5'],
            datasets: [
                { label: 'Principal Baseline', data: [10000, 10000, 10000, 10000, 10000], borderColor: '#0f172a', borderDash: [5, 5], fill: false },
                { label: 'Simple Interest Total', data: [10850, 11700, 12550, 13400, 14250], borderColor: '#64748b', backgroundColor: 'rgba(100, 116, 139, 0.1)', fill: true, tension: 0.3 },
                { label: 'Compound Interest Total', data: [10850, 11772, 12771, 13856, 15036], borderColor: '#65a30d', backgroundColor: 'rgba(101, 163, 13, 0.15)', fill: true, tension: 0.3 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: { display: true, position: 'top', labels: { color: textColor, font: { family: 'Inter', size: 11 } } },
                tooltip: {
                    titleFont: { family: 'Outfit', size: 13 },
                    bodyFont: { family: 'Inter', size: 12 },
                    callbacks: {
                        title: function(tooltipItems) {
                            return `${tooltipItems[0].label}`;
                        },
                        label: function(ctx) {
                            return ` ${ctx.dataset.label}: ${formatCurrency(ctx.raw)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Duration / Time Period',
                        color: '#64748b',
                        font: { family: 'Outfit', size: 12, weight: 'bold' }
                    },
                    grid: { color: gridColor },
                    ticks: { color: textColor, font: { family: 'Inter' } }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Amount',
                        color: '#64748b',
                        font: { family: 'Outfit', size: 12, weight: 'bold' }
                    },
                    grid: { color: gridColor },
                    ticks: {
                        color: textColor,
                        font: { family: 'Inter' },
                        callback: function(val) { return currentCurrency + val.toLocaleString(); }
                    }
                }
            }
        }
    });
}

function updateInvestmentCharts(principal, siInterest, ciInterest, schedule, unitLabel) {
    if (!donutChartInstance || !lineChartInstance) return;

    donutChartInstance.data.labels = ['Principal Invested', 'Simple Interest', 'Compound Extra Gain'];
    donutChartInstance.data.datasets[0].data = [principal, siInterest, Math.max(0, ciInterest - siInterest)];
    donutChartInstance.data.datasets[0].backgroundColor = ['#0f172a', '#64748b', '#65a30d'];
    donutChartInstance.update();

    const labels = schedule.map(s => s.label);
    lineChartInstance.data.labels = labels;

    lineChartInstance.options.scales.x.title.text = `Time Period (${unitLabel})`;
    lineChartInstance.options.scales.y.title.text = `Amount (${currentCurrency})`;

    lineChartInstance.data.datasets[0].label = "Principal Amount";
    lineChartInstance.data.datasets[0].data = schedule.map(() => principal);
    
    lineChartInstance.data.datasets[1].label = "Simple Interest Total Amount";
    lineChartInstance.data.datasets[1].data = schedule.map(s => s.si_total_balance);
    
    lineChartInstance.data.datasets[2].label = "Compound Interest Total Amount";
    lineChartInstance.data.datasets[2].data = schedule.map(s => s.ci_total_balance);
    
    lineChartInstance.update();
}

function updateLoanCharts(principal, totalInterest, schedule, unitLabel) {
    if (!donutChartInstance || !lineChartInstance) return;

    donutChartInstance.data.labels = ['Principal Loan Amount', 'Total Interest Payable'];
    donutChartInstance.data.datasets[0].data = [principal, totalInterest];
    donutChartInstance.data.datasets[0].backgroundColor = ['#0f172a', '#65a30d'];
    donutChartInstance.update();

    const labels = schedule.map(s => s.label);
    lineChartInstance.data.labels = labels;

    lineChartInstance.options.scales.x.title.text = `Loan Tenure (${unitLabel})`;
    lineChartInstance.options.scales.y.title.text = `Amount (${currentCurrency})`;

    lineChartInstance.data.datasets[0].label = "Remaining Loan Balance";
    lineChartInstance.data.datasets[0].data = schedule.map(s => s.balance);
    
    lineChartInstance.data.datasets[1].label = "Cumulative Principal Paid Amount";
    lineChartInstance.data.datasets[1].data = schedule.map(s => s.cumulative_principal);
    
    lineChartInstance.data.datasets[2].label = "Cumulative Interest Paid Amount";
    lineChartInstance.data.datasets[2].data = schedule.map(s => s.cumulative_interest);
    
    lineChartInstance.update();
}

// Populate Tables
function populateInvestmentScheduleTable(schedule, unitLabel) {
    document.getElementById("tableSectionTitle").textContent = `${unitLabel}-by-${unitLabel.slice(0, -1)} Growth Schedule`;
    document.getElementById("tableSectionSub").textContent = `Detailed breakdown of ${unitLabel.toLowerCase()} interest accrued and cumulative balance`;

    const thead = document.getElementById("scheduleTableHead");
    thead.innerHTML = `
        <tr>
            <th>${unitLabel.slice(0, -1)}</th>
            <th>Simple Interest (${unitLabel.slice(0, -1)}ly)</th>
            <th>Simple Total Amount</th>
            <th>Compound Interest (${unitLabel.slice(0, -1)}ly)</th>
            <th>Compound Total Amount</th>
            <th>Compounding Extra Profit</th>
        </tr>
    `;

    const tbody = document.getElementById("scheduleTableBody");
    tbody.innerHTML = "";

    schedule.forEach(row => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="year-cell">${row.label}</td>
            <td class="highlight-navy">+${formatCurrency(row.si_interest_period)}</td>
            <td>${formatCurrency(row.si_total_balance)}</td>
            <td class="highlight-olive">+${formatCurrency(row.ci_interest_period)}</td>
            <td class="highlight-olive">${formatCurrency(row.ci_total_balance)}</td>
            <td class="diff-cell">+${formatCurrency(row.difference)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function populateLoanScheduleTable(schedule, unitLabel) {
    document.getElementById("tableSectionTitle").textContent = `Loan Repayment Schedule (${unitLabel})`;
    document.getElementById("tableSectionSub").textContent = `Breakdown of principal repayment, interest component, and remaining loan balance`;

    const thead = document.getElementById("scheduleTableHead");
    thead.innerHTML = `
        <tr>
            <th>${unitLabel.slice(0, -1)}</th>
            <th>Principal Repaid (${unitLabel.slice(0, -1)}ly)</th>
            <th>Interest Paid (${unitLabel.slice(0, -1)}ly)</th>
            <th>Total Principal Paid Amount</th>
            <th>Total Interest Paid Amount</th>
            <th>Remaining Loan Balance</th>
        </tr>
    `;

    const tbody = document.getElementById("scheduleTableBody");
    tbody.innerHTML = "";

    schedule.forEach(row => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="year-cell">${row.label}</td>
            <td class="highlight-navy">${formatCurrency(row.principal_paid_period)}</td>
            <td class="highlight-olive">${formatCurrency(row.interest_paid_period)}</td>
            <td>${formatCurrency(row.cumulative_principal)}</td>
            <td>${formatCurrency(row.cumulative_interest)}</td>
            <td class="diff-cell">${formatCurrency(row.balance)}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Export CSV
function exportScheduleToCSV() {
    if (!latestScheduleData || latestScheduleData.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    const unitLabel = currentTimeUnit === "Y" ? "Year" : "Month";

    if (currentCategory === "general") {
        csvContent += `${unitLabel},Simple Interest Earned,Simple Total Amount,Compound Interest Earned,Compound Total Amount,Compounding Extra Gain\n`;
        latestScheduleData.forEach(row => {
            csvContent += `${row.label},${row.si_interest_period},${row.si_total_balance},${row.ci_interest_period},${row.ci_total_balance},${row.difference}\n`;
        });
    } else {
        csvContent += `${unitLabel},Principal Repaid,Interest Paid,Cumulative Principal Amount,Cumulative Interest Amount,Remaining Balance\n`;
        latestScheduleData.forEach(row => {
            csvContent += `${row.label},${row.principal_paid_period},${row.interest_paid_period},${row.cumulative_principal},${row.cumulative_interest},${row.balance}\n`;
        });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${currentCategory}_${unitLabel.toLowerCase()}_schedule.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
