from sklearn.linear_model import LinearRegression
import joblib

# Sample student training data
X = [
    [1, 50],
    [2, 60],
    [3, 65],
    [4, 75],
    [5, 80],
    [6, 90],
    [7, 95],
    [8, 98]
]

# Actual marks (sample)
y = [35, 45, 55, 65, 75, 82, 90, 95]

model = LinearRegression()
model.fit(X, y)

joblib.dump(model, "marks_model.pkl")

print("AI model trained successfully!")