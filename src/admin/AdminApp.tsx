import { useEffect, useState } from "react";
import { roleLabel, type AppUser } from "../types/user";
import { AccountManagement } from "./accounts/AccountManagement";
import { AnalyticsPanel } from "./analytics/AnalyticsPanel";
import { CohortManager } from "./cohorts/CohortManager";
import { ContentEditor } from "./content/ContentEditor";
import { Dashboard } from "./dashboard/Dashboard";
import { ScheduleManager } from "./schedule/ScheduleManager";
import { FeedbackProvider } from "./ui/FeedbackProvider";
import { useFeedback } from "./ui/feedback";
import ui from "./ui/ui.module.scss";
import { ensureFontAwesomeLoaded } from "../lib/loadFontAwesome";
import type { AdminTab } from "./navigation";
import styles from "./AdminApp.module.scss";

// 관리자 콘솔 전체 셸(Shell) — 왼쪽 고정 메뉴 + 상단 바 + 작업 영역으로
// 구성되며, 각 관리 화면을 이 컴포넌트가 라우팅한다. 현재 메뉴는 주소의
// ?tab= 값에 남겨서 새로고침해도 보던 화면이 유지된다.

// 관리자 화면은 여전히 Font Awesome을 사용 — 이 지연 로드(lazy) 청크가
// 처음 평가될 때(=관리자 화면에 처음 들어올 때) 불러오고, 모든 방문자가
// 무조건 받는 index.html에는 넣지 않는다.
ensureFontAwesomeLoaded();

interface AdminAppProps {
	profile: AppUser;
	onExit: () => void;
	onLogout: () => void;
}

interface NavItem {
	id: AdminTab;
	label: string;
	desc: string;
	icon: string;
	adminOnly?: boolean;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
	{
		title: "현황",
		items: [
			{
				id: "dashboard",
				label: "대시보드",
				desc: "지금 확인할 일과 다가오는 일정을 한눈에 봅니다.",
				icon: "fa-th-large",
			},
			{
				id: "analytics",
				label: "방문 통계",
				desc: "사이트 방문과 신청 버튼 클릭 수를 확인합니다.",
				icon: "fa-chart-bar",
			},
		],
	},
	{
		title: "사이트 운영",
		items: [
			{
				id: "cohorts",
				label: "과정 관리",
				desc: "교육 과정의 모집 상태, 기간, 신청 링크를 관리합니다.",
				icon: "fa-graduation-cap",
			},
			{
				id: "schedule",
				label: "일정 관리",
				desc: "과정별 수업과 행사 일정을 달력에 등록합니다.",
				icon: "fa-calendar-alt",
			},
			{
				id: "content",
				label: "페이지 문구",
				desc: "공개 사이트에 보이는 글과 연락처를 수정합니다.",
				icon: "fa-file-alt",
			},
		],
	},
	{
		title: "설정",
		items: [
			{
				id: "accounts",
				label: "계정 관리",
				desc: "콘솔에 로그인할 수 있는 계정을 확인하고 추가합니다.",
				icon: "fa-user-shield",
				adminOnly: true,
			},
		],
	},
];

function readTab(): AdminTab {
	const value = new URLSearchParams(window.location.search).get("tab");
	const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === value);
	return item?.id ?? "dashboard";
}

export function AdminApp(props: AdminAppProps) {
	return (
		<FeedbackProvider>
			<Console {...props} />
		</FeedbackProvider>
	);
}

function Console({ profile, onExit, onLogout }: AdminAppProps) {
	const { confirmLeave } = useFeedback();
	const isAdmin = profile.role === "admin";
	const groups = NAV_GROUPS.map((group) => ({
		...group,
		items: group.items.filter((item) => !item.adminOnly || isAdmin),
	})).filter((group) => group.items.length > 0);

	// visit은 이동할 때마다 늘어나 key로 쓰인다 — 같은 메뉴를 다시 눌러도
	// 화면이 처음 상태(목록)로 돌아오게 하기 위함.
	const [route, setRoute] = useState<{ tab: AdminTab; intent?: string; visit: number }>(() => ({
		tab: readTab(),
		visit: 0,
	}));
	const [menuOpen, setMenuOpen] = useState(false);

	// 권한 없는 메뉴를 주소로 직접 열면 대시보드를 보여준다.
	const items = groups.flatMap((g) => g.items);
	const current = items.find((item) => item.id === route.tab) ?? items[0];

	useEffect(() => {
		if (!menuOpen) return;
		function onKeyDown(event: KeyboardEvent) {
			if (event.key === "Escape") setMenuOpen(false);
		}
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [menuOpen]);

	async function navigate(tab: AdminTab, intent?: string) {
		setMenuOpen(false);
		if (!(await confirmLeave())) return;
		const url = new URL(window.location.href);
		url.searchParams.set("tab", tab);
		window.history.replaceState(window.history.state, "", url);
		setRoute((prev) => ({ tab, intent, visit: prev.visit + 1 }));
		window.scrollTo({ top: 0, behavior: "instant" });
	}

	async function leaveThen(action: () => void) {
		setMenuOpen(false);
		if (await confirmLeave()) action();
	}

	return (
		<div className={styles.console}>
			{menuOpen && <div className={styles.scrim} onClick={() => setMenuOpen(false)} />}

			<aside id="admin-menu" className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}>
				<div className={styles.brand}>
					<span className={styles.brandMark}>
						<i className="fas fa-rocket" aria-hidden="true" />
					</span>
					<span>
						<strong>청년도약 부트캠프</strong>
						<small>관리자 콘솔</small>
					</span>
				</div>

				<nav className={styles.nav} aria-label="관리자 메뉴">
					{groups.map((group) => (
						<div className={styles.navGroup} key={group.title}>
							<p>{group.title}</p>
							{group.items.map((item) => (
								<button
									key={item.id}
									type="button"
									aria-current={current.id === item.id ? "page" : undefined}
									className={styles.navItem}
									onClick={() => navigate(item.id)}
								>
									<i className={`fas ${item.icon}`} aria-hidden="true" />
									{item.label}
								</button>
							))}
						</div>
					))}
				</nav>

				<div className={styles.account}>
					<span className={styles.avatar} aria-hidden="true">
						{profile.username.slice(0, 1).toUpperCase()}
					</span>
					<span className={styles.accountName}>
						<strong>{profile.username}</strong>
						<small>{roleLabel[profile.role]}</small>
					</span>
					<button
						type="button"
						className={styles.logout}
						onClick={() => leaveThen(onLogout)}
						aria-label="로그아웃"
						title="로그아웃"
					>
						<i className="fas fa-sign-out-alt" />
					</button>
				</div>
			</aside>

			<div className={styles.workspace}>
				<header className={styles.topbar}>
					<button
						type="button"
						className={`${ui.iconBtn} ${styles.menuBtn}`}
						aria-label="메뉴 열기"
						aria-expanded={menuOpen}
						aria-controls="admin-menu"
						onClick={() => setMenuOpen(true)}
					>
						<i className="fas fa-bars" />
					</button>
					<div className={styles.pageTitle}>
						<h1>{current.label}</h1>
						<p>{current.desc}</p>
					</div>
					<a className={ui.btn} href="/" target="_blank" rel="noopener">
						<i className="fas fa-external-link-alt" aria-hidden="true" />
						<span className={styles.topbarLabel}>사이트 새 창으로 보기</span>
					</a>
					<button
						type="button"
						className={ui.btn}
						onClick={() => leaveThen(onExit)}
						title="콘솔을 나가 공개 사이트로 이동"
					>
						<i className="fas fa-home" aria-hidden="true" />
						<span className={styles.topbarLabel}>콘솔 나가기</span>
					</button>
				</header>

				<main className={styles.main} key={`${current.id}-${route.visit}`}>
					{current.id === "dashboard" && <Dashboard onNavigate={navigate} />}
					{current.id === "analytics" && <AnalyticsPanel />}
					{current.id === "cohorts" && <CohortManager intent={route.intent} />}
					{current.id === "schedule" && <ScheduleManager intent={route.intent} />}
					{current.id === "content" && <ContentEditor intent={route.intent} />}
					{current.id === "accounts" && <AccountManagement currentUid={profile.uid} />}
				</main>
			</div>
		</div>
	);
}
