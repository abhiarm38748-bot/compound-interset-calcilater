import math
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

# Standard Investment Formulas
def calculate_simple_interest(principal, rate, time_in_years):
    """
    Simple Interest Formula: SI = (P * R * T) / 100
    Total = P + SI
    """
    interest = (principal * rate * time_in_years) / 100.0
    total_amount = principal + interest
    return round(interest, 2), round(total_amount, 2)

def calculate_compound_interest(principal, rate, time_in_years, compounding_freq=1):
    """
    Compound Interest Formula: A = P * (1 + R / (100 * n))^(n * T)
    CI = A - P
    """
    n = max(1, int(compounding_freq))
    amount = principal * ((1 + (rate / (100.0 * n))) ** (n * time_in_years))
    interest = amount - principal
    return round(interest, 2), round(amount, 2)

# Standard Loan EMI Formula
def calculate_loan_emi(principal, rate, tenure_months):
    """
    EMI = [P x r x (1+r)^n] / [(1+r)^n - 1]
    where r = rate / (12 * 100), n = tenure in months
    """
    n = int(round(tenure_months))
    if n <= 0:
        return 0.0, 0.0, 0.0

    r = (rate / 100.0) / 12.0
    
    if r == 0:
        emi = principal / n
    else:
        emi = (principal * r * ((1 + r) ** n)) / (((1 + r) ** n) - 1)
        
    emi = round(emi, 2)
    total_payment = round(emi * n, 2)
    total_interest = round(total_payment - principal, 2)
    
    return emi, total_interest, total_payment

def generate_growth_schedule(principal, rate, time_period, time_unit="Y", compounding_freq=1):
    """
    Generates a breakdown for Simple and Compound Interest by Year or Month.
    """
    schedule = []
    
    if time_unit == "M":
        total_steps = int(round(time_period))
        if total_steps <= 0:
            total_steps = 1
            
        for m in range(1, total_steps + 1):
            t_years = m / 12.0
            si_interest, si_total = calculate_simple_interest(principal, rate, t_years)
            ci_interest, ci_total = calculate_compound_interest(principal, rate, t_years, compounding_freq)
            
            prev_t_years = (m - 1) / 12.0
            prev_ci_total = calculate_compound_interest(principal, rate, prev_t_years, compounding_freq)[1] if m > 1 else principal
            month_ci_earned = round(ci_total - prev_ci_total, 2)
            month_si_earned = round((principal * rate * (1.0 / 12.0)) / 100.0, 2)

            schedule.append({
                "period": m,
                "label": f"Month {m}",
                "unit": "Month",
                "si_interest_period": month_si_earned,
                "si_total_interest": si_interest,
                "si_total_balance": si_total,
                "ci_interest_period": month_ci_earned,
                "ci_total_interest": ci_interest,
                "ci_total_balance": ci_total,
                "difference": round(ci_total - si_total, 2)
            })
    else:
        total_steps = math.ceil(time_period)
        if total_steps == 0:
            total_steps = 1
            
        for yr in range(1, total_steps + 1):
            effective_t = min(float(yr), time_period)
            si_interest, si_total = calculate_simple_interest(principal, rate, effective_t)
            ci_interest, ci_total = calculate_compound_interest(principal, rate, effective_t, compounding_freq)
            
            prev_ci_total = calculate_compound_interest(principal, rate, effective_t - 1, compounding_freq)[1] if yr > 1 else principal
            year_ci_earned = round(ci_total - prev_ci_total, 2)
            year_si_earned = round((principal * rate * min(1.0, time_period - (yr - 1))) / 100.0, 2)

            schedule.append({
                "period": yr,
                "label": f"Year {yr}",
                "unit": "Year",
                "si_interest_period": year_si_earned,
                "si_total_interest": si_interest,
                "si_total_balance": si_total,
                "ci_interest_period": year_ci_earned,
                "ci_total_interest": ci_interest,
                "ci_total_balance": ci_total,
                "difference": round(ci_total - si_total, 2)
            })
        
    return schedule

def generate_loan_schedule(principal, rate, time_period, time_unit="Y"):
    """
    Generates a repayment schedule breakdown by Year or Month.
    """
    n = int(round(time_period * 12.0 if time_unit == "Y" else time_period))
    r = (rate / 100.0) / 12.0
    emi, _, _ = calculate_loan_emi(principal, rate, n)
    
    schedule = []
    balance = principal
    cumulative_interest = 0.0
    cumulative_principal = 0.0
    
    if time_unit == "M":
        for m in range(1, n + 1):
            interest_month = round(balance * r, 2)
            principal_month = round(emi - interest_month, 2)
            
            if m == n or balance - principal_month < 0:
                principal_month = balance
                
            balance = round(balance - principal_month, 2)
            if balance < 0:
                balance = 0.0

            cumulative_interest = round(cumulative_interest + interest_month, 2)
            cumulative_principal = round(cumulative_principal + principal_month, 2)

            schedule.append({
                "period": m,
                "label": f"Month {m}",
                "unit": "Month",
                "interest_paid_period": interest_month,
                "principal_paid_period": principal_month,
                "cumulative_interest": cumulative_interest,
                "cumulative_principal": cumulative_principal,
                "balance": balance
            })
    else:
        yearly_acc = {"interest_paid": 0.0, "principal_paid": 0.0}
        for m in range(1, n + 1):
            interest_month = round(balance * r, 2)
            principal_month = round(emi - interest_month, 2)
            
            if m == n or balance - principal_month < 0:
                principal_month = balance
                
            balance = round(balance - principal_month, 2)
            if balance < 0:
                balance = 0.0

            cumulative_interest = round(cumulative_interest + interest_month, 2)
            cumulative_principal = round(cumulative_principal + principal_month, 2)
            
            yearly_acc["interest_paid"] += interest_month
            yearly_acc["principal_paid"] += principal_month

            if m % 12 == 0 or m == n:
                yr_num = (m - 1) // 12 + 1
                schedule.append({
                    "period": yr_num,
                    "label": f"Year {yr_num}",
                    "unit": "Year",
                    "interest_paid_period": round(yearly_acc["interest_paid"], 2),
                    "principal_paid_period": round(yearly_acc["principal_paid"], 2),
                    "cumulative_interest": cumulative_interest,
                    "cumulative_principal": cumulative_principal,
                    "balance": balance
                })
                yearly_acc = {"interest_paid": 0.0, "principal_paid": 0.0}

    return schedule

@app.route("/")
@app.route("/calculator")
@app.route("/interest-calculator")
def index():
    return render_template("index.html")

@app.route("/api/calculate", methods=["POST"])
def api_calculate():
    try:
        data = request.get_json() or {}
        
        calc_category = str(data.get("calc_category", "general")).lower()
        principal = float(data.get("principal", 0))
        rate = float(data.get("rate", 0))
        time_period = float(data.get("time_period", 0))
        time_unit = str(data.get("time_unit", "Y")).upper()
        compounding_freq = int(data.get("compounding_freq", 1))
        
        if principal <= 0:
            return jsonify({"status": "error", "message": "Principal / Loan Amount must be greater than zero."}), 400
        if rate < 0:
            return jsonify({"status": "error", "message": "Interest rate cannot be negative."}), 400
        if time_period <= 0:
            return jsonify({"status": "error", "message": "Time period / Loan tenure must be greater than zero."}), 400

        time_in_years = time_period if time_unit == "Y" else time_period / 12.0
        tenure_months = time_period * 12.0 if time_unit == "Y" else time_period

        # General Investment Calculations
        si_interest, si_total = calculate_simple_interest(principal, rate, time_in_years)
        ci_interest, ci_total = calculate_compound_interest(principal, rate, time_in_years, compounding_freq)
        difference = round(ci_interest - si_interest, 2)
        investment_schedule = generate_growth_schedule(principal, rate, time_period, time_unit, compounding_freq)

        # Loan EMI Calculations
        emi, loan_interest, loan_total_payment = calculate_loan_emi(principal, rate, tenure_months)
        loan_schedule = generate_loan_schedule(principal, rate, time_period, time_unit)

        category_info = {
            "general": {"name": "General Investment", "type": "investment"},
            "home_loan": {"name": "Home Loan", "type": "loan"},
            "personal_loan": {"name": "Personal Loan", "type": "loan"},
            "car_loan": {"name": "Car Loan", "type": "loan"},
            "education_loan": {"name": "Education Loan", "type": "loan"}
        }

        cat_meta = category_info.get(calc_category, category_info["general"])

        response = {
            "status": "success",
            "category": cat_meta,
            "inputs": {
                "principal": principal,
                "rate": rate,
                "time_period": time_period,
                "time_unit": time_unit,
                "time_in_years": round(time_in_years, 4),
                "tenure_months": int(round(tenure_months)),
                "compounding_freq": compounding_freq
            },
            "simple_interest": {
                "interest": si_interest,
                "total_amount": si_total,
                "formula": "SI = (P * R * T) / 100"
            },
            "compound_interest": {
                "interest": ci_interest,
                "total_amount": ci_total,
                "formula": f"CI = P * (1 + R / (100 * {compounding_freq}))^({compounding_freq} * T) - P"
            },
            "comparison": {
                "difference": difference,
                "growth_percentage": round((ci_interest / principal) * 100, 2) if principal > 0 else 0,
                "additional_wealth_factor": round(ci_interest / si_interest, 2) if si_interest > 0 else 1.0
            },
            "loan_details": {
                "monthly_emi": emi,
                "total_interest_payable": loan_interest,
                "total_payment": loan_total_payment,
                "interest_to_principal_ratio": round((loan_interest / principal) * 100, 2) if principal > 0 else 0
            },
            "investment_schedule": investment_schedule,
            "loan_schedule": loan_schedule
        }

        return jsonify(response), 200

    except ValueError:
        return jsonify({"status": "error", "message": "Invalid numeric input provided."}), 400
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
