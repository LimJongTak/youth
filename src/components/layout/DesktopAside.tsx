import { bottomNav } from "../../data/content";
import { useNavigation } from "../../context/NavigationContext";
import { Icon } from "../icons/Icon";
import styles from "./DesktopAside.module.scss";

// PC처럼 넓은 화면에서만 보이는 좌우 장식 패널 — 가운데 모바일 컬럼 양옆이
// 허전해 보이지 않게 브랜드 소개와 바로가기를 띄워 둔다. 좁은 화면(실제
// 휴대폰·태블릿)에서는 CSS로 통째로 숨기므로 모바일 레이아웃엔 영향이 없다.
export function DesktopAsideLeft() {
	const { tab, detailCohortId, setTab, goToProgram } = useNavigation();

	return (
		<aside className={`${styles.aside} ${styles.left}`} aria-hidden="true">
			<div className={styles.inner}>
				<span className={styles.eyebrow}>국립순천대학교 인공지능분야</span>
				<h2 className={styles.title}>
					청년도약
					<br />
					인재양성 <em>부트캠프</em>
				</h2>
				<p className={styles.desc}>
					AI 기초부터 실무 프로젝트까지,
					<br />
					청년의 다음 도약을 함께합니다.
				</p>

				<ul className={styles.menu}>
					{bottomNav.map((item) => {
						const active = detailCohortId === null && tab === item.id;
						return (
							<li key={item.id}>
								<button
									type="button"
									tabIndex={-1}
									className={active ? styles.active : undefined}
									onClick={() => (item.id === "program" ? goToProgram() : setTab(item.id))}
								>
									<span className={styles.menuIcon}>
										<Icon name={item.icon} />
									</span>
									{item.label}
									<span className={styles.arrow}>
										<Icon name="chevron-right" />
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			</div>
		</aside>
	);
}

export function DesktopAsideRight() {
	const { goToContact } = useNavigation();

	return (
		<aside className={`${styles.aside} ${styles.right}`} aria-hidden="true">
			<div className={styles.inner}>
				<div className={styles.mascotCard}>
					<span className={styles.mascotGlow} />
					<img src="/assets/img/mascot.webp" alt="" width={720} height={871} decoding="async" />
				</div>

				<div className={styles.tip}>
					<span className={styles.tipIcon}>
						<Icon name="plus-square" />
					</span>
					<div>
						<strong>휴대폰에서 더 편하게</strong>
						<p>모바일로 접속해 홈 화면에 추가하면 앱처럼 사용할 수 있어요.</p>
					</div>
				</div>

				<button type="button" tabIndex={-1} className={styles.contactBtn} onClick={goToContact}>
					<Icon name="headset" />
					문의하기
				</button>
			</div>
		</aside>
	);
}
