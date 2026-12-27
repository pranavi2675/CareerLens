"""Small synthetic examples labeled for exact core skill overlap."""
from app.matching import Comparison, compare
from app.skills import skills_in

# Résumé, posting, manually expected exact overlap.
CASES = [
    ("Python and PostgreSQL", "Python SQL Docker", {"Python"}),
    ("ReactJS and TS", "React.js and TypeScript; AWS preferred", {"React", "TypeScript"}),
    ("JavaScript and GitHub", "Java Git", set()),
    ("Python, Spark", "Python and Spark", {"Python", "Apache Spark"}),
    ("C# .NET", "C# and .NET", {"C#", ".NET"}),
    ("AWS, Docker", "Required: AWS; Optional: Docker", {"AWS"}),
    ("Java and SQL", "Java, SQL and Python", {"Java", "SQL"}),
    ("Git and Python", "Python required, Git preferred", {"Python"}),
    ("Excel dashboards", "Must excel at communication", set()),
    ("Machine learning", "ML and pandas", {"Machine Learning"}),
]


def evaluate(cases):
    tp = fp = fn = consistent = 0
    for resume, description, expected in cases:
        data = Comparison(title="Developer", company="Example", description=description,
                          resume_text=resume, skills=skills_in(resume))
        result = compare(data)
        actual = set(result.matched)
        tp += len(actual & expected)
        fp += len(actual - expected)
        fn += len(expected - actual)
        consistent += result == compare(data)
        if actual != expected:
            print(description, "extra", actual - expected, "missed", expected - actual)
    print(f"TP={tp} FP={fp} FN={fn} precision={tp/(tp+fp):.3f} recall={tp/(tp+fn):.3f} "
          f"F1={2*tp/(2*tp+fp+fn):.3f} repeatable={consistent}/{len(cases)}")


if __name__ == "__main__":
    print("Regression examples")
    evaluate(CASES)
    print("Additional examples")
    evaluate([
        ("PySpark and PostgreSQL", "Apache Spark and Postgres", {"Apache Spark","PostgreSQL"}),
        ("Excel and Power BI", "Must excel in communication. PowerBI", {"Power BI"}),
        ("Rust", "Maintain Rust services", {"Rust"}),
        ("AWS and Docker", "Docker required, AWS preferred", {"Docker"}),
        ("React.js", "ReactJS and JavaScript", {"React"}),
        ("Java and Spring Boot", "No Java required. Spring Boot", {"Spring Boot"}),
        ("Python and Airflow", "Python and Airflow", {"Python","Apache Airflow"}),
        ("C# and .NET", "C# required. Nice to have .NET", {"C#"}),
    ])



