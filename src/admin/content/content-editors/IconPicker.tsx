import ui from "../../ui/ui.module.scss";
import styles from "./shared.module.scss";

// 혜택 카드 아이콘 선택 — Font Awesome 클래스명을 외워 적는 대신 그림을
// 보고 고른다.
const ICONS: { value: string; label: string }[] = [
	{ value: "fa-briefcase", label: "취업" },
	{ value: "fa-graduation-cap", label: "교육" },
	{ value: "fa-award", label: "인증" },
	{ value: "fa-certificate", label: "수료" },
	{ value: "fa-bus", label: "교통" },
	{ value: "fa-bed", label: "숙소" },
	{ value: "fa-utensils", label: "식사" },
	{ value: "fa-won-sign", label: "지원금" },
	{ value: "fa-gift", label: "선물" },
	{ value: "fa-book", label: "교재" },
	{ value: "fa-chalkboard-teacher", label: "강의" },
	{ value: "fa-users", label: "사람들" },
	{ value: "fa-handshake", label: "협력" },
	{ value: "fa-building", label: "기업" },
	{ value: "fa-laptop-code", label: "실습" },
	{ value: "fa-robot", label: "AI" },
	{ value: "fa-lightbulb", label: "아이디어" },
	{ value: "fa-rocket", label: "성장" },
	{ value: "fa-heart", label: "응원" },
	{ value: "fa-star", label: "별" },
];

interface IconPickerProps {
	value: string;
	onChange: (value: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
	// 예전에 직접 입력한 아이콘이 목록에 없으면 맨 앞에 함께 보여준다.
	const options = ICONS.some((icon) => icon.value === value) || !value
		? ICONS
		: [{ value, label: "현재 아이콘" }, ...ICONS];

	return (
		<div className={ui.field} role="group" aria-label="아이콘">
			아이콘
			<div className={styles.icons}>
				{options.map((icon) => (
					<button
						key={icon.value}
						type="button"
						className={styles.iconOption}
						title={icon.label}
						aria-label={icon.label}
						aria-pressed={icon.value === value}
						onClick={() => onChange(icon.value)}
					>
						<i className={`fas ${icon.value}`} />
					</button>
				))}
			</div>
		</div>
	);
}
