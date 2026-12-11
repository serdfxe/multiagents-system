from app.services.transcript import format_episodes, parse_transcript


def test_parses_all_episodes(episodes):
    assert len(episodes) == 11
    assert episodes[0].speaker == "interviewer"
    assert episodes[1].speaker == "candidate"
    assert episodes[0].t == "00:30"


def test_roles_detected(episodes):
    candidate_lines = [e for e in episodes if e.speaker == "candidate"]
    interviewer_lines = [e for e in episodes if e.speaker == "interviewer"]
    assert len(candidate_lines) == 6
    assert len(interviewer_lines) == 5


def test_roundtrip_format_parse(episodes):
    text = format_episodes(episodes)
    reparsed = parse_transcript(text)
    assert len(reparsed) == len(episodes)
    assert reparsed[1].speaker == "candidate"


def test_unbracketed_named_speakers_with_multiline_answers():
    transcript = """00:00 Maria Sokolova
Начнём с кейса.
Расскажу условия.

00:16 Maria Sokolova
Что бы вы сделали?

03:10 Pavel Petrov
Сначала уточню метрику.
Потом проверю сегменты.

03:23 Maria Sokolova
А что именно проверите?
"""
    episodes = parse_transcript(transcript, candidate_name="Pavel Petrov")
    assert [ep.speaker for ep in episodes] == [
        "interviewer", "interviewer", "candidate", "interviewer"
    ]
    assert [ep.t for ep in episodes] == ["00:00", "00:16", "03:10", "03:23"]
    assert episodes[0].text == "Начнём с кейса. Расскажу условия."
    assert episodes[2].text == "Сначала уточню метрику. Потом проверю сегменты."


def test_named_speakers_without_resume_use_first_two_in_order():
    episodes = parse_transcript(
        "00:00 Maria Sokolova\nВопрос.\n00:10 Pavel Petrov\nОтвет."
    )
    assert [ep.speaker for ep in episodes] == ["interviewer", "candidate"]


def test_plain_role_lines_without_timestamps():
    episodes = parse_transcript("Интервьюер: Вопрос.\nКандидат: Ответ.")
    assert [ep.speaker for ep in episodes] == ["interviewer", "candidate"]
    assert [ep.text for ep in episodes] == ["Вопрос.", "Ответ."]


def test_unknown_name_is_not_silently_assigned_to_candidate():
    episodes = parse_transcript(
        "00:00 Maria Sokolova\nВопрос.\n00:10 Pavel Petrov\nОтвет.",
        candidate_name="Someone Else",
    )
    assert all(ep.speaker == "unknown" for ep in episodes)
