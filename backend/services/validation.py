"""Request validation for the /predict payload.

Field rules come from "Description of Variables.docx" in the project folder.
"""

import math


class ValidationError(ValueError):
    pass


FIELD_SPECS = {
    "first_term_gpa":      {"type": float, "required": True,  "min": 0.0, "max": 4.5},
    "second_term_gpa":     {"type": float, "required": False, "min": 0.0, "max": 4.5},
    "first_language":      {"type": int,   "required": True,  "choices": {1, 2, 3}},
    "funding":             {"type": int,   "required": True,  "choices": set(range(1, 10))},
    "school":              {"type": int,   "required": True,  "choices": set(range(1, 8))},
    "fast_track":          {"type": int,   "required": True,  "choices": {1, 2}},
    "coop":                {"type": int,   "required": True,  "choices": {1, 2}},
    "residency":           {"type": int,   "required": True,  "choices": {1, 2}},
    "gender":              {"type": int,   "required": True,  "choices": {1, 2, 3}},
    "prev_education":      {"type": int,   "required": True,  "choices": {1, 2}},
    "age_group":           {"type": int,   "required": True,  "choices": set(range(1, 11))},
    "high_school_average": {"type": float, "required": False, "min": 0.0, "max": 100.0},
    "math_score":          {"type": float, "required": False, "min": 0.0, "max": 50.0},
    "english_grade":       {"type": int,   "required": True,  "choices": set(range(1, 12))},
}


def validate_payload(payload):
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object")

    cleaned = {}
    errors = []
    for field, spec in FIELD_SPECS.items():
        value = payload.get(field)
        if value is None:
            if spec["required"]:
                errors.append(f'"{field}" is required')
            cleaned[field] = None
            continue
        try:
            value = _coerce(value, spec["type"])
        except (TypeError, ValueError, OverflowError):
            kind = "number" if spec["type"] is float else "integer"
            errors.append(f'"{field}" must be a {kind}')
            continue
        if "choices" in spec:
            if value not in spec["choices"]:
                errors.append(f'"{field}" must be one of {sorted(spec["choices"])}')
        else:
            if value < spec["min"] or value > spec["max"]:
                errors.append(f'"{field}" must be between {spec["min"]} and {spec["max"]}')
        cleaned[field] = value

    unknown = sorted(set(payload) - set(FIELD_SPECS))
    if unknown:
        errors.append(f"unknown fields: {', '.join(unknown)}")

    if errors:
        raise ValidationError("; ".join(errors))
    return cleaned


def _coerce(value, to_type):
    if isinstance(value, bool):
        raise ValueError("boolean is not numeric")
    if isinstance(value, str):
        value = float(value)
    if not math.isfinite(float(value)):          # NaN / Infinity would pass the range check
        raise ValueError("not a finite number")
    if to_type is int:
        if float(value) != int(value):
            raise ValueError("expected integer")
        return int(value)
    return float(value)
