import unittest
import json
from app import (
    app,
    calculate_simple_interest,
    calculate_compound_interest,
    calculate_loan_emi,
    generate_growth_schedule,
    generate_loan_schedule
)

class TestFinancialFormulas(unittest.TestCase):
    """Unit tests for mathematical calculation formulas and schedule generators."""

    def test_calculate_simple_interest(self):
        # SI = (10000 * 8.5 * 5) / 100 = 4250.00, Total = 14250.00
        interest, total = calculate_simple_interest(10000, 8.5, 5)
        self.assertEqual(interest, 4250.00)
        self.assertEqual(total, 14250.00)

    def test_calculate_compound_interest_annual(self):
        # A = 10000 * (1 + 0.085)^5 = 15036.57, Interest = 5036.57
        interest, total = calculate_compound_interest(10000, 8.5, 5, compounding_freq=1)
        self.assertEqual(interest, 5036.57)
        self.assertEqual(total, 15036.57)

    def test_calculate_compound_interest_quarterly(self):
        # Compounding 4 times a year
        interest, total = calculate_compound_interest(10000, 8.5, 5, compounding_freq=4)
        self.assertGreater(interest, 5036.57)  # Quarterly yields higher returns than annual
        self.assertEqual(total, round(10000 + interest, 2))

    def test_calculate_loan_emi_standard(self):
        # Principal: 250,000, Rate: 8.5%, Tenure: 240 months (20 Years)
        emi, total_interest, total_payment = calculate_loan_emi(250000, 8.5, 240)
        self.assertGreater(emi, 0)
        self.assertAlmostEqual(total_payment, round(emi * 240, 2), delta=0.5)
        self.assertEqual(total_interest, round(total_payment - 250000, 2))

    def test_calculate_loan_emi_zero_rate(self):
        # Zero interest loan: EMI = 12000 / 12 = 1000
        emi, total_interest, total_payment = calculate_loan_emi(12000, 0.0, 12)
        self.assertEqual(emi, 1000.00)
        self.assertEqual(total_interest, 0.00)
        self.assertEqual(total_payment, 12000.00)

    def test_generate_growth_schedule_yearly(self):
        schedule = generate_growth_schedule(10000, 8.5, 5, time_unit="Y", compounding_freq=1)
        self.assertEqual(len(schedule), 5)
        self.assertEqual(schedule[0]["label"], "Year 1")
        self.assertEqual(schedule[-1]["label"], "Year 5")
        self.assertEqual(schedule[-1]["ci_total_balance"], 15036.57)

    def test_generate_growth_schedule_monthly(self):
        schedule = generate_growth_schedule(10000, 8.5, 6, time_unit="M", compounding_freq=1)
        self.assertEqual(len(schedule), 6)
        self.assertEqual(schedule[0]["label"], "Month 1")
        self.assertEqual(schedule[-1]["label"], "Month 6")

    def test_generate_loan_schedule(self):
        # 3-year loan breakdown by year
        schedule = generate_loan_schedule(15000, 12.5, 3, time_unit="Y")
        self.assertEqual(len(schedule), 3)
        self.assertEqual(schedule[-1]["balance"], 0.0)  # Final balance must reach 0.0


class TestFlaskRoutesAndAPI(unittest.TestCase):
    """Integration test suite for Flask web routes and REST API endpoints."""

    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True

    def test_index_routes(self):
        # Test main endpoints return HTTP 200 OK
        for route in ["/", "/calculator", "/interest-calculator"]:
            response = self.app.get(route)
            self.assertEqual(response.status_code, 200)
            self.assertIn(b"Finassist", response.data)

    def test_api_calculate_general_investment(self):
        payload = {
            "calc_category": "general",
            "principal": 10000,
            "rate": 8.5,
            "time_period": 5,
            "time_unit": "Y",
            "compounding_freq": 1
        }
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 200)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["category"]["name"], "General Investment")
        self.assertEqual(data["simple_interest"]["interest"], 4250.00)
        self.assertEqual(data["compound_interest"]["interest"], 5036.57)
        self.assertEqual(data["comparison"]["difference"], 786.57)
        self.assertEqual(len(data["investment_schedule"]), 5)

    def test_api_calculate_home_loan(self):
        payload = {
            "calc_category": "home_loan",
            "principal": 250000,
            "rate": 8.5,
            "time_period": 20,
            "time_unit": "Y"
        }
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 200)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["category"]["name"], "Home Loan")
        self.assertGreater(data["loan_details"]["monthly_emi"], 0)
        self.assertEqual(len(data["loan_schedule"]), 20)

    def test_api_calculate_personal_loan(self):
        payload = {
            "calc_category": "personal_loan",
            "principal": 15000,
            "rate": 12.5,
            "time_period": 3,
            "time_unit": "Y"
        }
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 200)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["category"]["name"], "Personal Loan")

    def test_api_calculate_car_loan(self):
        payload = {
            "calc_category": "car_loan",
            "principal": 35000,
            "rate": 9.0,
            "time_period": 5,
            "time_unit": "Y"
        }
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 200)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["category"]["name"], "Car Loan")

    def test_api_calculate_education_loan(self):
        payload = {
            "calc_category": "education_loan",
            "principal": 50000,
            "rate": 9.5,
            "time_period": 10,
            "time_unit": "Y"
        }
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 200)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["category"]["name"], "Education Loan")

    def test_api_calculate_monthly_tenure(self):
        payload = {
            "calc_category": "personal_loan",
            "principal": 15000,
            "rate": 12.5,
            "time_period": 36,
            "time_unit": "M"
        }
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 200)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "success")
        self.assertEqual(len(data["loan_schedule"]), 36)

    def test_api_calculate_invalid_principal(self):
        payload = {"calc_category": "general", "principal": 0, "rate": 5, "time_period": 5}
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 400)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "error")
        self.assertIn("Principal", data["message"])

    def test_api_calculate_negative_rate(self):
        payload = {"calc_category": "general", "principal": 10000, "rate": -5, "time_period": 5}
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 400)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "error")
        self.assertIn("rate", data["message"])

    def test_api_calculate_invalid_time(self):
        payload = {"calc_category": "general", "principal": 10000, "rate": 5, "time_period": 0}
        response = self.app.post("/api/calculate", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 400)

        data = json.loads(response.data)
        self.assertEqual(data["status"], "error")

if __name__ == "__main__":
    unittest.main()
