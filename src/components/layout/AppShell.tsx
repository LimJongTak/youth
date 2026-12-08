import { useEffect } from "react";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";
import { DesktopAsideLeft, DesktopAsideRight } from "./DesktopAside";
import { HomeHeader } from "../home/HomeHeader";
import { CourseGrid } from "../home/CourseGrid";
import { HomeGuide } from "../home/HomeGuide";
import { CohortDetail } from "../home/CohortDetail";
import { Onboarding } from "../home/Onboarding";
import { ProgramTab } from "../program/ProgramTab";
import { Schedule } from "../schedule/Schedule";
import { Benefits } from "../benefit/Benefits";
import { Journey } from "../benefit/Journey";
import { Contact } from "../contact/Contact";
import { NavigationProvider, useNavigation } from "../../context/NavigationContext";
import { logEvent } from "../../lib/analytics";
import styles from "./AppShell.module.scss";

// 공개 사이트 전체 뼈대 — 상단바/하단 탭 사이에서 현재 탭(NavigationContext)에
// 맞는 화면만 마운트한다. 탭별로 조건부 렌더링하기 때문에, 예를 들어
// 스케줄 탭 컴포넌트는 사용자가 실제로 그 탭을 열었을 때만 마운트된다.
export function AppShell() {
	return (
		<NavigationProvider>
			<Shell />
		</NavigationProvider>
	);
}

function Shell() {
	const { tab, detailCohortId } = useNavigation();
	const inDetail = detailCohortId !== null;

	// 페이지 첫 진입 시 방문(page_view) 기록.
	useEffect(() => {
		logEvent("page_view");
	}, []);

	// 탭을 전환할 때마다 어떤 탭을 봤는지 기록하고, 스크롤을 맨 위로.
	useEffect(() => {
		logEvent("tab_view", { tab });
		window.scrollTo({ top: 0 });
	}, [tab]);

	return (
		<div className={styles.shell}>
			{/* PC 화면에서 모바일 컬럼 양옆을 채우는 장식 배경 */}
			<div className={styles.backdrop} aria-hidden="true">
				<span className={styles.orb1} />
				<span className={styles.orb2} />
				<span className={styles.orb3} />
			</div>
			<DesktopAsideLeft />
			<div className={styles.app}>
				{/* 홈은 자체 어두운 헤더를 쓰고, 나머지 화면과 과정 상세는 공통 상단 바 */}
				{(tab !== "home" || inDetail) && <TopBar />}

				<main key={inDetail ? `detail-${detailCohortId}` : tab} className="page-enter">
					{inDetail ? (
						<CohortDetail cohortId={detailCohortId} />
					) : (
						<>
							{tab === "home" && (
								<>
									<HomeHeader />
									<CourseGrid />
									<HomeGuide />
								</>
							)}
							{tab === "program" && <ProgramTab />}
							{tab === "schedule" && <Schedule />}
							{tab === "benefit" && (
								<>
									<Benefits />
									<Journey />
								</>
							)}
							{tab === "contact" && <Contact />}
						</>
					)}
				</main>

				{/* 상세 화면에선 커피앱처럼 하단 탭 대신 구매(신청) 바만 보인다 */}
				{!inDetail && <BottomNav />}
			</div>
			<DesktopAsideRight />
			<Onboarding />
		</div>
	);
}
