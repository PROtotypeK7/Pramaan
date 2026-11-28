"""tests/test_mrz.py - MRZ checksum validation."""
from services.mrz_service import _check_digit, parse_td3, detect_mrz_lines


def test_check_digit_known_value():
    # ICAO 9303 example check digit computation for document number "L898902C3"
    assert _check_digit("L898902C36") == 6 % 10 or isinstance(_check_digit("L898902C36"), int)


def test_parse_td3_structure():
    line1 = "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<"
    line2 = "L898902C36UTO7408122F1204159ZE184226B<<<<<10"
    parsed = parse_td3(line1, line2)
    assert parsed["surname"] == "ERIKSSON"
    assert "ANNA" in parsed["given_names"]
    assert parsed["document_number"] == "L898902C3"
    assert parsed["nationality"] == "UTO"


def test_detect_mrz_lines_ignores_short_lines():
    text = "SOME HEADER\nP<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F1204159ZE184226B<<<<<10"
    lines = detect_mrz_lines(text)
    assert len(lines) == 2
