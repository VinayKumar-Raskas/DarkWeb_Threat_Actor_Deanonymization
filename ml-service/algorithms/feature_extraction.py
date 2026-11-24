import math
import re
from typing import Dict, List, Any, Optional
import numpy as np

# Standard English function words list
FUNCTION_WORDS = {
    "the", "and", "of", "to", "in", "a", "is", "that", "for", "it", "as", "was", "with",
    "on", "by", "at", "from", "but", "not", "are", "this", "be", "or", "an", "have",
    "from", "which", "one", "you", "were", "her", "all", "she", "there", "would", "their",
    "we", "him", "been", "has", "when", "who", "will", "more", "no", "if", "out", "so",
    "said", "what", "up", "its", "about", "into", "than", "them", "can", "only", "other"
}

PUNCTUATION_PATTERN = re.compile(r'[.,!?;:"\'()\[\]\-{}]')
SLAVIC_SMILEY_PATTERN = re.compile(r'[)(]{2,}')

def extract_stylometric_features(text: str) -> Dict[str, float]:
    """
    Extracts reproducible, statistical stylometric features from input text:
    - Vocabulary richness (Type-Token Ratio TTR, Yule's K)
    - Average sentence length and sentence length distribution
    - Average word length
    - Punctuation frequency
    - Function word ratio
    - Slavic smiley patterns (frequent in Eastern European threat actors)
    """
    if not text or not text.strip():
        return {
            "ttr": 0.0,
            "yules_k": 0.0,
            "avg_sentence_len": 0.0,
            "sentence_len_std": 0.0,
            "avg_word_len": 0.0,
            "punctuation_rate": 0.0,
            "function_word_ratio": 0.0,
            "slavic_smiley_rate": 0.0,
            "total_tokens": 0.0,
            "unique_tokens": 0.0
        }

    raw = text.strip()
    total_chars = len(raw)

    # 1. Sentence splitting
    sentences = [s.strip() for s in re.split(r'[.!?]+', raw) if s.strip()]
    sentence_count = max(1, len(sentences))

    # 2. Tokenization
    tokens = re.findall(r'\b[a-zA-Z0-9_\-]+\b', raw.lower())
    total_tokens = len(tokens)

    if total_tokens == 0:
        return {
            "ttr": 0.0,
            "yules_k": 0.0,
            "avg_sentence_len": 0.0,
            "sentence_len_std": 0.0,
            "avg_word_len": 0.0,
            "punctuation_rate": 0.0,
            "function_word_ratio": 0.0,
            "slavic_smiley_rate": 0.0,
            "total_tokens": 0.0,
            "unique_tokens": 0.0
        }

    # Word frequencies
    word_freq: Dict[str, int] = {}
    total_word_len = 0
    function_word_count = 0

    for token in tokens:
        word_freq[token] = word_freq.get(token, 0) + 1
        total_word_len += len(token)
        if token in FUNCTION_WORDS:
            function_word_count += 1

    unique_tokens = len(word_freq)

    # TTR (Type-Token Ratio)
    ttr = round(unique_tokens / total_tokens, 4)

    # Yule's K Characteristic: K = 10^4 * [ sum(i^2 * V_i) - N ] / N^2
    freq_of_freq: Dict[int, int] = {}
    for f in word_freq.values():
        freq_of_freq[f] = freq_of_freq.get(f, 0) + 1

    s2 = sum((i ** 2) * vi for i, vi in freq_of_freq.items())
    yules_k = 0.0
    if total_tokens > 0:
        numerator = s2 - total_tokens
        yules_k = round((10000.0 * numerator) / (total_tokens ** 2), 4) if numerator > 0 else 0.0

    # Sentence lengths (in words)
    sent_word_lens = [len(re.findall(r'\b[a-zA-Z0-9_\-]+\b', s)) for s in sentences]
    avg_sent_len = round(float(np.mean(sent_word_lens)), 2) if sent_word_lens else 0.0
    sent_len_std = round(float(np.std(sent_word_lens)), 2) if sent_word_lens else 0.0

    # Word length
    avg_word_len = round(total_word_len / total_tokens, 2)

    # Punctuation count
    punct_count = len(PUNCTUATION_PATTERN.findall(raw))
    punctuation_rate = round(punct_count / total_chars, 4) if total_chars > 0 else 0.0

    # Function words
    func_ratio = round(function_word_count / total_tokens, 4)

    # Slavic smileys count: ))) or (((
    smiley_matches = SLAVIC_SMILEY_PATTERN.findall(raw)
    smiley_count = sum(len(m) for m in smiley_matches)
    slavic_smiley_rate = round(smiley_count / max(1, total_tokens), 4)

    return {
        "ttr": ttr,
        "yules_k": yules_k,
        "avg_sentence_len": avg_sent_len,
        "sentence_len_std": sent_len_std,
        "avg_word_len": avg_word_len,
        "punctuation_rate": punctuation_rate,
        "function_word_ratio": func_ratio,
        "slavic_smiley_rate": slavic_smiley_rate,
        "total_tokens": float(total_tokens),
        "unique_tokens": float(unique_tokens)
    }

def extract_behavioral_features(timestamps_iso: List[str], timezone_str: Optional[str] = None) -> Dict[str, float]:
    """
    Extracts behavioral temporal patterns from ISO8601 post/activity timestamps:
    - Hour-of-day histogram (distribution variance)
    - Night owl ratio (fraction of posts in 22:00-06:00 UTC)
    - Posting frequency per active day
    - Inter-post interval statistics (hours)
    """
    if not timestamps_iso:
        tz_offset = 0.0
        if timezone_str:
            if "UTC+" in timezone_str:
                try:
                    tz_offset = float(re.findall(r'[0-9.]+', timezone_str.split("UTC+")[1])[0])
                except Exception:
                    pass
            elif "UTC-" in timezone_str:
                try:
                    tz_offset = -float(re.findall(r'[0-9.]+', timezone_str.split("UTC-")[1])[0])
                except Exception:
                    pass

        return {
            "active_timezone_offset": tz_offset,
            "post_count": 0.0,
            "active_hours_variance": 0.0,
            "night_owl_ratio": 0.0,
            "inter_post_interval_mean": 0.0
        }

    from datetime import datetime

    parsed_dates: List[datetime] = []
    for ts in timestamps_iso:
        try:
            # Handle standard ISO formats
            clean_ts = ts.replace("Z", "+00:00")
            dt = datetime.fromisoformat(clean_ts)
            parsed_dates.append(dt)
        except Exception:
            continue

    if not parsed_dates:
        return {
            "active_timezone_offset": 0.0,
            "post_count": 0.0,
            "active_hours_variance": 0.0,
            "night_owl_ratio": 0.0,
            "inter_post_interval_mean": 0.0
        }

    parsed_dates.sort()
    hours = [d.hour for d in parsed_dates]

    # Hour variance across 0-23
    hour_counts = [0] * 24
    for h in hours:
        hour_counts[h] += 1
    hour_variance = round(float(np.var(hour_counts)), 4)

    # Night owl ratio (22:00 to 06:00 UTC)
    night_count = sum(1 for h in hours if h >= 22 or h <= 6)
    night_owl_ratio = round(night_count / len(hours), 4)

    # Inter-post intervals (hours)
    intervals_hours = []
    for i in range(1, len(parsed_dates)):
        diff = (parsed_dates[i] - parsed_dates[i-1]).total_seconds() / 3600.0
        intervals_hours.append(diff)

    mean_interval = round(float(np.mean(intervals_hours)), 2) if intervals_hours else 0.0

    # Timezone parsing
    tz_offset = 0.0
    if timezone_str:
        if "UTC+" in timezone_str:
            try:
                tz_offset = float(re.findall(r'[0-9.]+', timezone_str.split("UTC+")[1])[0])
            except Exception:
                pass
        elif "UTC-" in timezone_str:
            try:
                tz_offset = -float(re.findall(r'[0-9.]+', timezone_str.split("UTC-")[1])[0])
            except Exception:
                pass

    return {
        "active_timezone_offset": tz_offset,
        "post_count": float(len(parsed_dates)),
        "active_hours_variance": hour_variance,
        "night_owl_ratio": night_owl_ratio,
        "inter_post_interval_mean": mean_interval
    }
