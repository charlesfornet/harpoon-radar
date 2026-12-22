import build


def notice(**kw):
    base = {"id": "TED-1", "procedure_id": None, "source": "TED (UE)", "title": "AUV MCM", "buyer": "FMV",
            "countries": ["SWE"], "published": "2026-01-01", "deadline": None, "kind": "Appel d'offres",
            "url": "https://x", "winners": [], "value": None, "currency": None, "value_eur": None, "sector": "defence"}
    return {**base, **kw}


def test_group_keeps_all_notices_as_history():
    items = [
        notice(id="TED-1", procedure_id="p1", published="2026-01-01", deadline="2026-02-01"),
        notice(id="TED-2", procedure_id="p1", published="2026-03-01", kind="Marché attribué", winners=["Saab AB"], value_eur=5e6),
        notice(id="TED-3", procedure_id="p2", title="Something else"),
    ]
    out = build.group_procedures(items)
    assert len(out) == 2
    p1 = next(n for n in out if n["key"] == "p1")
    assert p1["kind"] == "Marché attribué"
    assert len(p1["history"]) == 1 and p1["history"][0]["kind"] == "Appel d'offres"
    assert p1["deadline"] == "2026-02-01" and p1["first_seen"] == "2026-01-01"


def test_same_call_in_two_journals_is_merged():
    items = [
        notice(id="TED-9", procedure_id="uuid-9", title="Acquisition de drones navals et de leurs capteurs", countries=["FRA"]),
        notice(id="BOAMP-9", source="BOAMP (FR)", title="Acquisition de drones navals et de leurs capteurs", countries=["FRA"], published="2026-01-05"),
    ]
    assert len(build.group_procedures(items)) == 1


def test_winner_names_are_normalised():
    assert build.normalise_company("ENAMOR Sp. z o. o.") == build.normalise_company("ENAMOR Sp. z o.o.")
    assert build.normalise_company("Kongsberg Discovery AS") == "kongsberg discovery"


def test_budget_score_bounds():
    score, parts = build.budget_score({"spend_usd": 100e9, "growth_5y_pct": 200, "share_gdp_pct": 6})
    assert score == 5.0
    assert build.budget_score(None) == (None, {})


def test_sensitivity_flags_a_dominant_navy_as_robust():
    navies = [{"code": f"N{i}", "scores": {"threat": 5 - i * 0.3, "budget": 5 - i * 0.3, "programmes": 5 - i * 0.3,
                                          "accessibility": 5 - i * 0.3}} for i in range(8)]
    s = build.sensitivity(navies)
    assert s["N0"]["robust"] and s["N0"]["best"] == 1
    assert not s["N7"]["robust"]
