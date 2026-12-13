"""Datas-base trimestrais do IF.data e mensais dos balancetes COSIF."""

QS = ["202503", "202506", "202509", "202512", "202603", "202606", "202609"]
LAST = QS[-1]
MS = [
    f"{month // 12:04d}{month % 12 + 1:02d}"
    for month in range(2025 * 12 + 6, int(LAST[:4]) * 12 + int(LAST[4:]))
]
