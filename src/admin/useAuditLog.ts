import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";

// 누가 언제 어떤 페이지 문구를 고쳤는지(auditLog) 최근 순으로 구독 —
// 대시보드와 통계 화면이 함께 사용한다.

const SECTION_LABEL: Record<string, string> = {
	hero: "첫 화면 소개",
	about: "프로그램 안내",
	checklist: "모집 대상",
	commonCourse: "공통과정",
	tracks: "트랙별 커리큘럼",
	benefits: "참여 혜택",
	journey: "참여 여정",
	applySteps: "신청 방법",
	contact: "문의처",
};

export interface AuditItem {
	id: string;
	who: string;
	what: string;
	when: string;
}

interface RawEntry {
	id: string;
	uid: string;
	section: string;
	at: Timestamp | null;
}

function formatWhen(ts: Timestamp | null) {
	if (!ts) return "방금 전";
	return ts.toDate().toLocaleString("ko-KR", {
		month: "long",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function useAuditLog(count: number): { items: AuditItem[]; loading: boolean } {
	const [entries, setEntries] = useState<RawEntry[] | null>(null);
	const [usernames, setUsernames] = useState<Record<string, string>>({});

	useEffect(() => {
		const unsubLog = onSnapshot(
			query(collection(db, "auditLog"), orderBy("at", "desc"), limit(count)),
			(snap) => setEntries(snap.docs.map((d) => ({ ...(d.data() as Omit<RawEntry, "id">), id: d.id }))),
			() => setEntries([]),
		);
		const unsubUsers = onSnapshot(
			collection(db, "users"),
			(snap) => setUsernames(Object.fromEntries(snap.docs.map((d) => [d.id, d.data().username]))),
			() => {},
		);
		return () => {
			unsubLog();
			unsubUsers();
		};
	}, [count]);

	return {
		loading: entries === null,
		items: (entries ?? []).map((entry) => ({
			id: entry.id,
			who: usernames[entry.uid] ?? "알 수 없음",
			what: SECTION_LABEL[entry.section] ?? entry.section,
			when: formatWhen(entry.at),
		})),
	};
}
