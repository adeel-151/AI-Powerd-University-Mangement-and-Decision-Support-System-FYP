"""
UniSmart AI - Vector Knowledge Base & Institutional Document Retrieval Store
Semantic Vector Space Model, TF-IDF Vectorizer & Cosine Similarity Engine
Zero external native binary dependency (immune to Windows AppLocker/DLL policies).
"""
import json
import math
import os
import re
import logging
from collections import Counter, defaultdict
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

STOP_WORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are",
    "aren't", "as", "at", "be", "because", "been", "before", "being", "below", "between", "both",
    "but", "by", "can", "can't", "cannot", "could", "couldn't", "did", "didn't", "do", "does",
    "doesn't", "doing", "don't", "down", "during", "each", "few", "for", "from", "further", "had",
    "hadn't", "has", "hasn't", "have", "haven't", "having", "he", "he'd", "he'll", "he's", "her",
    "here", "here's", "hers", "herself", "him", "himself", "his", "how", "how's", "i", "i'd",
    "i'll", "i'm", "i've", "if", "in", "into", "is", "isn't", "it", "it's", "its", "itself",
    "let's", "me", "more", "most", "mustn't", "my", "myself", "no", "nor", "not", "of", "off",
    "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves", "out", "over", "own",
    "same", "shan't", "she", "she'd", "she'll", "she's", "should", "shouldn't", "so", "some", "such",
    "than", "that", "that's", "the", "their", "theirs", "them", "themselves", "then", "there",
    "there's", "these", "they", "they'd", "they'll", "they're", "they've", "this", "those", "through",
    "to", "too", "under", "until", "up", "very", "was", "wasn't", "we", "we'd", "we'll", "we're",
    "we've", "were", "weren't", "what", "what's", "when", "when's", "where", "where's", "which",
    "while", "who", "who's", "whom", "why", "why's", "with", "won't", "would", "wouldn't", "you",
    "you'd", "you'll", "you're", "you've", "your", "yours", "yourself", "yourselves"
}

# Complete Institutional Regulatory Corpus
INSTITUTIONAL_DOCUMENTS: List[Dict[str, Any]] = [
    {
        "doc": "University Academic Regulations Handbook (Section 4.2)",
        "section": "Attendance Requirements & Examination Eligibility",
        "content": (
            "According to statutory HEC academic rules, a minimum of 75% attendance in both lectures and practical labs "
            "is strictly mandatory to qualify for final examinations. Students with attendance between 65% and 74% "
            "require formal Dean approval with certified medical justification. Below 65%, students are strictly "
            "barred from sitting in final examinations and must repeat the course during summer or subsequent semesters."
        ),
        "roles": ["student", "teacher", "department_admin", "super_admin"],
    },
    {
        "doc": "Examination & Grading Policy Manual (Section 5.1)",
        "section": "Academic Standing, Grading Scale & Academic Probation",
        "content": (
            "UniSmart University evaluates academic performance on a 4.00 Cumulative Grade Point Average (CGPA) scale. "
            "An undergraduate student must maintain a minimum CGPA of 2.00 (2.50 for Graduate programs). Students falling "
            "below 2.00 are placed on Academic Probation 1. Failure to raise CGPA above 2.00 after two consecutive probations "
            "leads to academic dismissal or mandatory program transfer. Passing baseline is Grade D (50% marks, 1.00 GP)."
        ),
        "roles": ["student", "teacher", "department_admin", "super_admin"],
    },
    {
        "doc": "Examination & Grading Policy Manual (Section 5.4)",
        "section": "Dean's Honor List & Merit Criteria",
        "content": (
            "Undergraduate students achieving a semester GPA of 3.50 or higher with a minimum registration of 15 credit "
            "hours, and having no grade below 'B' and no incomplete or failed courses during that semester, are awarded "
            "a place on the Dean's Honor List. Placements are officially published on student transcripts and university portals."
        ),
        "roles": ["student", "teacher", "department_admin", "super_admin"],
    },
    {
        "doc": "Treasurer & Finance Directorate Circular (Section 2.1)",
        "section": "Fee Payment Deadlines, Installment Schemes & Financial Holds",
        "content": (
            "University semester fee challans are downloadable directly from the Student Fee Portal. Payments can be submitted "
            "at any 1Link enabled branch or through mobile online banking. A grace period of 10 calendar days is provided "
            "from the date of semester commencement, after which a late fine of PKR 200/day applies. If dues remain unpaid "
            "prior to midterm examinations, an automated Financial Hold is placed on the student profile, barring admit card printing."
        ),
        "roles": ["student", "department_admin", "super_admin"],
    },
    {
        "doc": "Institutional Ombudsman & Grievance Redressal SOP (Section 3.2)",
        "section": "Student Rights, Harassment Redressal & Resolution SLAs",
        "content": (
            "Students may submit formal complaints via the Student Grievance Portal. Harassment and safety complaints are "
            "categorized as Urgent Priority with mandatory inquiry committee constitution within 48 hours. General academic "
            "and facility grievances have an SLA of 5 working days. Academic grading appeals must be filed within 7 working "
            "days of official grade notification accompanied by the requisite rechecking voucher."
        ),
        "roles": ["student", "department_admin", "super_admin"],
    },
    {
        "doc": "Registrar Office Course Registration Guidelines (Section 1.3)",
        "section": "Add/Drop Window, Course Overload & Prerequisite Policy",
        "content": (
            "Undergraduate students in regular academic standing may enroll for 15 to 18 credit hours per semester. "
            "Students with CGPA 3.50 or higher may request an academic overload up to 21 credit hours with formal HOD approval. "
            "The official Add/Drop period concludes at the end of the second academic week. Course prerequisites must be "
            "successfully cleared with at least a 'D' grade prior to enrolling in subsequent advanced courses."
        ),
        "roles": ["student", "teacher", "department_admin", "super_admin"],
    },
    {
        "doc": "Examination Directorate Digital Code (Section 7.1)",
        "section": "Online Examination Anti-Cheat & Real-Time Proctoring Rules",
        "content": (
            "All browser-based quizzes and examinations are subject to automated anti-cheat proctoring. The system actively "
            "monitors tab switches, window blur events, and copy-paste attempts. Students receive formal warning banners for "
            "the first 3 infractions. On the 4th infraction, the examination attempt is automatically terminated and locked out. "
            "Only the course instructor or department administrator holds the forensic authority to review violation logs and pardon strikes."
        ),
        "roles": ["student", "teacher", "department_admin", "super_admin"],
    },
    {
        "doc": "Academic Scheduling Directorate Policy (Section 6.2)",
        "section": "Timetable Generation, Room Allocation & Conflict Resolution",
        "content": (
            "Timetable slots are scheduled between 08:30 and 17:30 Monday through Friday. A valid timetable entry must be "
            "free of hard collisions across room occupancy, faculty availability, and enrolled section slots. When room conflicts "
            "occur, lab requirements take spatial precedence over general lecture halls. Department administrators can invoke the "
            "automated constraint optimization engine to generate conflict-free schedules."
        ),
        "roles": ["teacher", "department_admin", "super_admin"],
    },
    {
        "doc": "Assessment & Curriculum Standards (Section 8.3)",
        "section": "Bloom's Revised Taxonomy Question Bank Guidelines",
        "content": (
            "Continuous assessments and quizzes must be balanced across cognitive domains: Remember (knowledge recall), "
            "Understand (comprehension), Apply (calculation/execution), Analyze (deconstruction/comparison), Evaluate (critique), "
            "and Create (synthesis/design). Instructors must review and approve all AI-drafted question bank items before inclusion in student evaluations."
        ),
        "roles": ["teacher", "department_admin", "super_admin"],
    },
    {
        "doc": "Student Affairs Directorate Handbook (Section 9.1)",
        "section": "Early Warning Decision Support & Academic Counseling",
        "content": (
            "UniSmart AI decision support calculates composite dropout risk based on attendance rate (weight 0.40), "
            "continuous assessment average (weight 0.35), CGPA standing (weight 0.15), and failed course backlog (weight 0.10). "
            "Risk scores above 0.70 trigger formal early-warning counseling notices. All algorithmic risk scores are advisory "
            "and require faculty review prior to academic intervention."
        ),
        "roles": ["teacher", "department_admin", "super_admin"],
    },
]


def tokenize_text(text: str) -> List[str]:
    """Tokenize into normalized unigrams and bigrams, removing stopwords."""
    words = re.findall(r"\b[a-zA-Z0-9%_-]+\b", text.lower())
    filtered = [w for w in words if w not in STOP_WORDS and len(w) > 1]

    # Generate unigrams + bigrams
    tokens = list(filtered)
    for i in range(len(filtered) - 1):
        tokens.append(f"{filtered[i]}_{filtered[i+1]}")
    return tokens


def load_approved_documents_from_disk() -> List[Dict[str, Any]]:
    """Load curated institutional handbook JSON files from ai-service/data/approved_documents/."""
    base_dir = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "data", "approved_documents")
    )
    loaded: List[Dict[str, Any]] = []
    if os.path.isdir(base_dir):
        for fname in sorted(os.listdir(base_dir)):
            if not fname.endswith(".json"):
                continue
            fpath = os.path.join(base_dir, fname)
            try:
                with open(fpath, "r", encoding="utf-8") as fh:
                    items = json.load(fh)
                    if isinstance(items, list):
                        for item in items:
                            if isinstance(item, dict) and item.get("doc") and item.get("content"):
                                loaded.append(item)
            except Exception as exc:
                logger.warning("Failed loading approved document '%s': %s", fname, exc)
    return loaded or INSTITUTIONAL_DOCUMENTS


class VectorKnowledgeStore:
    """
    Pure Python Vector Space Model utilizing TF-IDF and Cosine Similarity
    with role-based access filtering. Guaranteed zero DLL/AppLocker dependency.
    """

    def __init__(self, documents: List[Dict[str, Any]] = None):
        self.documents = documents if documents is not None else load_approved_documents_from_disk()
        self.doc_vectors: List[Dict[str, float]] = []
        self.doc_norms: List[float] = []
        self.idf: Dict[str, float] = {}
        self._build_index()

    def _build_index(self):
        """Build TF-IDF inverted index and precalculate document norms."""
        n_docs = len(self.documents)
        doc_freq = defaultdict(int)
        doc_tokens_list = []

        # 1. Tokenize each document
        for doc in self.documents:
            full_text = f"{doc['doc']} {doc['section']} {doc['content']}"
            tokens = tokenize_text(full_text)
            doc_tokens_list.append(tokens)
            unique_terms = set(tokens)
            for term in unique_terms:
                doc_freq[term] += 1

        # 2. Compute smooth IDF: log(1 + N / (df + 1)) + 1
        for term, df in doc_freq.items():
            self.idf[term] = math.log((1 + n_docs) / (1 + df)) + 1.0

        # 3. Compute TF-IDF vectors for documents
        self.doc_vectors = []
        self.doc_norms = []

        for tokens in doc_tokens_list:
            if not tokens:
                self.doc_vectors.append({})
                self.doc_norms.append(1.0)
                continue

            term_counts = Counter(tokens)
            total_terms = len(tokens)
            vec = {}
            sum_sq = 0.0

            for term, count in term_counts.items():
                tf = count / total_terms
                tfidf = tf * self.idf.get(term, 1.0)
                vec[term] = tfidf
                sum_sq += tfidf * tfidf

            norm = math.sqrt(sum_sq) if sum_sq > 0 else 1.0
            self.doc_vectors.append(vec)
            self.doc_norms.append(norm)

        logger.info(f"📚 Vector Knowledge Store successfully indexed {n_docs} policy documents with {len(self.idf)} unique features.")

    def search(
        self,
        query: str,
        top_k: int = 3,
        role: Optional[str] = None,
        min_score: float = 0.04,
    ) -> List[Dict[str, Any]]:
        """
        Search for most relevant regulatory passages using Cosine Similarity.
        Filters by user role permissions.
        """
        query_tokens = tokenize_text(query)
        if not query_tokens:
            return []

        # Build query vector
        term_counts = Counter(query_tokens)
        total_terms = len(query_tokens)
        query_vec = {}
        sum_sq = 0.0

        for term, count in term_counts.items():
            if term in self.idf:
                tf = count / total_terms
                tfidf = tf * self.idf[term]
                query_vec[term] = tfidf
                sum_sq += tfidf * tfidf

        query_norm = math.sqrt(sum_sq)
        if query_norm == 0.0:
            return []

        # Calculate cosine similarity with each document
        scores = []
        for idx, doc_entry in enumerate(self.documents):
            # Check role permissions (Super Admin has unrestricted access, other roles must match)
            if role and "roles" in doc_entry:
                if role != "super_admin" and role not in doc_entry["roles"]:
                    continue

            doc_vec = self.doc_vectors[idx]
            doc_norm = self.doc_norms[idx]

            # Dot product
            dot = 0.0
            for term, q_val in query_vec.items():
                if term in doc_vec:
                    dot += q_val * doc_vec[term]

            similarity = dot / (query_norm * doc_norm) if (query_norm * doc_norm) > 0 else 0.0

            if similarity >= min_score:
                scores.append((similarity, idx))

        # Sort descending by similarity
        scores.sort(key=lambda x: x[0], reverse=True)

        results = []
        for similarity, idx in scores[:top_k]:
            doc_entry = self.documents[idx]
            results.append({
                "doc": doc_entry["doc"],
                "section": doc_entry["section"],
                "content": doc_entry["content"],
                "score": round(similarity, 4),
            })

        return results


# Global singleton instance
vector_store = VectorKnowledgeStore()
