import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
LLM_MODEL = "llama-3.3-70b-versatile"


def generate_pr_roadmap(
    visa_subclass: str,
    degree_level: str,
    field_of_study: str,
    location: str,
    years_experience: int,
    age: int,
    english_level: str
) -> dict:

    prompt = f"""You are an Australian migration advisor helping an international student.

Student profile:
- Current visa: {visa_subclass}
- Degree: {degree_level} in {field_of_study}
- Location: {location}
- Work experience: {years_experience} years
- Age: {age}
- English: {english_level}

Generate a PR roadmap as a JSON object with this exact structure:
{{
  "estimated_points": <number>,
  "points_breakdown": {{
    "age": <points>,
    "english": <points>,
    "experience": <points>,
    "qualification": <points>,
    "australian_study": <points>,
    "regional_study": <points>
  }},
  "recommended_visas": [
    {{
      "subclass": "189" | "190" | "491",
      "name": "<visa name>",
      "why_suitable": "<1-2 sentences>",
      "estimated_invitation_points": <number>,
      "likelihood": "high" | "medium" | "low"
    }}
  ],
  "immediate_steps": [
    "<specific action to take now>"
  ],
  "timeline": {{
    "next_3_months": "<what to do>",
    "next_6_months": "<what to do>",
    "next_12_months": "<what to do>"
  }},
  "gap_to_address": "<biggest thing holding them back>",
  "skills_assessment_body": "<relevant assessing body for their field>"
}}

Be specific and realistic. Use actual Australian migration points values.
Respond ONLY with the JSON object, no other text."""

    response = groq_client.chat.completions.create(
        model=LLM_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.1,
        max_tokens=1000
    )

    try:
        text = response.choices[0].message.content
        text = text.replace("```json", "").replace("```", "").strip()
        return json.loads(text)
    except Exception as e:
        return {"error": f"Could not generate roadmap: {e}"}