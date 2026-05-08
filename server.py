#!/usr/bin/env python3
"""Flask backend for the Helios RFP Agent UI."""

import os, uuid, json, queue, threading, time
from flask import Flask, Response, request, jsonify, send_from_directory
from pipeline import run_pipeline, DEFAULT_QUESTIONS, KNOWLEDGE_BASE

app = Flask(__name__, static_folder="static")
jobs = {}  # job_id -> {"queue": Queue, "done": bool}


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/")
def index():
    return send_from_directory("static", "index.html")


@app.route("/<path:path>")
def static_files(path):
    return send_from_directory("static", path)


@app.route("/api/questions", methods=["GET"])
def get_questions():
    return jsonify(DEFAULT_QUESTIONS)


@app.route("/api/kb", methods=["GET"])
def get_kb():
    return jsonify([
        {
            "id": f"K{i+1}",
            "title": v["source"],
            "category": v["tags"][0],
            "chunks": len(v["content"]) // 50
        }
        for i, (k, v) in enumerate(KNOWLEDGE_BASE.items())
    ])


@app.route("/api/run", methods=["POST"])
def run():
    data = request.get_json(silent=True) or {}
    questions = data.get("questions") or DEFAULT_QUESTIONS
    job_id = str(uuid.uuid4())[:8]
    q = queue.Queue()
    jobs[job_id] = {"queue": q, "done": False}

    def worker():
        def on_event(event):
            q.put(event)
        try:
            run_pipeline(questions, on_event)
        except Exception as e:
            q.put({"type": "error", "message": str(e)})
        finally:
            q.put(None)  # sentinel
            jobs[job_id]["done"] = True

    t = threading.Thread(target=worker, daemon=True)
    t.start()
    return jsonify({"job_id": job_id})


@app.route("/api/stream/<job_id>")
def stream(job_id):
    if job_id not in jobs:
        return jsonify({"error": "Job not found"}), 404

    def generate():
        q = jobs[job_id]["queue"]
        while True:
            try:
                event = q.get(timeout=30)
            except queue.Empty:
                yield f"data: {json.dumps({'type': 'ping'})}\n\n"
                continue
            if event is None:
                break
            yield f"data: {json.dumps(event)}\n\n"

    return Response(
        generate(),
        content_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5002))
    app.run(debug=True, port=port, threaded=True)
