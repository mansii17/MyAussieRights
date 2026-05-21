import React, { useState } from "react"

const API_URL = "https://3.27.113.192.nip.io"

const SUGGESTED = [
  "Can I work more than 48 hours a fortnight during semester break?",
  "Do I qualify for Medicare as an Indian student?",
  "I'm finishing a Masters in IT in Melbourne — what are my PR options?",
  "What happens to my visa if I fail a unit?",
]

const CATEGORY_LABELS = {
  visa_conditions: "Visa Conditions",
  work_rights: "Work Rights",
  pr_pathway: "PR Pathway",
  entitlements: "Entitlements",
  general: "General",
}

const CATEGORY_COLORS = {
  visa_conditions: "#3b82f6",
  work_rights: "#10b981",
  pr_pathway: "#8b5cf6",
  entitlements: "#f59e0b",
  general: "#6b7280",
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [showRoadmap, setShowRoadmap] = useState(false)
  const [roadmapForm, setRoadmapForm] = useState({
    field_of_study: "", degree_level: "master",
    location: "melbourne", years_experience: 0, age: 25, english_level: "proficient"
  })
  const [roadmapResult, setRoadmapResult] = useState(null)

  async function ask(question) {
    if (!question.trim() || loading) return
    setInput("")
    setLoading(true)
    setMessages(prev => [...prev, { role: "user", content: question }])
    try {
      const res = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: "assistant", ...data }])
    } catch (e) {
      setMessages(prev => [...prev, {
        role: "assistant",
        answer: "Sorry, something went wrong. Make sure the backend is running.",
        sources: [], follow_up_questions: [], query_type: "general"
      }])
    }
    setLoading(false)
  }

  async function generateRoadmap() {
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/pr-roadmap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(roadmapForm)
      })
      setRoadmapResult(await res.json())
    } catch (e) {
      setRoadmapResult({ error: "Failed to generate roadmap." })
    }
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: "100vh", background: "#0f0f13", color: "#e8e6e3",
      fontFamily: "'Georgia', 'Times New Roman', serif",
      display: "flex", flexDirection: "column"
    }}>
      <header style={{
        borderBottom: "1px solid #2a2a35", padding: "20px 24px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        background: "#0f0f13", position: "sticky", top: 0, zIndex: 10
      }}>
        <div>
          <div style={{ fontSize: "20px", fontWeight: "700", letterSpacing: "-0.5px" }}>
            🇦🇺 MyAussieRights
          </div>
          <div style={{ fontSize: "12px", color: "#6b6b7a", marginTop: "2px" }}>
            Visa · Work Rights · PR Pathways for international students
          </div>
        </div>
        <button
          onClick={() => { setShowRoadmap(!showRoadmap); setRoadmapResult(null) }}
          style={{
            background: showRoadmap ? "#8b5cf6" : "transparent",
            border: "1px solid #8b5cf6", color: showRoadmap ? "#fff" : "#8b5cf6",
            padding: "8px 16px", borderRadius: "8px", cursor: "pointer",
            fontSize: "13px", fontFamily: "inherit"
          }}
        >
          {showRoadmap ? "← Back to Chat" : "PR Roadmap →"}
        </button>
      </header>

      {showRoadmap ? (
        <div style={{ maxWidth: "600px", margin: "0 auto", padding: "32px 24px", width: "100%" }}>
          <h2 style={{ fontSize: "24px", marginBottom: "8px" }}>Your PR Pathway</h2>
          <p style={{ color: "#6b6b7a", marginBottom: "28px", fontSize: "14px" }}>
            Tell us about yourself and we'll map your route to permanent residency.
          </p>
          {[
            { label: "Field of Study", key: "field_of_study", type: "text", placeholder: "e.g. Information Technology" },
            { label: "Degree Level", key: "degree_level", type: "select", options: ["bachelor", "master", "phd"] },
            { label: "Location", key: "location", type: "select", options: ["melbourne", "regional_vic", "sydney", "brisbane", "perth"] },
            { label: "Years of Work Experience", key: "years_experience", type: "number" },
            { label: "Age", key: "age", type: "number" },
            { label: "English Level", key: "english_level", type: "select", options: ["competent", "proficient", "superior"] },
          ].map(field => (
            <div key={field.key} style={{ marginBottom: "16px" }}>
              <label style={{ fontSize: "13px", color: "#9b9ba8", display: "block", marginBottom: "6px" }}>
                {field.label}
              </label>
              {field.type === "select" ? (
                <select
                  value={roadmapForm[field.key]}
                  onChange={e => setRoadmapForm(p => ({ ...p, [field.key]: e.target.value }))}
                  style={{
                    width: "100%", background: "#1a1a24", border: "1px solid #2a2a35",
                    color: "#e8e6e3", padding: "10px 12px", borderRadius: "8px",
                    fontSize: "14px", fontFamily: "inherit"
                  }}
                >
                  {field.options.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : (
                <input
                  type={field.type}
                  placeholder={field.placeholder || ""}
                  value={roadmapForm[field.key]}
                  onChange={e => setRoadmapForm(p => ({
                    ...p, [field.key]: field.type === "number" ? parseInt(e.target.value) || 0 : e.target.value
                  }))}
                  style={{
                    width: "100%", background: "#1a1a24", border: "1px solid #2a2a35",
                    color: "#e8e6e3", padding: "10px 12px", borderRadius: "8px",
                    fontSize: "14px", fontFamily: "inherit", boxSizing: "border-box"
                  }}
                />
              )}
            </div>
          ))}
          <button
            onClick={generateRoadmap}
            disabled={loading || !roadmapForm.field_of_study}
            style={{
              width: "100%", background: "#8b5cf6", color: "#fff", border: "none",
              padding: "12px", borderRadius: "8px", fontSize: "15px", cursor: "pointer",
              fontFamily: "inherit", opacity: loading ? 0.6 : 1
            }}
          >
            {loading ? "Generating..." : "Generate My PR Roadmap"}
          </button>

          {roadmapResult && !roadmapResult.error && (
            <div style={{ marginTop: "28px" }}>
              <div style={{
                background: "#1a1a24", border: "1px solid #2a2a35",
                borderRadius: "12px", padding: "20px", marginBottom: "16px", textAlign: "center"
              }}>
                <div style={{ fontSize: "48px", fontWeight: "700", color: "#8b5cf6" }}>
                  {roadmapResult.estimated_points}
                </div>
                <div style={{ color: "#9b9ba8", fontSize: "13px" }}>Estimated Points</div>
                <div style={{ marginTop: "12px", display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap" }}>
                  {Object.entries(roadmapResult.points_breakdown || {}).map(([k, v]) => (
                    <span key={k} style={{ fontSize: "12px", color: "#6b6b7a" }}>
                      {k.replace(/_/g, " ")}: <span style={{ color: "#e8e6e3" }}>{v}</span>
                    </span>
                  ))}
                </div>
              </div>

              {roadmapResult.recommended_visas?.map(v => (
                <div key={v.subclass} style={{
                  background: "#1a1a24", border: "1px solid #2a2a35",
                  borderRadius: "12px", padding: "16px", marginBottom: "12px"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <span style={{ color: "#8b5cf6", fontWeight: "700" }}>Subclass {v.subclass}</span>
                      <span style={{ color: "#9b9ba8", fontSize: "13px", marginLeft: "8px" }}>{v.name}</span>
                    </div>
                    <span style={{
                      fontSize: "11px", padding: "3px 10px", borderRadius: "20px",
                      background: v.likelihood === "high" ? "#10b98120" : v.likelihood === "medium" ? "#f59e0b20" : "#ef444420",
                      color: v.likelihood === "high" ? "#10b981" : v.likelihood === "medium" ? "#f59e0b" : "#ef4444"
                    }}>
                      {v.likelihood} likelihood
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "#9b9ba8", margin: "8px 0 0" }}>{v.why_suitable}</p>
                </div>
              ))}

              <div style={{
                background: "#1a1a24", border: "1px solid #2a2a35",
                borderRadius: "12px", padding: "16px", marginBottom: "12px"
              }}>
                <div style={{ fontWeight: "600", marginBottom: "12px" }}>Your Timeline</div>
                {[["Next 3 months", roadmapResult.timeline?.next_3_months],
                  ["Next 6 months", roadmapResult.timeline?.next_6_months],
                  ["Next 12 months", roadmapResult.timeline?.next_12_months]].map(([label, text]) => (
                  <div key={label} style={{ marginBottom: "10px" }}>
                    <div style={{ fontSize: "12px", color: "#8b5cf6", marginBottom: "3px" }}>{label}</div>
                    <div style={{ fontSize: "13px", color: "#9b9ba8" }}>{text}</div>
                  </div>
                ))}
              </div>

              {roadmapResult.gap_to_address && (
                <div style={{
                  background: "#1a1a24", border: "1px solid #f59e0b40",
                  borderRadius: "12px", padding: "16px"
                }}>
                  <div style={{ fontSize: "12px", color: "#f59e0b", marginBottom: "6px" }}>⚠ Biggest gap to address</div>
                  <div style={{ fontSize: "13px", color: "#9b9ba8" }}>{roadmapResult.gap_to_address}</div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", maxWidth: "720px", margin: "0 auto", width: "100%", padding: "0 16px" }}>
          {messages.length === 0 && (
            <div style={{ padding: "40px 0 24px" }}>
              <h1 style={{ fontSize: "28px", fontWeight: "700", marginBottom: "8px", letterSpacing: "-0.5px" }}>
                Know your rights.<br />Know your path.
              </h1>
              <p style={{ color: "#6b6b7a", fontSize: "15px", marginBottom: "28px" }}>
                Ask anything about your visa, work rights, Medicare, or PR pathway in Australia.
              </p>
              <div style={{ display: "grid", gap: "10px" }}>
                {SUGGESTED.map(q => (
                  <button key={q} onClick={() => ask(q)} style={{
                    background: "#1a1a24", border: "1px solid #2a2a35", color: "#c8c6c3",
                    padding: "12px 16px", borderRadius: "10px", cursor: "pointer",
                    textAlign: "left", fontSize: "13px", fontFamily: "inherit"
                  }}
                  onMouseOver={e => e.currentTarget.style.borderColor = "#8b5cf6"}
                  onMouseOut={e => e.currentTarget.style.borderColor = "#2a2a35"}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ flex: 1, overflowY: "auto", paddingBottom: "16px" }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ marginBottom: "20px" }}>
                {msg.role === "user" ? (
                  <div style={{
                    background: "#1a1a24", border: "1px solid #2a2a35",
                    borderRadius: "12px", padding: "14px 16px",
                    fontSize: "15px", color: "#e8e6e3"
                  }}>
                    {msg.content}
                  </div>
                ) : (
                  <div>
                    {msg.query_type && (
                      <div style={{ marginBottom: "8px" }}>
                        <span style={{
                          fontSize: "11px", padding: "3px 10px", borderRadius: "20px",
                          background: `${CATEGORY_COLORS[msg.query_type]}20`,
                          color: CATEGORY_COLORS[msg.query_type]
                        }}>
                          {CATEGORY_LABELS[msg.query_type]}
                        </span>
                      </div>
                    )}
                    <div style={{ fontSize: "14px", lineHeight: "1.7", color: "#c8c6c3", whiteSpace: "pre-wrap" }}>
                      {msg.answer}
                    </div>
                    {msg.sources?.length > 0 && (
                      <div style={{ marginTop: "12px" }}>
                        <div style={{ fontSize: "11px", color: "#6b6b7a", marginBottom: "6px" }}>Sources</div>
                        {msg.sources.map((s, j) => (
                          <a key={j} href={s.url} target="_blank" rel="noreferrer" style={{
                            display: "block", fontSize: "12px", color: "#8b5cf6",
                            textDecoration: "none", marginBottom: "3px"
                          }}>
                            ↗ {s.section || s.url}
                          </a>
                        ))}
                      </div>
                    )}
                    {msg.follow_up_questions?.length > 0 && (
                      <div style={{ marginTop: "14px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {msg.follow_up_questions.map((q, j) => (
                          <button key={j} onClick={() => ask(q)} style={{
                            background: "transparent", border: "1px solid #2a2a35",
                            color: "#9b9ba8", padding: "6px 12px", borderRadius: "20px",
                            cursor: "pointer", fontSize: "12px", fontFamily: "inherit"
                          }}>
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div style={{ color: "#6b6b7a", fontSize: "13px", padding: "8px 0" }}>
                Searching official sources...
              </div>
            )}
          </div>

          <div style={{
            position: "sticky", bottom: 0, background: "#0f0f13",
            padding: "16px 0", borderTop: "1px solid #2a2a35"
          }}>
            <div style={{ display: "flex", gap: "10px" }}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && ask(input)}
                placeholder="Ask about your visa, work rights, or PR pathway..."
                style={{
                  flex: 1, background: "#1a1a24", border: "1px solid #2a2a35",
                  color: "#e8e6e3", padding: "12px 16px", borderRadius: "10px",
                  fontSize: "14px", fontFamily: "inherit", outline: "none"
                }}
              />
              <button
                onClick={() => ask(input)}
                disabled={loading || !input.trim()}
                style={{
                  background: "#8b5cf6", color: "#fff", border: "none",
                  padding: "12px 20px", borderRadius: "10px", cursor: "pointer",
                  fontSize: "14px", fontFamily: "inherit", opacity: loading ? 0.6 : 1
                }}
              >
                Ask
              </button>
            </div>
            <div style={{ fontSize: "11px", color: "#4b4b5a", marginTop: "8px", textAlign: "center" }}>
              For general information only. Not legal or migration advice.
            </div>
          </div>
        </div>
      )}
    </div>
  )
}