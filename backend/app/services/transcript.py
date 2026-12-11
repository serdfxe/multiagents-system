import re

from app.schemas.interview import Episode, Speaker

_TIME = r"\d{1,2}:\d{2}(?::\d{2})?"
_LINE = re.compile(
    rf"^\s*(?:\[(?P<bracket>{_TIME})\]|(?P<bare>{_TIME})(?=\s|$))\s*(?P<rest>.*)$"
)
_NAMED_SPEAKER = re.compile(r"^[A-ZА-ЯЁ][\w.-]*(?:\s+[A-ZА-ЯЁ][\w.-]*){1,2}$")
_UNTIMED_ROLE = re.compile(r"^\s*(?P<label>[^:]{1,24}):\s*(?P<text>.+)$")

_INTERVIEWER = {"интервьюер", "interviewer", "и", "i"}
_CANDIDATE = {"кандидат", "candidate", "к", "c"}


def _speaker(label: str) -> Speaker:
    key = label.strip().lower()
    if key in _INTERVIEWER:
        return "interviewer"
    if key in _CANDIDATE:
        return "candidate"
    return "unknown"


def parse_transcript(raw_text: str, candidate_name: str = "") -> list[Episode]:
    # Keep the original label until all speakers are known. Exported transcripts
    # often use "00:00 Firstname Lastname" as a header and put speech below it.
    turns: list[dict[str, str]] = []
    for line in raw_text.splitlines():
        match = _LINE.match(line)
        if not match:
            role_line = _UNTIMED_ROLE.match(line)
            if role_line and _speaker(role_line.group("label")) != "unknown":
                turns.append(
                    {
                        "t": turns[-1]["t"] if turns else "00:00",
                        "label": role_line.group("label"),
                        "text": role_line.group("text"),
                    }
                )
            elif turns and line.strip():
                turns[-1]["text"] = f"{turns[-1]['text']} {line.strip()}".strip()
            continue
        rest = match.group("rest").strip()
        label = ""
        if ":" in rest:
            possible_label, _, body = rest.partition(":")
            if len(possible_label) <= 80 and (
                _speaker(possible_label) != "unknown"
                or _NAMED_SPEAKER.fullmatch(possible_label.strip())
                or possible_label.strip().lower() == "спикер"
            ):
                label, rest = possible_label.strip(), body.strip()
        elif _NAMED_SPEAKER.fullmatch(rest) or _speaker(rest) != "unknown":
            label, rest = rest, ""
        turns.append(
            {"t": match.group("bracket") or match.group("bare"), "label": label, "text": rest}
        )

    names = list(
        dict.fromkeys(
            turn["label"] for turn in turns if _NAMED_SPEAKER.fullmatch(turn["label"])
        )
    )
    candidate = candidate_name.strip().casefold()
    matched_candidate = next((name for name in names if name.casefold() == candidate), "")
    # With no supplied name, a two-person interview normally starts with the
    # interviewer. More complex diarization remains unknown rather than guessed.
    if not matched_candidate and not candidate and len(names) == 2:
        matched_candidate = names[1]

    episodes: list[Episode] = []
    for turn in turns:
        if not turn["text"]:
            continue
        speaker: Speaker = _speaker(turn["label"])
        if speaker == "unknown" and turn["label"] in names and matched_candidate:
            speaker = "candidate" if turn["label"] == matched_candidate else "interviewer"
        episodes.append(
            Episode(id=len(episodes) + 1, t=turn["t"], speaker=speaker, text=turn["text"])
        )
    return episodes


def format_episodes(episodes: list[Episode]) -> str:
    labels = {"interviewer": "Интервьюер", "candidate": "Кандидат", "unknown": "Спикер"}
    lines = [f"[{ep.t}] {labels[ep.speaker]}: {ep.text}" for ep in episodes]
    return "\n".join(lines)
