import type { ReactNode } from "react";
import ui from "../../ui/ui.module.scss";
import type { SectionSaveState } from "./useSectionDraft";
import styles from "./shared.module.scss";

// 모든 콘텐츠 편집 폼이 공유하는 기본 입력 필드·저장 막대·항목 카드.

interface TextFieldProps {
	label: string;
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	hint?: string;
	type?: string;
}

export function TextField({ label, value, onChange, placeholder, hint, type = "text" }: TextFieldProps) {
	return (
		<label className={ui.field}>
			{label}
			<input
				type={type}
				value={value}
				placeholder={placeholder}
				onChange={(e) => onChange(e.target.value)}
			/>
			{hint && <span className={ui.hint}>{hint}</span>}
		</label>
	);
}

/** 링크 입력칸 — 주소가 맞는지 바로 열어 확인할 수 있다. */
export function UrlField({ label, value, onChange, hint }: Omit<TextFieldProps, "type">) {
	const valid = /^https?:\/\/./.test(value);
	return (
		<div className={ui.field}>
			<label className={ui.field}>
				{label}
				<input
					type="url"
					value={value}
					placeholder="https://"
					onChange={(e) => onChange(e.target.value)}
				/>
			</label>
			{value && !valid && (
				<p className={ui.errorText}>https:// 로 시작하는 전체 주소를 넣어야 링크가 열려요.</p>
			)}
			{hint && <p className={ui.hint}>{hint}</p>}
			{valid && (
				<a className={styles.testLink} href={value} target="_blank" rel="noopener noreferrer">
					<i className="fas fa-external-link-alt" aria-hidden="true" /> 링크 열어서 확인
				</a>
			)}
		</div>
	);
}

export function TextAreaField({ label, value, onChange, placeholder, hint }: Omit<TextFieldProps, "type">) {
	return (
		<label className={ui.field}>
			{label}
			<textarea value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
			{hint && <span className={ui.hint}>{hint}</span>}
		</label>
	);
}

export function SaveBar({ state }: { state: SectionSaveState }) {
	const { save, reset, dirty, saving } = state;
	return (
		<div className={`${styles.saveBar} ${dirty ? styles.saveBarDirty : ""}`}>
			<p>{dirty ? "저장하지 않은 변경사항이 있어요" : "수정하면 저장 버튼이 켜져요"}</p>
			<button type="button" className={ui.btn} onClick={reset} disabled={!dirty || saving}>
				<i className="fas fa-undo" aria-hidden="true" />
				되돌리기
			</button>
			<button
				type="button"
				className={`${ui.btn} ${ui.primary}`}
				onClick={save}
				disabled={!dirty || saving}
			>
				{saving ? "저장 중..." : "저장"}
			</button>
		</div>
	);
}

/** 배열에서 index 항목을 delta만큼 옮긴 새 배열. */
function moveItem<T>(items: T[], index: number, delta: number): T[] {
	const next = items.slice();
	const [item] = next.splice(index, 1);
	next.splice(index + delta, 0, item);
	return next;
}

interface ItemCardProps<T> {
	title: string;
	items: T[];
	index: number;
	/** delta: 순서가 바뀐 칸 수. 삭제면 없음. */
	onChange: (items: T[], delta?: number) => void;
	children: ReactNode;
}

/** 목록 항목 하나 — 제목줄에 순서 바꾸기·삭제 버튼이 있는 카드. */
export function ItemCard<T>({ title, items, index, onChange, children }: ItemCardProps<T>) {
	return (
		<div className={styles.itemCard}>
			<div className={styles.itemHead}>
				<span>{title}</span>
				<button
					type="button"
					className={ui.iconBtn}
					title="위로 이동"
					aria-label={`${title} 위로 이동`}
					disabled={index === 0}
					onClick={() => onChange(moveItem(items, index, -1), -1)}
				>
					<i className="fas fa-arrow-up" />
				</button>
				<button
					type="button"
					className={ui.iconBtn}
					title="아래로 이동"
					aria-label={`${title} 아래로 이동`}
					disabled={index === items.length - 1}
					onClick={() => onChange(moveItem(items, index, 1), 1)}
				>
					<i className="fas fa-arrow-down" />
				</button>
				<button
					type="button"
					className={`${ui.iconBtn} ${ui.danger}`}
					title="삭제"
					aria-label={`${title} 삭제`}
					onClick={() => onChange(items.filter((_, i) => i !== index))}
				>
					<i className="fas fa-trash" />
				</button>
			</div>
			{children}
		</div>
	);
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
	return (
		<button type="button" className={styles.addBtn} onClick={onClick}>
			<i className="fas fa-plus" aria-hidden="true" />
			{label}
		</button>
	);
}
