from unittest import mock

import pytest
import requests

import common


def test_buyer_sector():
    assert common.buyer_sector("Forsvarsministeriets Materiel- og Indkøbsstyrelse") == "defence"
    assert common.buyer_sector("Intendente de Cartagena") == "defence"
    assert common.buyer_sector("GUARDIA DI FINANZA") == "security"
    assert common.buyer_sector("EPA-SHOM") == "security"
    assert common.buyer_sector("Universitetet i Bergen") == "civil"


def test_to_eur_known_and_unknown_currency():
    with mock.patch.object(common, "eur_rates", return_value={"EUR": 1.0, "GBP": 1.2, "SEK": 0.09}):
        assert common.to_eur(100, "EUR") == 100
        assert common.to_eur(100, "GBP") == 120
        assert common.to_eur(1000, "SEK") == 90
        assert common.to_eur(100, "XYZ") is None  # never pass a foreign amount through as euros
        assert common.to_eur(None, "EUR") is None


def test_clean_amount_drops_placeholders():
    assert common.clean_amount(1) is None
    assert common.clean_amount("0") is None
    assert common.clean_amount(5_000_000) == 5_000_000


def test_procedure_key_prefers_identifier():
    assert common.procedure_key({"procedure_id": "abc", "title": "x"}) == "abc"
    a = common.procedure_key({"source": "BOAMP (FR)", "buyer": "ENSTA Brest", "title": "Drones navals"})
    b = common.procedure_key({"source": "BOAMP (FR)", "buyer": "ENSTA  Brest", "title": "Drones navals !"})
    assert a == b


def test_retry_gives_up_at_once_on_client_errors():
    resp = requests.Response()
    resp.status_code = 404
    with mock.patch.object(common.SESSION, "request", return_value=resp) as req:
        with pytest.raises(common.PermanentHTTPError):
            common.request_with_retry("GET", "https://example.org")
        assert req.call_count == 1


def test_retry_retries_server_errors():
    bad, good = requests.Response(), requests.Response()
    bad.status_code, good.status_code = 503, 200
    with mock.patch.object(common.SESSION, "request", side_effect=[bad, good]) as req, mock.patch.object(common.time, "sleep"):
        assert common.request_with_retry("GET", "https://example.org").status_code == 200
        assert req.call_count == 2
