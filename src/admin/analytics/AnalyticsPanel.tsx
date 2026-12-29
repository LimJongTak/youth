import { useEffect, useMemo, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query, Timestamp } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { EmptyState } from "../../components/common/EmptyState";
import ui from "../ui/ui.module.scss";
import { useAuditLog } from "../useAuditLog";
import { buildBuckets, PERIOD_CONFIG, type Period } from "./dateBuckets";
import styles from "./AnalyticsPanel.module.scss";

interface AnalyticsEvent {
	name: string;
	source?: string;
	path?: string;
	at: Timestamp | null;
}

export function AnalyticsPanel() {
	const [events, setEvents] = useState<AnalyticsEvent[] | null>(null);
	const { items: auditItems, loading: auditLoading } = useAuditLog(20);
	const [period, setPeriod] = useState<Period>("day");

	// 방문 통계(analyticsEvents)를 Firestore와 실시간 동기화.
	useEffect(() => {
		// 진짜 페이지네이션이 아니라 실용적인 상한선일 뿐 — 지금 트래픽
		// 수준에서는 문제없다. 나중에 방문자가 훨씬 늘어나면 "최근 N건을
		// 가져와 클라이언트에서 구간 나누기" 대신 서버 쪽 날짜 범위 쿼리로
		// 바꿔야 한다.
		return onSnapshot(
			query(collection(db, "analyticsEvents"), orderBy("at", "desc"), limit(3000)),
			(snap) => setEvents(snap.docs.map((d) => d.data() as AnalyticsEvent)),
			() => setEvents([]),
		);
	}, []);

	const buckets = useMemo(() => buildBuckets(period), [period]);

	// 선택한 기간(일/주/월/년)의 각 구간마다 방문(page_view) 수를 집계 —
	// 방문 추이 막대그래프에 쓰이는 데이터.
	const series = useMemo(
		() =>
			buckets.map((bucket) => {
				const count = (events ?? []).filter((e) => {
					if (e.name !== "page_view" || !e.at) return false;
					const at = e.at.toDate();
					return at >= bucket.start && at < bucket.end;
				}).length;
				return { ...bucket, count };
			}),
		[buckets, events],
	);

	const maxCount = Math.max(1, ...series.map((s) => s.count));
	// 가장 높은 막대 위에 숫자를 적을 자리를 조금 남긴다.
	const axisMax = maxCount * 1.15;
	const peakIndex = series.reduce(
		(best, s, i) => (s.count > series[best].count ? i : best),
		0,
	);

	// 통계 카드들도 그래프가 지금 보여주는 것과 같은 기간 범위로 계산 —
	// 화면에 보이는 숫자들이 항상 서로 일치하도록.
	const windowStart = buckets[0].start;
	const windowEnd = buckets[buckets.length - 1].end;
	const windowEvents = useMemo(
		() =>
			(events ?? []).filter((e) => {
				if (!e.at) return false;
				const at = e.at.toDate();
				return at >= windowStart && at < windowEnd;
			}),
		[events, windowStart, windowEnd],
	);
	const counts = windowEvents.reduce<Record<string, number>>((acc, event) => {
		acc[event.name] = (acc[event.name] ?? 0) + 1;
		return acc;
	}, {});
	const pageViews = counts.page_view ?? 0;
	const applyClicks = counts.apply_click ?? 0;
	const kakaoClicks = counts.kakao_click ?? 0;
	const appInstalls = counts.app_installed ?? 0;
	const range = PERIOD_CONFIG[period].rangeLabel;
	const stats = [
		{ label: "사이트 방문", value: pageViews.toLocaleString(), hint: "사이트를 연 횟수" },
		{ label: "신청 버튼 클릭", value: applyClicks.toLocaleString(), hint: "신청 페이지로 이동한 횟수" },
		{
			label: "방문 대비 신청 클릭",
			value: pageViews > 0 ? `${Math.round((applyClicks / pageViews) * 100)}%` : "-",
			hint: "방문 100번당 신청 버튼을 누른 비율",
		},
		{ label: "카카오톡 문의 클릭", value: kakaoClicks.toLocaleString(), hint: "오픈채팅으로 이동한 횟수" },
		{ label: "앱 설치", value: appInstalls.toLocaleString(), hint: "Android·PC만 집계돼요" },
	];

	if (!events) {
		return (
			<p className={ui.loading}>
				<i className="fas fa-spinner fa-spin" aria-hidden="true" />
				통계를 불러오는 중이에요
			</p>
		);
	}

	return (
		<div>
			<div className={ui.toolbar}>
				<div className={ui.segmented} role="group" aria-label="통계 기간">
					{(Object.keys(PERIOD_CONFIG) as Period[]).map((p) => (
						<button
							key={p}
							type="button"
							className={ui.segment}
							aria-pressed={period === p}
							onClick={() => setPeriod(p)}
						>
							{PERIOD_CONFIG[p].rangeLabel}
						</button>
					))}
				</div>
			</div>

			<dl className={styles.statGrid}>
				{stats.map((stat) => (
					<div className={styles.statCard} key={stat.label}>
						<dt>{stat.label}</dt>
						<dd>{stat.value}</dd>
						<small>{stat.hint}</small>
					</div>
				))}
			</dl>

			<section className={`${ui.panel} ${styles.section}`}>
				<div className={ui.panelHead}>
					<div>
						<h2>방문 추이</h2>
						<p>{range} · 막대에 마우스를 올리면 정확한 숫자가 보여요</p>
					</div>
				</div>
				<div className={ui.panelBody}>
					{events.length > 0 ? (
						<>
							<div className={styles.plotArea}>
								{series.map((bucket, i) => {
									const heightPct = (bucket.count / axisMax) * 100;
									return (
										<div className={styles.barCol} key={bucket.label + i}>
											{i === peakIndex && bucket.count > 0 && (
												<span className={styles.barValue}>{bucket.count.toLocaleString()}</span>
											)}
											<button
												type="button"
												className={styles.barHit}
												style={{ height: `${Math.max(heightPct, 1.5)}%` }}
											>
												<span className={styles.tooltip}>
													{bucket.label} · {bucket.count.toLocaleString()}회
												</span>
											</button>
										</div>
									);
								})}
							</div>
							<div className={styles.axisLabels}>
								{series.map((bucket, i) => (
									<span className={styles.axisLabel} key={bucket.label + i}>
										{bucket.label}
									</span>
								))}
							</div>
						</>
					) : (
						<EmptyState icon="calendar" message="아직 기록된 방문 데이터가 없어요." />
					)}
				</div>
			</section>

			<section className={ui.panel}>
				<div className={ui.panelHead}>
					<div>
						<h2>페이지 문구 수정 기록</h2>
						<p>최근 20건까지 보여요</p>
					</div>
				</div>
				{auditItems.length > 0 ? (
					<table className={ui.table}>
						<thead>
							<tr>
								<th>수정한 내용</th>
								<th>계정</th>
								<th>시각</th>
							</tr>
						</thead>
						<tbody>
							{auditItems.map((item) => (
								<tr key={item.id}>
									<td>{item.what}</td>
									<td data-label="계정">{item.who}</td>
									<td data-label="시각">{item.when}</td>
								</tr>
							))}
						</tbody>
					</table>
				) : (
					!auditLoading && <EmptyState icon="book-open" message="수정 기록이 없어요." />
				)}
			</section>

			<p className={styles.footnote}>
				이 사이트에 직접 기록한 방문·클릭 수이며, 최근 기록 최대 3,000건으로 계산해요. 방문이 많으면 긴
				기간의 숫자는 실제보다 적게 보일 수 있어요.
			</p>
		</div>
	);
}
