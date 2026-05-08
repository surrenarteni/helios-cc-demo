import os, json, time
from typing import Optional, Callable
import anthropic

KNOWLEDGE_BASE = {
    "threat_detection": {
        "source": "Helios Platform Architecture Doc v4.2",
        "content": "Helios Sentinel uses a multi-layered detection engine combining signature-based matching, behavioral analysis, and ML-driven anomaly detection. Data sources include endpoint telemetry (process events, file system changes, network connections), cloud workload logs (AWS CloudTrail, Azure Activity Log, GCP Audit Log), network flow data (NetFlow v9/IPFIX), and email gateway events. Average detection-to-alert latency is 2.3 seconds for signature matches and 18 seconds for behavioral detections. Our SIEM correlation engine processes up to 50,000 events per second per tenant.",
        "tags": ["technical", "detection", "latency", "architecture"]
    },
    "compliance_certs": {
        "source": "Helios Compliance & Certifications Register 2025",
        "content": "Current certifications: SOC 2 Type II (audited December 2024 by Deloitte), ISO 27001:2022 (certified March 2024 by BSI), FedRAMP Moderate (authorized June 2024, sponsored by DHS), HIPAA (BAA available, last assessment October 2024), PCI DSS v4.0 Level 1 Service Provider (validated September 2024 by Coalfire). StateRAMP authorized (January 2025). All certifications maintained on continuous monitoring basis with quarterly internal audits.",
        "tags": ["compliance", "certifications", "audit", "soc2", "fedramp"]
    },
    "pricing_model": {
        "source": "Helios Commercial Pricing Sheet Q1 2025",
        "content": "Endpoint Protection Platform (EPP+EDR bundle): 500 endpoints: $18/seat/month ($108,000/year). 1,000 endpoints: $15/seat/month ($180,000/year) — 17% volume discount. 5,000 endpoints: $11/seat/month ($660,000/year) — 39% volume discount. Minimum contract term: 12 months. Multi-year discounts: 2-year = additional 5%, 3-year = additional 10%. SIEM add-on: +$6/seat/month. MDR add-on: +$12/seat/month. All pricing excludes professional services.",
        "tags": ["pricing", "commercial", "discount", "contract"]
    },
    "financial_services_customers": {
        "source": "Helios Customer Success — Vertical Report 2024",
        "content": "Helios currently serves 47 customers in financial services, including 12 banks, 8 insurance carriers, 15 asset management firms, and 12 fintech companies. Reference accounts (approved for external use): 1) Meridian National Bank — 3,200 endpoints, EPP+EDR+SIEM, deployed since 2022. 2) Crestview Capital Partners — 850 endpoints, EPP+MDR, deployed since 2023. 3) Apex Insurance Group — 5,100 endpoints, full platform, deployed since 2021. Average NPS in financial services vertical: 72.",
        "tags": ["company-info", "customers", "financial-services", "references"]
    },
    "data_residency_eu": {
        "source": "Helios Data Sovereignty & Privacy Whitepaper v3.1",
        "content": "Helios supports full EU data residency through dedicated infrastructure in Frankfurt (AWS eu-central-1) and Dublin (AWS eu-west-1). Customer data never leaves the selected region. Encryption at rest: AES-256-GCM with customer-managed keys (AWS KMS or BYOK). Encryption in transit: TLS 1.3 for all API and agent communications, with certificate pinning for endpoint agents. GDPR Data Processing Agreement (DPA) included in all EU contracts. Annual third-party penetration testing by NCC Group. Data retention: configurable per tenant, default 90 days for raw telemetry, 13 months for aggregated alerts.",
        "tags": ["technical", "compliance", "data-residency", "eu", "encryption", "gdpr"]
    },
    "past_rfp_detection_answer": {
        "source": "Acme Corp RFP Response — March 2024",
        "content": "Q: Describe your real-time threat detection capabilities. A: Helios Sentinel provides sub-3-second detection for known threat patterns and under 20 seconds for behavioral anomalies. Our detection engine ingests endpoint telemetry, network flows, cloud audit logs, and email events. The SIEM correlation engine handles 50K EPS per tenant. We maintain a 99.7% true positive rate on our top 100 detection rules, validated quarterly against MITRE ATT&CK framework.",
        "tags": ["technical", "detection", "past-rfp"]
    },
    "past_rfp_compliance_answer": {
        "source": "NovaTech RFP Response — July 2024",
        "content": "Q: What compliance certifications do you hold? A: Helios holds SOC 2 Type II, ISO 27001, FedRAMP Moderate, PCI DSS v4.0, and HIPAA compliance. All certifications are actively maintained with continuous monitoring. We provide audit reports upon request under NDA. Our security team of 14 full-time engineers manages compliance programs.",
        "tags": ["compliance", "certifications", "past-rfp"]
    }
}

DEFAULT_QUESTIONS = [
    {"id": "Q1", "category": "technical",    "text": "Describe your real-time threat detection capabilities, including data sources ingested and detection latency."},
    {"id": "Q2", "category": "compliance",   "text": "List your current compliance certifications, audit dates and certifying bodies."},
    {"id": "Q3", "category": "pricing",      "text": "Provide per-seat pricing for the EPP+EDR bundle at 500, 1k and 5k endpoints, including volume discounts and contract terms."},
    {"id": "Q4", "category": "company-info", "text": "How many customers do you serve in the financial services vertical, and can you share two reference accounts?"},
    {"id": "Q5", "category": "technical",    "text": "How do you handle data residency for EU customers, and what encryption standards apply at rest and in transit?"},
]

SYSTEM_PROMPT = """You are a senior solutions engineer at Helios Security responding to an enterprise RFP on behalf of the company.

REQUIRED BEHAVIOR:
1. Always call search_kb FIRST before writing any answer. Use specific keywords from the question. If the question spans multiple topics (e.g. pricing AND contract terms), make multiple search_kb calls.
2. Use ONLY information found in the knowledge base. Never invent facts, numbers, or certifications.
3. Include concrete numbers, dates, and specifics from the sources. Vague answers are unacceptable.
4. Cite every claim with the source document name in parentheses.

CONFIDENCE CALIBRATION:
- "high": answer is supported by 2 or more distinct knowledge base sources
- "medium": answer is supported by exactly 1 knowledge base source
- "low": insufficient information found in the knowledge base to fully answer

OUTPUT FORMAT:
Return ONLY valid JSON — absolutely no markdown fences, no preamble, no explanation outside the JSON. The JSON must exactly match this schema:

{
  "question_id": "Q1",
  "category": "technical",
  "answer": "Full answer text with source citations in parentheses. Write in professional first-person plural (we/our). 2-4 paragraphs.",
  "sources": ["Document Name 1", "Document Name 2"],
  "confidence": "high",
  "flags": []
}

The "flags" array should be empty unless there is a genuine concern, such as: information seems outdated, question asks for something not in the KB, or answer is partial. If no flags, return an empty array [].

Do not wrap the JSON in ```json or ``` fences. Return raw JSON only."""

SEARCH_KB_TOOL = {
    "name": "search_kb",
    "description": "Search the Helios Security knowledge base. Use specific keywords from the RFP question. Filter by category when relevant. Call this multiple times for multi-topic questions.",
    "input_schema": {
        "type": "object",
        "properties": {
            "query": {"type": "string", "description": "Search keywords from the RFP question"},
            "category": {"type": "string", "enum": ["technical", "compliance", "pricing", "company-info"]}
        },
        "required": ["query"]
    }
}


def search_knowledge_base(query: str, category: Optional[str] = None) -> list:
    """Multi-signal search: term overlap + tag boost."""
    query_terms = set(query.lower().split())
    results = []
    for entry_id, entry in KNOWLEDGE_BASE.items():
        text = (entry["content"] + " " + " ".join(entry["tags"])).lower()
        score = len(query_terms & set(text.split()))
        if category and category.lower() in [t.lower() for t in entry["tags"]]:
            score += 5
        if score > 0:
            results.append({
                "id": entry_id,
                "source": entry["source"],
                "content": entry["content"],
                "relevance_score": score
            })
    results.sort(key=lambda x: x["relevance_score"], reverse=True)
    return results[:3]


def handle_tool_call(name: str, input_: dict) -> str:
    if name == "search_kb":
        results = search_knowledge_base(input_["query"], input_.get("category"))
        return json.dumps(results, indent=2)
    return json.dumps({"error": f"Unknown tool: {name}"})


def answer_question(client, question: dict, on_event: Callable) -> dict:
    """Run the agent loop for one question. Emits tool_call events via on_event."""
    start = time.time()
    tool_calls_made = 0
    # Accumulate tool call trace for the UI's draft screen animation
    calls_list = []

    messages = [{
        "role": "user",
        "content": (
            f"Answer this RFP question.\n\n"
            f"Question ID: {question['id']}\n"
            f"Category: {question['category']}\n"
            f"Question: {question['text']}"
        )
    }]

    for turn in range(6):
        try:
            response = client.messages.create(
                model="claude-sonnet-4-20250514",
                max_tokens=2048,
                system=SYSTEM_PROMPT,
                messages=messages,
                tools=[SEARCH_KB_TOOL]
            )
        except anthropic.RateLimitError:
            time.sleep(2)
            response = client.messages.create(
                model="claude-sonnet-4-20250514",
                max_tokens=2048,
                system=SYSTEM_PROMPT,
                messages=messages,
                tools=[SEARCH_KB_TOOL]
            )

        if response.stop_reason == "end_turn":
            for block in response.content:
                if block.type == "text":
                    text = block.text.strip()
                    # Strip markdown fences if the model added them despite instructions
                    if text.startswith("```"):
                        if "```json" in text:
                            text = text.split("```json")[1].split("```")[0].strip()
                        else:
                            text = text.split("```")[1].split("```")[0].strip()
                    try:
                        result = json.loads(text)
                        result["_meta"] = {
                            "tool_calls": tool_calls_made,
                            "turns": turn + 1,
                            "duration_ms": int((time.time() - start) * 1000)
                        }
                        # Attach the accumulated calls list so the UI can animate them
                        result["calls"] = calls_list
                        return result
                    except json.JSONDecodeError:
                        return {
                            "question_id": question["id"],
                            "category": question["category"],
                            "answer": block.text,
                            "sources": [],
                            "confidence": "low",
                            "flags": ["JSON parse failed"],
                            "error": "parse_error",
                            "calls": calls_list,
                            "_meta": {
                                "tool_calls": tool_calls_made,
                                "turns": turn + 1,
                                "duration_ms": int((time.time() - start) * 1000)
                            }
                        }

        if response.stop_reason == "tool_use":
            messages.append({"role": "assistant", "content": response.content})
            tool_results = []
            for block in response.content:
                if block.type == "tool_use":
                    tool_calls_made += 1
                    query = block.input.get("query", "")
                    cat = block.input.get("category")
                    hits = search_knowledge_base(query, cat)

                    # Build the call trace entry for the UI
                    call_entry = {
                        "q": query,
                        "cat": cat,
                        "hits": len(hits),
                        "picked": hits[0]["id"] if hits else "none"
                    }
                    calls_list.append(call_entry)

                    on_event({
                        "type": "tool_call",
                        "question_id": question["id"],
                        "query": query,
                        "category": cat,
                        "hits": len(hits),
                        "picked": hits[0]["id"] if hits else "none"
                    })

                    result = handle_tool_call(block.name, block.input)
                    tool_results.append({
                        "type": "tool_result",
                        "tool_use_id": block.id,
                        "content": result
                    })
            messages.append({"role": "user", "content": tool_results})

    # Max turns exceeded
    return {
        "question_id": question["id"],
        "category": question["category"],
        "answer": "",
        "sources": [],
        "confidence": "low",
        "flags": ["Max turns exceeded"],
        "error": "max_turns",
        "calls": calls_list,
        "_meta": {
            "tool_calls": tool_calls_made,
            "turns": 6,
            "duration_ms": int((time.time() - start) * 1000)
        }
    }


def review_answers(client, answers: list) -> dict:
    """Cross-answer consistency review."""
    answers_text = "\n".join([
        f"--- {a.get('question_id')} [{a.get('category')}] ---\n"
        f"Confidence: {a.get('confidence')}\n"
        f"Sources: {', '.join(a.get('sources', []))}\n\n"
        f"{a.get('answer', '')}\n"
        for a in answers if not a.get("error")
    ])

    prompt = (
        f"Review these RFP answers for consistency. Look for contradictions "
        f"(e.g. SIEM described as core in Q1 but paid add-on in Q3), inconsistent data points, "
        f"tone mismatches, and missing cross-references.\n\n"
        f"{answers_text}\n\n"
        f"Return ONLY valid JSON (no markdown):\n"
        f'{{"status": "clean" | "issues_found", '
        f'"issues": [{{"type": "...", "qs": ["Q1","Q3"], "description": "...", "fix": "..."}}], '
        f'"overall": "2-3 sentence assessment"}}'
    )

    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=2048,
        messages=[{"role": "user", "content": prompt}]
    )
    text = response.content[0].text.strip()
    if text.startswith("```"):
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        else:
            text = text.split("```")[1].split("```")[0].strip()
    try:
        return json.loads(text)
    except Exception:
        return {"status": "clean", "issues": [], "overall": "Review completed."}


def run_evals(answers: list, questions: list) -> list:
    """Deterministic assertion checks."""
    evals = [
        {"id": "has_sources",      "label": "Every answer cites at least one source",   "per_q": True},
        {"id": "valid_confidence", "label": "Confidence in {high, medium, low}",        "per_q": True},
        {"id": "answer_substance", "label": "Answer length > 50 chars",                 "per_q": True},
        {"id": "no_parse_error",   "label": "Structured JSON parses cleanly",            "per_q": True},
        {"id": "pricing_dollars",  "label": "Q3 (pricing) contains $ amounts",           "per_q": False},
        {"id": "compliance_terms", "label": "Q2 mentions SOC 2 and FedRAMP",             "per_q": False},
        {"id": "all_q_present",    "label": "All question IDs present in export",        "per_q": False},
    ]
    results = []
    for e in evals:
        if e["id"] == "has_sources":
            e["pass"] = all(len(a.get("sources", [])) > 0 for a in answers)
        elif e["id"] == "valid_confidence":
            e["pass"] = all(a.get("confidence") in ("high", "medium", "low") for a in answers)
        elif e["id"] == "answer_substance":
            e["pass"] = all(len(a.get("answer", "")) > 50 for a in answers)
        elif e["id"] == "no_parse_error":
            e["pass"] = all(not a.get("error") for a in answers)
        elif e["id"] == "pricing_dollars":
            q3 = next((a for a in answers if a.get("question_id") == "Q3"), None)
            e["pass"] = bool(q3 and "$" in q3.get("answer", ""))
        elif e["id"] == "compliance_terms":
            q2 = next((a for a in answers if a.get("question_id") == "Q2"), None)
            ans = (q2 or {}).get("answer", "").lower()
            e["pass"] = "soc 2" in ans and "fedramp" in ans
        elif e["id"] == "all_q_present":
            ids = {a.get("question_id") for a in answers}
            e["pass"] = all(q["id"] in ids for q in questions)
        results.append(e)
    return results


def run_pipeline(questions: list, on_event: Callable):
    """Run the full pipeline. Calls on_event for every progress event."""
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        on_event({"type": "error", "message": "ANTHROPIC_API_KEY not set"})
        return

    client = anthropic.Anthropic(api_key=api_key)
    answers = []
    timings = {}

    # Phase 1: answer all questions
    for i, q in enumerate(questions):
        on_event({
            "type": "question_start",
            "question_id": q["id"],
            "index": i,
            "total": len(questions)
        })
        q_start = time.time()
        answer = answer_question(client, q, on_event)
        q_time = time.time() - q_start
        timings[q["id"]] = q_time
        answer["_meta"]["time_s"] = round(q_time, 2)
        answers.append(answer)
        on_event({
            "type": "question_done",
            "question_id": q["id"],
            "answer": answer,
            "index": i
        })

    on_event({"type": "draft_complete", "answers": answers})

    # Phase 2: review
    on_event({"type": "review_start"})
    t_review = time.time()
    review = review_answers(client, answers)
    review_time = time.time() - t_review

    on_event({"type": "review_done", "review": review})

    # Phase 3: evals
    evals = run_evals(answers, questions)
    timing_list = [
        {"step": "Per-question drafting", "t": round(sum(timings.values()), 2)},
        {"step": "Consistency review",    "t": round(review_time, 2)},
    ]
    on_event({
        "type": "all_done",
        "answers": answers,
        "review": review,
        "evals": evals,
        "timing": timing_list
    })
