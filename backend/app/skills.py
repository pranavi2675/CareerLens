import re

# The first spelling in each group is the label shown to the candidate.
GROUPS = """
Python|Python3|Python 3
Java
JavaScript|JS
TypeScript|TS
C++
C#
.NET|dotnet
React|ReactJS|React.js
Node.js|nodejs|node js
Next.js|nextjs
Vue|vue.js
Angular
HTML|HTML5
CSS|CSS3
Tailwind CSS|Tailwind
Express|express.js
FastAPI
Flask
Django
Spring Boot
REST APIs|REST API|RESTful APIs
GraphQL
SQL
SQLite
MySQL
PostgreSQL|postgres
MongoDB
Redis
Oracle
Git
GitHub
Docker
Kubernetes|k8s
Linux
AWS|Amazon Web Services
Azure
Google Cloud|GCP
CI/CD
Jenkins
Terraform
Pytest
Jest
Selenium
Playwright
Figma
Power BI|PowerBI
Tableau
Excel
NumPy
Pandas
Scikit-learn|sklearn
PyTorch
TensorFlow
OpenCV
Machine Learning|ML
Deep Learning
NLP|Natural Language Processing
Generative AI|GenAI
LangChain
Kotlin
Swift
Flutter
Rust
PHP
Ruby
Apache Airflow|Airflow
Apache Spark|Spark|PySpark
Scala
Bash
""".strip().splitlines()


def pattern(group: str) -> re.Pattern:
    words = "|".join(re.escape(alias) for alias in group.split("|"))
    return re.compile(r"(?<![\w.])(?:" + words + r")(?!\w)", re.I)


RULES = [(group.split("|")[0], pattern(group)) for group in GROUPS]


def skills_in(text: str) -> list[str]:
    clean = re.sub(r"\bexcel\s+(?:at|in)\b", "", text, flags=re.I)
    return sorted(name for name, rule in RULES if rule.search(clean))



