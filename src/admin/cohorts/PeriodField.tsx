import { useState } from "react";
import { formatPeriod, parsePeriod } from "./period";
import ui from "../ui/ui.module.scss";
import styles from "./CohortForm.module.scss";

interface PeriodFieldProps {
	id: string;
	label: string;
	value: string;
	onChange: (value: string) => void;
}

/** 시작일·종료일을 고르면 사이트에 표시할 기간 문구를 만들어주는 입력칸.
 * 날짜가 정해지지 않은 과정은 "직접 쓰기"로 자유 문구를 넣을 수 있다. */
export function PeriodField({ id, label, value, onChange }: PeriodFieldProps) {
	const [manual, setManual] = useState(() => value !== "" && !parsePeriod(value));
	const [dates, setDates] = useState(() => parsePeriod(value) ?? { start: "", end: "" });

	function changeDates(patch: Partial<typeof dates>) {
		const next = { ...dates, ...patch };
		if (next.start && next.end && next.end < next.start) next.end = "";
		setDates(next);
		onChange(next.start && next.end ? formatPeriod(next) : "");
	}

	function toggleManual() {
		if (manual) {
			const parsed = parsePeriod(value);
			setDates(parsed ?? { start: "", end: "" });
		}
		setManual(!manual);
	}

	return (
		<div className={`${ui.field} ${ui.wide}`}>
			<div className={styles.labelRow}>
				<label htmlFor={id}>
					{label} <span className={ui.required}>*</span>
				</label>
				<button type="button" className={styles.linkBtn} onClick={toggleManual}>
					{manual ? "달력에서 고르기" : "직접 쓰기 (날짜 미정 등)"}
				</button>
			</div>
			{manual ? (
				<input
					id={id}
					type="text"
					required
					placeholder="예: 추후 공지, 트랙별 상이"
					value={value}
					onChange={(e) => onChange(e.target.value)}
				/>
			) : (
				<>
					<div className={styles.dates}>
						<input
							id={id}
							type="date"
							required
							aria-label={`${label} 시작일`}
							value={dates.start}
							onChange={(e) => changeDates({ start: e.target.value })}
						/>
						<span>~</span>
						<input
							type="date"
							required
							aria-label={`${label} 종료일`}
							min={dates.start || undefined}
							value={dates.end}
							onChange={(e) => changeDates({ end: e.target.value })}
						/>
					</div>
					<p className={ui.hint}>
						{dates.start && dates.end
							? `사이트 표시: ${formatPeriod(dates)}`
							: "시작일과 종료일을 고르면 요일까지 자동으로 표시돼요."}
					</p>
				</>
			)}
		</div>
	);
}
