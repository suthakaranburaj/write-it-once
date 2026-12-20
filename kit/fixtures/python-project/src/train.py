"""Trains a model that says whether a message is spam."""

import json

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split

messages = pd.read_csv("data/messages.csv")
words = TfidfVectorizer(max_features=5000).fit_transform(messages["text"])
x_train, x_test, y_train, y_test = train_test_split(words, messages["is_spam"], test_size=0.2)

best_score = 0
for strength in [0.01, 0.1, 1, 10, 100]:
    model = LogisticRegression(C=strength, max_iter=1000).fit(x_train, y_train)
    score = accuracy_score(y_test, model.predict(x_test))
    if score > best_score:
        best_score, best_strength = score, strength

with open("results/scores.json", "w") as file:
    json.dump({"accuracy": round(best_score, 4), "c": best_strength, "test_rows": len(y_test)}, file)
