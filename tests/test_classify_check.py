import check
import classify


def n(title, sector="defence", description=""):
    return {"title": title, "description": description, "sector": sector, "kind": "Appel d'offres"}


def test_rules_put_training_targets_in_the_harpoon_segment():
    r = classify.rules(n("Anskaffelse af supplerende Gavia Sonar Training Target"))
    assert r["segment"] == "light" and r["relevance"] == 3


def test_rules_drop_false_positives():
    assert classify.rules(n("ACQUISIZIONE DI CESOIE ESPLOSIVE OMOLOGATE"))["relevance"] == 0
    assert classify.rules(n("Nabava plovila za uklanjanje onečišćenja", sector="civil"))["relevance"] == 0


def test_rules_civil_auv_is_a_weak_signal():
    r = classify.rules(n("Long range AUV", sector="civil"))
    assert r["segment"] == "medium" and r["relevance"] == 1


def test_llm_is_skipped_without_key(monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    assert classify.llm(n("AUV")) is None


def test_name_check_reads_every_word():
    assert check.person_like_words("Directeur commercial d'une start-up de défense (secteur naval et OTAN)") == []
    assert check.person_like_words("Directeur commercial chez Jean Dupont") == ["Jean", "Dupont"]
